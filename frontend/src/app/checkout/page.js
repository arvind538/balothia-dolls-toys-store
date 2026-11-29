'use client';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import {
    MapPin, CreditCard, Smartphone, Wallet, Banknote, Home, Briefcase, Loader2, CheckCircle2,
    ShieldCheck, Sparkles, ArrowLeft, ArrowRight, Pencil, ChevronRight, Lock, Truck,
} from 'lucide-react';
import { api, inr } from '@/lib/api';
import { cld } from '@/lib/img';
import { deliveryEstimate } from '@/lib/location';
import { useCart } from '@/context/CartContext';
import { useAuth } from '@/context/AuthContext';
import { useDeliveryLocation } from '@/context/LocationContext';

const PAYMENT_OPTIONS = [
    { id: 'card', gateway: 'razorpay', methodPref: 'card', title: 'Credit / Debit Card', subtitle: 'Visa, Mastercard, RuPay', icon: CreditCard, accent: 'text-blue-600 bg-blue-50' },
    { id: 'upi', gateway: 'razorpay', methodPref: 'upi', title: 'UPI Payment', subtitle: 'GPay, PhonePe, Paytm, BHIM', icon: Smartphone, accent: 'text-emerald-600 bg-emerald-50' },
    { id: 'wallet', gateway: 'razorpay', methodPref: 'wallet', title: 'Wallet', subtitle: 'Paytm, Amazon Pay, Mobikwik', icon: Wallet, accent: 'text-purple-600 bg-purple-50' },
    { id: 'cod', gateway: 'cod', methodPref: null, title: 'Cash on Delivery', subtitle: 'Pay when delivered', icon: Banknote, accent: 'text-amber-600 bg-amber-50' },
];

const ADDRESS_TYPES = [
    { id: 'Home', label: 'Home', icon: Home },
    { id: 'Work', label: 'Work', icon: Briefcase },
    { id: 'Other', label: 'Other', icon: MapPin },
];

const labelClass = 'mb-1 block text-xs font-semibold text-slate-700';
const cap = (s = '') => s.charAt(0).toUpperCase() + s.slice(1);
const digitsOnly = (s = '') => String(s).replace(/\D/g, '');

const loadRazorpay = () =>
    new Promise((resolve) => {
        if (window.Razorpay) return resolve(true);
        const s = document.createElement('script');
        s.src = 'https://checkout.razorpay.com/v1/checkout.js';
        s.onload = () => resolve(true);
        s.onerror = () => resolve(false);
        document.body.appendChild(s);
    });

// The PIN code, city and state come from the delivery location, so only these fields are validated here.
function validateAddress(f) {
    const errors = {};
    const name = f.name.trim();
    const phone = digitsOnly(f.phone);
    const address = f.address.trim();

    if (name.length < 2) errors.name = 'Please enter your full name.';
    else if (!/^[\p{L}\s.'-]+$/u.test(name)) errors.name = 'Name should contain only letters and spaces.';

    if (!/^[6-9][0-9]{9}$/.test(phone)) errors.phone = 'Enter a valid 10-digit mobile number.';

    const words = address.split(/\s+/).filter(Boolean);
    if (address.length < 10 || words.length < 2) errors.address = 'Please enter your house no., street and area.';

    return errors;
}

// A read-only field. It is changed from the delivery location popup.
function Locked({ label, value }) {
    return (
        <div>
            <label className={labelClass}>{label}</label>
            <div className="flex h-[38px] items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-semibold text-slate-700 sm:text-sm">
                <span className="truncate">{value}</span>
                <Lock size={13} className="shrink-0 text-slate-400" />
            </div>
        </div>
    );
}

export default function Checkout() {
    const { items, subtotal, shipping, total, clear } = useCart();
    const { user, loading } = useAuth();
    const { selected, loaded, openPicker } = useDeliveryLocation();
    const router = useRouter();
    const [step, setStep] = useState(1);
    const [selectedPayId, setSelectedPayId] = useState('upi');
    const [busy, setBusy] = useState(false);
    const [touched, setTouched] = useState({});
    const [submitted, setSubmitted] = useState(false);

    const [f, setF] = useState({ name: '', phone: '', address: '', landmark: '', addressType: 'Home' });

    const formRef = useRef(null);
    const askedRef = useRef(false);
    const selectedOption = PAYMENT_OPTIONS.find((opt) => opt.id === selectedPayId) || PAYMENT_OPTIONS[0];
    const pay = selectedOption.gateway;

    useEffect(() => {
        if (!loading && !user) router.replace('/login?next=/checkout');
        if (user) {
            setF((s) => ({
                ...s,
                name: s.name || user.name || '',
                phone: s.phone || digitsOnly(user.phone).slice(0, 10),
            }));
        }
    }, [user, loading, router]);

    // Fill the form from the delivery location (or saved address) chosen in the header.
    useEffect(() => {
        if (!selected) return;
        setF((s) => ({
            ...s,
            name: selected.name || s.name || user?.name || '',
            phone: selected.phone || s.phone || digitsOnly(user?.phone).slice(0, 10),
            address: selected.source === 'address' ? [selected.line1, selected.area].filter(Boolean).join(', ') : s.address,
            landmark: selected.source === 'address' ? selected.landmark || '' : s.landmark,
            addressType: selected.type ? cap(selected.type) : s.addressType,
        }));
    }, [selected, user]);

    // A delivery location is required: open the location popup if none is selected.
    useEffect(() => {
        if (!loaded || !user || selected || askedRef.current) return;
        askedRef.current = true;
        openPicker('choose');
    }, [loaded, user, selected, openPicker]);

    const errors = validateAddress(f);

    const setField = (key) => (e) => {
        let val = e.target.value;
        if (key === 'phone') val = digitsOnly(val).slice(0, 10);
        setF((prev) => ({ ...prev, [key]: val }));
    };
    const markTouched = (key) => () => setTouched((prev) => ({ ...prev, [key]: true }));
    const showError = (key) => Boolean((touched[key] || submitted) && errors[key]);

    const handleNextToPayment = () => {
        setSubmitted(true);
        if (!selected) {
            openPicker('choose');
            return;
        }
        const currentErrors = validateAddress(f);
        const firstErrorKey = Object.keys(currentErrors)[0];
        if (firstErrorKey) {
            toast.error(currentErrors[firstErrorKey]);
            const el = formRef.current?.querySelector(`[name="${firstErrorKey}"]`);
            if (el) {
                el.scrollIntoView({ behavior: 'smooth', block: 'center' });
                el.focus();
            }
            return;
        }
        setStep(2);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const place = async (e) => {
        e.preventDefault();
        if (!selected) {
            openPicker('choose');
            return;
        }
        if (step !== 2) {
            handleNextToPayment();
            return;
        }

        setSubmitted(true);
        const currentErrors = validateAddress(f);
        const firstErrorKey = Object.keys(currentErrors)[0];
        if (firstErrorKey) {
            setStep(1);
            toast.error(currentErrors[firstErrorKey]);
            return;
        }

        setBusy(true);
        try {
            const cleanAddress = {
                name: f.name.trim(),
                phone: f.phone.trim(),
                pincode: selected.pincode,
                address: f.address.trim(),
                landmark: f.landmark.trim(),
                city: selected.city,
                state: selected.state,
                addressType: f.addressType,
            };

            const { order, razorpay } = await api('/orders', {
                method: 'POST',
                body: {
                    items: items.map((i) => ({ product: i.product, qty: i.qty })),
                    shippingAddress: cleanAddress,
                    paymentMethod: pay,
                },
            });

            if (pay === 'cod') {
                clear();
                return router.push(`/order-success/${order._id}`);
            }

            if (!(await loadRazorpay())) {
                throw new Error('Unable to load the payment gateway. Please check your internet connection.');
            }

            const rz = new window.Razorpay({
                key: razorpay.key,
                amount: razorpay.amount,
                currency: razorpay.currency,
                name: 'Balothia Refrigeration',
                description: 'Toys & learning store order',
                order_id: razorpay.orderId,
                prefill: {
                    name: cleanAddress.name,
                    contact: cleanAddress.phone,
                    email: user.email,
                    ...(selectedOption.methodPref ? { method: selectedOption.methodPref } : {}),
                },
                theme: { color: '#16a34a' },
                handler: async (resp) => {
                    try {
                        await api('/orders/verify', { method: 'POST', body: { orderId: order._id, ...resp } });
                        clear();
                        router.push(`/order-success/${order._id}`);
                    } catch (err) {
                        toast.error(err.message);
                        setBusy(false);
                    }
                },
                modal: { ondismiss: () => setBusy(false) },
            });

            rz.on('payment.failed', (r) => {
                toast.error(r.error?.description || 'Payment failed. Please try again.');
                setBusy(false);
            });
            rz.open();
        } catch (err) {
            toast.error(err.message);
            setBusy(false);
        }
    };

    if (loading || !user || !loaded) {
        return (
            <div className="wrap py-16 text-center">
                <Loader2 className="mx-auto h-6 w-6 animate-spin text-blue-600" />
                <p className="mt-2 text-xs font-medium text-slate-500 sm:text-sm">Loading checkout...</p>
            </div>
        );
    }

    if (!items.length) {
        return (
            <div className="wrap py-16 text-center">
                <p className="text-4xl">🛒</p>
                <h1 className="mt-2.5 text-lg font-extrabold text-slate-900 sm:text-xl">Your cart is empty</h1>
                <p className="mt-1 text-xs text-slate-500 sm:text-sm">Add toys or dolls before proceeding to checkout.</p>
                <Link href="/products" className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white transition hover:bg-blue-700 sm:text-sm">
                    <ArrowLeft size={15} />
                    <span>Continue Shopping</span>
                </Link>
            </div>
        );
    }

    // No order can be placed without a delivery location.
    if (!selected) {
        return (
            <div className="wrap py-16 text-center">
                <div className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-blue-50 text-blue-600">
                    <MapPin size={30} />
                </div>
                <h1 className="mt-4 text-lg font-extrabold text-slate-900 sm:text-xl">Choose your delivery location to continue</h1>
                <p className="mx-auto mt-1 max-w-md text-xs text-slate-500 sm:text-sm">
                    We need to know where to deliver your order, so we can show the delivery time and place the order.
                </p>
                <button type="button" onClick={() => openPicker('choose')} className="btn mt-5">
                    <MapPin size={16} /> Choose location
                </button>
            </div>
        );
    }

    const inputClass = (fieldKey) =>
        `w-full rounded-lg border bg-white px-3 py-2 text-xs font-medium text-slate-900 placeholder:text-slate-400 outline-none transition-all duration-150 sm:text-sm ${showError(fieldKey)
            ? 'border-rose-500 ring-2 ring-rose-500/15 focus:border-rose-600'
            : 'border-slate-200 hover:border-slate-300 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15'
        }`;

    return (
        <div className="wrap py-4 sm:py-6">
            {/* Breadcrumb and step indicator */}
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-white px-3.5 py-2.5 shadow-sm sm:mb-5 sm:px-5">
                <div className="flex items-center gap-2">
                    <Link href="/cart" className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 transition hover:text-slate-900">
                        <ArrowLeft size={14} />
                        <span>Cart</span>
                    </Link>
                    <ChevronRight size={13} className="text-slate-300" />
                    <span className="text-xs font-bold text-slate-900 sm:text-sm">Secure Checkout</span>
                </div>

                <div className="flex items-center gap-1.5 sm:gap-2">
                    <button
                        type="button"
                        onClick={() => setStep(1)}
                        className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-bold transition-all sm:px-3 sm:py-1.5 sm:text-xs ${step === 1 ? 'bg-orange-500 text-white shadow-sm' : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'}`}
                    >
                        {step > 1 ? <CheckCircle2 size={13} /> : <span className="grid h-4 w-4 place-items-center rounded-full bg-white/25 text-[10px]">1</span>}
                        <span>Address</span>
                    </button>

                    <ChevronRight size={13} className="text-slate-300" />

                    <button
                        type="button"
                        onClick={() => (step === 1 ? handleNextToPayment() : setStep(2))}
                        className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-bold transition-all sm:px-3 sm:py-1.5 sm:text-xs ${step === 2 ? 'bg-orange-500 text-white shadow-sm' : 'bg-slate-100 text-slate-600 hover:bg-slate-200/80'}`}
                    >
                        <span className={`grid h-4 w-4 place-items-center rounded-full text-[10px] ${step === 2 ? 'bg-white/25' : 'bg-slate-200/80'}`}>2</span>
                        <span>Payment</span>
                    </button>
                </div>
            </div>

            <form ref={formRef} onSubmit={place} noValidate className="grid items-start gap-5 lg:grid-cols-12 lg:gap-6">
                {/* -------- Left column -------- */}
                <div className="space-y-4 lg:col-span-8">
                    {step === 1 ? (
                        <section className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-sm transition-all sm:p-5">
                            <div className="mb-4 flex flex-wrap items-baseline justify-between gap-1 border-b border-slate-100 pb-3">
                                <h1 className="flex items-center gap-1.5 text-base font-extrabold tracking-tight text-slate-900 sm:text-lg">
                                    <MapPin size={17} className="shrink-0 text-orange-500" />
                                    <span>Delivery Address</span>
                                </h1>
                                <p className="text-[11px] font-medium text-slate-400">* Required fields</p>
                            </div>

                            {/* The selected delivery location, with a Change button */}
                            <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-blue-200 bg-blue-50/70 px-4 py-3">
                                <div className="flex min-w-0 items-start gap-2.5">
                                    <MapPin size={18} className="mt-0.5 shrink-0 text-blue-600" />
                                    <div className="min-w-0">
                                        <p className="text-[11px] font-semibold uppercase tracking-wide text-blue-700">Delivering to</p>
                                        <p className="truncate text-sm font-bold text-slate-900">{selected.city}, {selected.state} - {selected.pincode}</p>
                                        <p className="flex items-center gap-1 text-[11px] font-medium text-emerald-700">
                                            <Truck size={12} /> Delivery in {deliveryEstimate(selected.state, selected.city)}
                                        </p>
                                    </div>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => openPicker('choose')}
                                    className="rounded-lg border border-blue-300 bg-white px-3 py-1.5 text-xs font-bold text-blue-700 transition hover:bg-blue-600 hover:text-white"
                                >
                                    Change
                                </button>
                            </div>

                            <div className="space-y-3.5">
                                <div className="grid gap-3.5 sm:grid-cols-2">
                                    <div>
                                        <label className={labelClass}>Full Name <span className="text-rose-500">*</span></label>
                                        <input
                                            type="text" name="name" placeholder="e.g. Arvind Kumar"
                                            value={f.name} onChange={setField('name')} onBlur={markTouched('name')}
                                            className={inputClass('name')}
                                        />
                                        {showError('name') && <p className="mt-1 text-[11px] font-semibold text-rose-600">{errors.name}</p>}
                                    </div>

                                    <div>
                                        <label className={labelClass}>Mobile Number <span className="text-rose-500">*</span></label>
                                        <div className={`flex items-stretch overflow-hidden rounded-lg border bg-white transition-all ${showError('phone')
                                            ? 'border-rose-500 ring-2 ring-rose-500/15'
                                            : 'border-slate-200 hover:border-slate-300 focus-within:border-blue-600 focus-within:ring-2 focus-within:ring-blue-600/15'}`}>
                                            <span className="flex items-center border-r border-slate-200 bg-slate-50 px-2.5 text-xs font-bold text-slate-600 sm:text-sm">+91</span>
                                            <input
                                                type="tel" name="phone" inputMode="numeric" maxLength={10} placeholder="10-digit number"
                                                value={f.phone} onChange={setField('phone')} onBlur={markTouched('phone')}
                                                className="w-full bg-white px-3 py-2 text-xs font-medium text-slate-900 outline-none placeholder:text-slate-400 sm:text-sm"
                                            />
                                        </div>
                                        {showError('phone') && <p className="mt-1 text-[11px] font-semibold text-rose-600">{errors.phone}</p>}
                                    </div>
                                </div>

                                <div className="grid gap-3.5 sm:grid-cols-2">
                                    <Locked label="PIN Code" value={selected.pincode} />
                                    <div>
                                        <label className={labelClass}>Landmark <span className="font-normal text-slate-400">(optional)</span></label>
                                        <input
                                            type="text" name="landmark" placeholder="e.g. Near City Hospital"
                                            value={f.landmark} onChange={setField('landmark')}
                                            className={inputClass('landmark')}
                                        />
                                    </div>
                                </div>

                                <div>
                                    <label className={labelClass}>Address (House No., Building, Street, Area) <span className="text-rose-500">*</span></label>
                                    <textarea
                                        name="address" rows={2} placeholder="e.g. 12, Shanti Nagar, Near City Mall"
                                        value={f.address} onChange={setField('address')} onBlur={markTouched('address')}
                                        className={`${inputClass('address')} min-h-[64px] resize-y`}
                                    />
                                    {showError('address') && <p className="mt-1 text-[11px] font-semibold text-rose-600">{errors.address}</p>}
                                </div>

                                <div className="grid gap-3.5 sm:grid-cols-2">
                                    <Locked label="City / District" value={selected.city} />
                                    <Locked label="State" value={selected.state} />
                                </div>
                                <p className="-mt-1 text-[11px] text-slate-500">
                                    The PIN code, city and state come from your delivery location. To change them, use the <b>Change</b> button above.
                                </p>

                                <div className="flex flex-col justify-between gap-3.5 border-t border-slate-100 pt-3.5 sm:flex-row sm:items-end">
                                    <div className="w-full sm:max-w-xs">
                                        <label className="mb-1.5 block text-xs font-semibold text-slate-700">Address Type</label>
                                        <div className="grid grid-cols-3 gap-2">
                                            {ADDRESS_TYPES.map((t) => {
                                                const Icon = t.icon;
                                                const active = f.addressType === t.id;
                                                return (
                                                    <button
                                                        key={t.id} type="button"
                                                        onClick={() => setF((prev) => ({ ...prev, addressType: t.id }))}
                                                        className={`flex h-9 items-center justify-center gap-1.5 rounded-lg border text-xs font-bold transition-all duration-150 active:scale-[0.98] ${active
                                                            ? 'border-orange-500 bg-orange-50/70 text-orange-600'
                                                            : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50'}`}
                                                    >
                                                        <Icon size={13} className={active ? 'text-orange-500' : 'text-slate-400'} />
                                                        <span>{t.label}</span>
                                                    </button>
                                                );
                                            })}
                                        </div>
                                    </div>

                                    <button
                                        type="button"
                                        onClick={handleNextToPayment}
                                        className="flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 text-xs font-extrabold text-white shadow-sm transition-all duration-150 hover:bg-blue-700 active:scale-[0.99] sm:w-auto sm:text-sm"
                                    >
                                        <span>Next: Payment</span>
                                        <ArrowRight size={15} />
                                    </button>
                                </div>
                            </div>
                        </section>
                    ) : (
                        <div className="space-y-4">
                            {/* Confirmed address summary */}
                            <div className="flex items-start justify-between gap-3 rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-sm transition-all sm:items-center sm:px-5 sm:py-4">
                                <div className="min-w-0 flex-1 space-y-1">
                                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                                        <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-700 ring-1 ring-emerald-200/70">
                                            <CheckCircle2 size={11} />
                                            <span>{f.addressType}</span>
                                        </span>
                                        <span className="text-xs font-bold text-slate-900 sm:text-sm">{f.name}</span>
                                        <span className="text-xs font-medium text-slate-500">· +91 {f.phone}</span>
                                    </div>
                                    <p className="line-clamp-2 text-xs leading-relaxed text-slate-600 sm:text-[13px]">
                                        {f.address}
                                        {f.landmark ? `, Near ${f.landmark}` : ''}, {selected.city}, {selected.state} –{' '}
                                        <span className="font-semibold text-slate-800">{selected.pincode}</span>
                                    </p>
                                </div>

                                <button
                                    type="button"
                                    onClick={() => setStep(1)}
                                    className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-1.5 text-xs font-semibold text-slate-700 transition-all duration-150 hover:border-blue-300 hover:bg-blue-50/60 hover:text-blue-700 active:scale-95"
                                >
                                    <Pencil size={12} />
                                    <span>Edit</span>
                                </button>
                            </div>

                            {/* Payment method */}
                            <section className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-sm transition-all sm:p-5">
                                <div className="mb-3.5 flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
                                    <h2 className="text-base font-extrabold tracking-tight text-slate-900 sm:text-lg">Select Payment Method</h2>
                                    <button type="button" onClick={() => setStep(1)} className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 transition hover:text-slate-900">
                                        <ArrowLeft size={13} />
                                        <span>Back</span>
                                    </button>
                                </div>

                                <div className="grid gap-2.5 sm:grid-cols-2">
                                    {PAYMENT_OPTIONS.map((opt) => {
                                        const Icon = opt.icon;
                                        const active = selectedPayId === opt.id;
                                        return (
                                            <label
                                                key={opt.id}
                                                onClick={() => setSelectedPayId(opt.id)}
                                                className={`flex cursor-pointer items-center gap-3 rounded-xl border p-3 transition-all duration-150 ${active
                                                    ? 'border-orange-500 bg-amber-50/40 ring-1 ring-orange-500/25'
                                                    : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/60'}`}
                                            >
                                                <span className={`grid h-4 w-4 shrink-0 place-items-center rounded-full border-2 transition-colors ${active ? 'border-orange-600' : 'border-slate-300'}`}>
                                                    {active && <span className="h-2 w-2 rounded-full bg-orange-600" />}
                                                </span>
                                                <div className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg ${opt.accent}`}>
                                                    <Icon size={16} />
                                                </div>
                                                <div className="min-w-0">
                                                    <p className="truncate text-xs font-bold text-slate-900 sm:text-sm">{opt.title}</p>
                                                    <p className="truncate text-[11px] font-medium text-slate-500">{opt.subtitle}</p>
                                                </div>
                                                <input type="radio" name="paymentOption" value={opt.id} checked={active} onChange={() => setSelectedPayId(opt.id)} className="sr-only" />
                                            </label>
                                        );
                                    })}
                                </div>

                                <p className="mt-3.5 flex items-center gap-1.5 text-[11px] font-medium text-slate-500">
                                    <Sparkles size={13} className="shrink-0 text-teal-600" />
                                    <span>Secure payment gateway · Encrypted transaction</span>
                                </p>

                                <button
                                    type="submit"
                                    disabled={busy}
                                    className="mt-4 flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 text-xs font-extrabold text-white shadow-sm transition-all duration-150 hover:bg-emerald-700 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60 sm:text-sm"
                                >
                                    {busy ? (
                                        <>
                                            <Loader2 size={16} className="animate-spin" />
                                            <span>Please wait...</span>
                                        </>
                                    ) : pay === 'cod' ? (
                                        <span>Place Order · {inr(total)}</span>
                                    ) : (
                                        <span>Pay {inr(total)}</span>
                                    )}
                                </button>
                            </section>
                        </div>
                    )}
                </div>

                {/* -------- Right column: order summary -------- */}
                <aside className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-sm transition-all sm:p-5 lg:sticky lg:top-28 lg:col-span-4">
                    <h2 className="text-sm font-extrabold tracking-tight text-slate-900 sm:text-base">
                        Order Summary ({items.length} {items.length === 1 ? 'item' : 'items'})
                    </h2>

                    <div className="mt-3 max-h-52 space-y-2 overflow-y-auto pr-1">
                        {items.map((i) => (
                            <div key={i.product} className="flex items-center gap-2.5 rounded-xl border border-slate-100 bg-slate-50/60 p-2">
                                <img
                                    src={cld(i.image, 200)}
                                    alt={i.name}
                                    className="h-10 w-10 shrink-0 rounded-lg bg-white object-contain p-1"
                                    onError={(e) => {
                                        e.currentTarget.onerror = null;
                                        e.currentTarget.src = 'https://placehold.co/200x200?text=Toy';
                                    }}
                                />
                                <span className="line-clamp-2 flex-1 text-xs font-semibold text-slate-800">{i.name} × {i.qty}</span>
                                <span className="shrink-0 text-xs font-extrabold text-slate-900">{inr(i.price * i.qty)}</span>
                            </div>
                        ))}
                    </div>

                    <div className="mt-3.5 space-y-1.5 border-t border-slate-200/80 pt-3 text-xs sm:text-sm">
                        <div className="flex justify-between text-slate-600">
                            <span>Subtotal</span>
                            <span className="font-bold text-slate-800">{inr(subtotal)}</span>
                        </div>
                        <div className="flex justify-between text-slate-600">
                            <span>Delivery</span>
                            <span className={shipping ? 'font-bold text-slate-800' : 'font-extrabold text-emerald-600'}>{shipping ? inr(shipping) : 'FREE'}</span>
                        </div>
                    </div>

                    <div className="mt-3 flex items-baseline justify-between border-t border-slate-200/80 pt-3">
                        <div>
                            <span className="text-sm font-extrabold text-slate-900 sm:text-base">Total</span>
                            <p className="text-[11px] text-slate-400">Inclusive of all taxes (GST)</p>
                        </div>
                        <span className="text-lg font-extrabold tracking-tight text-slate-900 sm:text-xl">{inr(total)}</span>
                    </div>

                    <div className="mt-3.5 flex items-center justify-center gap-1.5 border-t border-slate-100 pt-2.5 text-[11px] font-medium text-slate-500">
                        <ShieldCheck size={14} className="shrink-0 text-emerald-600" />
                        <span>100% safe &amp; verified checkout</span>
                    </div>
                </aside>
            </form>
        </div>
    );
}