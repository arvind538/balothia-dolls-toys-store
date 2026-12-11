'use client';

import Link from 'next/link';
import { Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
    Search,
    X,
    ChevronLeft,
    ChevronRight,
    ChevronDown,
    SearchX,
    CheckCircle2,
    XCircle,
    ArrowUpRight,
    RefreshCw,
    Package,
    MapPin,
    CreditCard,
    Wallet,
    Clock,
    Mail,
    Bike,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { api, inr } from '@/lib/api';
import { cld } from '@/lib/img';
import { toPoint, haversineKm, fmtKm, fmtMin } from '@/lib/geo';
import { dateTime, shortId, STATUS_FLOW, STATUS_PILL } from '@/lib/format';
import DeliveryAssign from '@/components/admin/DeliveryAssign';

const QUICK_TABS = [
    { key: '', label: 'All', dot: 'bg-slate-400' },
    { key: 'Placed', label: 'Pending', dot: 'bg-amber-500' },
    { key: 'Processing', label: 'Confirmed', dot: 'bg-blue-500' },
    { key: 'Shipped', label: 'Shipped', dot: 'bg-indigo-500' },
    { key: 'Delivered', label: 'Delivered', dot: 'bg-emerald-500' },
    { key: 'Cancelled', label: 'Cancelled', dot: 'bg-rose-500' },
];

const ACCENT = {
    Placed: 'bg-amber-400',
    Processing: 'bg-blue-500',
    Shipped: 'bg-indigo-500',
    Delivered: 'bg-emerald-500',
    Cancelled: 'bg-rose-400',
    'Pending Payment': 'bg-slate-300',
};

const NEXT_ACTION_LABEL = {
    Placed: 'Confirm order',
    Processing: 'Mark as shipped',
    Shipped: 'Mark as delivered',
};

const DISPLAY_STATUS = {
    Placed: 'Pending',
    Processing: 'Confirmed',
    Shipped: 'Shipped',
    Delivered: 'Delivered',
    Cancelled: 'Cancelled',
    'Pending Payment': 'Pending Payment',
};

const VEHICLE = {
    cycle: { label: 'Cycle', icon: '🚲' },
    motorcycle: { label: 'Motorcycle', icon: '🛵' },
    car: { label: 'Car', icon: '🚗' },
};

const ACTIVE = ['assigned', 'accepted', 'picked_up', 'out_for_delivery'];
const SHOP_LEG = ['assigned', 'accepted'];
const RIDER_FRESH_MS = 90000;

const AVATAR_GRADIENTS = [
    'from-[#0b2a5b] to-blue-600',
    'from-blue-600 to-cyan-500',
    'from-emerald-600 to-teal-500',
    'from-indigo-600 to-violet-500',
    'from-amber-500 to-orange-500',
];

const avatarGradient = (id = '') => {
    let sum = 0;
    for (let i = 0; i < id.length; i += 1) sum += id.charCodeAt(i);
    return AVATAR_GRADIENTS[sum % AVATAR_GRADIENTS.length];
};

const unitLabel = (n) => `${n} ${n === 1 ? 'unit' : 'units'}`;

const fallbackImg = (e) => {
    e.currentTarget.onerror = null;
    e.currentTarget.src = 'https://placehold.co/120x120?text=Toy';
};

// Payment state shown on every card: paid, due, awaiting online payment or cancelled.
const paymentState = (o) => {
    if (o.status === 'Cancelled') return { label: 'Cancelled', cls: 'bg-rose-50 text-rose-700 ring-rose-200' };
    if (o.status === 'Pending Payment') {
        return { label: 'Awaiting online payment', cls: 'bg-slate-100 text-slate-600 ring-slate-200' };
    }
    if (o.isPaid) {
        return {
            label: o.paymentMethod === 'cod' ? 'COD · Collected' : 'Paid online',
            cls: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
        };
    }
    return {
        label: o.paymentMethod === 'cod' ? 'COD · Due on delivery' : 'Payment pending',
        cls: 'bg-amber-50 text-amber-700 ring-amber-200',
    };
};

// Bill breakdown used in the expanded section.
const billOf = (o) => {
    const items = o.items || [];
    const itemTotal = items.reduce((s, i) => s + (i.price || 0) * (i.qty || 1), 0);
    const delivery = o.shippingPrice || 0;
    const discount =
        typeof o.discount === 'number' ? o.discount : Math.max(0, itemTotal + delivery - (o.totalPrice || itemTotal));
    const total = o.totalPrice ?? Math.max(0, itemTotal - discount + delivery);
    return { itemTotal, delivery, discount, total };
};

// Rider info for the list card. Uses only data already on the order, so the list makes no Google calls.
// The live distance is a straight-line estimate, which is enough for a list badge.
function deliveryInfo(o, warehouse) {
    const boy = o.deliveryBoy && typeof o.deliveryBoy === 'object' ? o.deliveryBoy : null;
    const vehicle = VEHICLE[boy?.vehicleType] || VEHICLE.motorcycle;
    const isActive = ACTIVE.includes(o.deliveryStatus);
    const rider = isActive ? toPoint(boy?.location) : null;
    const updatedAt = boy?.location?.updatedAt ? new Date(boy.location.updatedAt).getTime() : 0;
    const fresh = Boolean(rider) && Date.now() - updatedAt < RIDER_FRESH_MS;

    const leg = SHOP_LEG.includes(o.deliveryStatus) ? 'shop' : 'customer';
    const target = leg === 'shop' ? toPoint(warehouse) : toPoint(o.shippingAddress);
    const liveKm = fresh && target ? haversineKm(rider, target) : null;

    const tripKm = o.routeInfo?.distanceM ? o.routeInfo.distanceM / 1000 : null;
    const tripMin = o.routeInfo?.durationS ? Math.max(1, Math.round(o.routeInfo.durationS / 60)) : null;

    return { boy, vehicle, fresh, leg, liveKm, tripKm, tripMin };
}

function OrderCard({ o, onStatusChange, busyId, warehouse, onRefresh }) {
    const [open, setOpen] = useState(false);

    const locked = ['Cancelled', 'Delivered', 'Pending Payment'].includes(o.status);
    const idx = STATUS_FLOW.indexOf(o.status);
    const nextStatus = idx >= 0 && idx < STATUS_FLOW.length - 1 ? STATUS_FLOW[idx + 1] : null;
    const actionLabel = nextStatus ? NEXT_ACTION_LABEL[o.status] || `Mark as ${nextStatus}` : null;

    const items = o.items || [];
    const totalQty = items.reduce((s, i) => s + (i.qty || 1), 0);
    const extraCount = Math.max(0, items.length - 4);
    const bill = billOf(o);
    const pay = paymentState(o);
    const delivery = deliveryInfo(o, warehouse);
    const showDelivery = !['Cancelled', 'Pending Payment'].includes(o.status);

    const addr = o.shippingAddress || o.address || {};
    const addressLine = [addr.address || addr.line1, addr.landmark, addr.city, addr.state, addr.pincode || addr.postalCode]
        .filter(Boolean)
        .join(', ');

    const isBusy = busyId === o._id;
    const shortCode = String(shortId(o._id) || '').replace(/^#+/, '');
    const customerName = o.user?.name || addr.name || 'Customer';
    const isConfirm = o.status === 'Placed';

    return (
        <article className="group relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm transition duration-300 hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-lg">
            <span aria-hidden="true" className={`absolute inset-y-0 left-0 w-1 ${ACCENT[o.status] || 'bg-slate-300'}`} />

            <div className="p-4 pl-5 sm:p-5 sm:pl-6">
                {/* Header */}
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="flex min-w-0 items-start gap-3">
                        <span
                            className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-gradient-to-br text-sm font-extrabold text-white shadow-md ${avatarGradient(o._id)}`}
                        >
                            {customerName[0].toUpperCase()}
                        </span>

                        <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                                {o.user?._id ? (
                                    <Link
                                        href={`/admin/users/${o.user._id}`}
                                        className="truncate text-sm font-extrabold text-slate-900 transition hover:text-[#0b2a5b] hover:underline sm:text-base"
                                    >
                                        {customerName}
                                    </Link>
                                ) : (
                                    <span className="truncate text-sm font-extrabold text-slate-900 sm:text-base">{customerName}</span>
                                )}
                                <span className="rounded-md bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] font-bold text-slate-500">
                                    #{shortCode}
                                </span>
                                <span
                                    className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${STATUS_PILL[o.status] || 'border-slate-200 bg-slate-100 text-slate-700'}`}
                                >
                                    {DISPLAY_STATUS[o.status] || o.status}
                                </span>
                            </div>

                            <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1.5 text-xs text-slate-500">
                                {o.user?.email && (
                                    <span className="inline-flex max-w-full items-center gap-1 truncate">
                                        <Mail size={11} className="shrink-0 text-slate-400" />
                                        <span className="truncate">{o.user.email}</span>
                                    </span>
                                )}
                                <span className="inline-flex items-center gap-1 whitespace-nowrap">
                                    <Clock size={11} className="shrink-0 text-slate-400" />
                                    {dateTime(o.createdAt)}
                                </span>

                                {delivery.boy ? (
                                    <span className="inline-flex items-center gap-1.5 rounded-md bg-slate-50 px-2 py-0.5 font-semibold text-slate-700 ring-1 ring-slate-200">
                                        <span aria-hidden="true">{delivery.vehicle.icon}</span>
                                        {delivery.boy.name}
                                    </span>
                                ) : (
                                    showDelivery && (
                                        <span className="inline-flex items-center gap-1 rounded-md bg-amber-50 px-2 py-0.5 font-semibold text-amber-700 ring-1 ring-amber-200">
                                            <Bike size={11} /> Not assigned
                                        </span>
                                    )
                                )}

                                {delivery.boy && delivery.liveKm != null && (
                                    <span
                                        title="Straight-line distance from the rider's last GPS point"
                                        className="inline-flex items-center gap-1.5 rounded-md bg-emerald-50 px-2 py-0.5 font-bold text-emerald-700 ring-1 ring-emerald-200"
                                    >
                                        <span className="relative flex h-2 w-2">
                                            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                                            <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
                                        </span>
                                        ~{fmtKm(delivery.liveKm)} {delivery.leg === 'shop' ? 'to shop' : 'to customer'}
                                    </span>
                                )}

                                {delivery.tripKm != null && (
                                    <span className="inline-flex items-center gap-1 rounded-md bg-blue-50 px-2 py-0.5 font-semibold text-blue-700 ring-1 ring-blue-100">
                                        Trip {fmtKm(delivery.tripKm)}
                                        {delivery.tripMin ? ` · ${fmtMin(delivery.tripMin)}` : ''}
                                    </span>
                                )}
                            </div>
                        </div>
                    </div>

                    <div className="flex items-center justify-between gap-3 border-t border-slate-100 pt-3 sm:block sm:shrink-0 sm:border-0 sm:pt-0 sm:text-right">
                        <span className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-bold ring-1 ${pay.cls}`}>{pay.label}</span>
                        <p className="text-xl font-extrabold tracking-tight text-slate-900 tabular-nums sm:mt-1.5 sm:text-2xl">{inr(bill.total)}</p>
                    </div>
                </div>

                {/* Items strip and payment method */}
                <div className="mt-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                    <div className="flex items-center gap-3">
                        <div className="flex -space-x-2">
                            {items.slice(0, 4).map((i, k) => (
                                <div
                                    key={i.product || i._id || k}
                                    title={i.name || 'Item'}
                                    className="relative h-12 w-12 shrink-0 overflow-hidden rounded-xl border-2 border-white bg-slate-50 shadow-sm ring-1 ring-slate-200"
                                >
                                    <img
                                        src={cld(i.image, 140)}
                                        alt={i.name || 'Order item'}
                                        loading="lazy"
                                        className="h-full w-full object-contain p-1"
                                        onError={fallbackImg}
                                    />
                                </div>
                            ))}
                            {extraCount > 0 && (
                                <div className="grid h-12 w-12 shrink-0 place-items-center rounded-xl border-2 border-white bg-slate-100 text-xs font-bold text-slate-600 shadow-sm ring-1 ring-slate-200">
                                    +{extraCount}
                                </div>
                            )}
                        </div>
                        <span className="text-xs font-semibold text-slate-500">{unitLabel(totalQty)}</span>
                    </div>

                    <span className="inline-flex w-fit items-center gap-1.5 rounded-lg bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-600 ring-1 ring-slate-200">
                        <CreditCard size={13} className="text-slate-400" />
                        {o.paymentMethod === 'cod' ? 'Cash on Delivery' : 'Razorpay'}
                    </span>
                </div>

                {/* Actions */}
                <div className="mt-4 flex flex-col gap-3 border-t border-slate-100 pt-3.5 md:flex-row md:items-center md:justify-between">
                    <div className="flex flex-wrap items-center gap-2">
                        {!locked && actionLabel && nextStatus ? (
                            <>
                                <button
                                    type="button"
                                    disabled={isBusy}
                                    onClick={() => onStatusChange(o._id, nextStatus)}
                                    className={`inline-flex h-10 items-center gap-1.5 rounded-xl px-4 text-xs font-bold text-white shadow-md transition hover:shadow-lg active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm ${isConfirm ? 'bg-gradient-to-r from-emerald-600 to-teal-500' : 'bg-gradient-to-r from-[#0b2a5b] to-blue-700'
                                        }`}
                                >
                                    {isBusy ? <RefreshCw size={15} className="animate-spin" /> : <CheckCircle2 size={15} />}
                                    <span>{isBusy ? 'Updating…' : actionLabel}</span>
                                </button>

                                <button
                                    type="button"
                                    disabled={isBusy}
                                    onClick={() => onStatusChange(o._id, 'Cancelled')}
                                    className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50/70 px-4 text-xs font-bold text-rose-600 transition hover:bg-rose-100 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm"
                                >
                                    <XCircle size={15} />
                                    <span>Cancel order</span>
                                </button>
                            </>
                        ) : (
                            <span className="text-xs font-medium text-slate-400">
                                {o.status === 'Delivered'
                                    ? 'Order completed and delivered'
                                    : o.status === 'Cancelled'
                                        ? 'Order cancelled · no further actions'
                                        : 'Waiting for online payment confirmation'}
                            </span>
                        )}
                    </div>

                    <div className="flex items-center justify-between gap-4 md:justify-end">
                        <button
                            type="button"
                            onClick={() => setOpen((v) => !v)}
                            aria-expanded={open}
                            className="inline-flex items-center gap-1 text-xs font-bold text-orange-600 transition hover:text-orange-700 sm:text-sm"
                        >
                            <span>{open ? 'Hide details' : delivery.boy && delivery.fresh ? 'Live map' : 'View details'}</span>
                            <ChevronDown size={15} className={`transition-transform duration-300 ${open ? 'rotate-180' : ''}`} />
                        </button>

                        <Link
                            href={`/admin/orders/${o._id}`}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 transition hover:text-[#0b2a5b] sm:text-sm"
                        >
                            <span>Full page</span>
                            <ArrowUpRight size={14} />
                        </Link>
                    </div>
                </div>
            </div>

            {/* Expandable details */}
            <div className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out ${open ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'}`}>
                <div className="min-h-0 overflow-hidden">
                    <div className="grid gap-5 border-t border-slate-200/80 bg-slate-50/60 p-4 sm:p-5 lg:grid-cols-12">
                        <div className="space-y-4 lg:col-span-7">
                            <div>
                                <div className="mb-2.5 flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
                                    <Package size={13} />
                                    <span>Items ({items.length})</span>
                                </div>
                                <div className="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200/80 bg-white">
                                    {items.map((i, k) => (
                                        <div key={i.product || i._id || k} className="flex items-center justify-between gap-3 p-3 transition-colors duration-200 hover:bg-slate-50">
                                            <div className="flex min-w-0 items-center gap-3">
                                                <img
                                                    src={cld(i.image, 140)}
                                                    alt={i.name || 'Product'}
                                                    loading="lazy"
                                                    className="h-12 w-12 shrink-0 rounded-lg border border-slate-200/70 bg-slate-50 object-contain p-1"
                                                    onError={fallbackImg}
                                                />
                                                <div className="min-w-0">
                                                    <p className="line-clamp-1 text-xs font-bold text-slate-900 sm:text-sm">{i.name}</p>
                                                    <p className="text-xs text-slate-500">
                                                        {inr(i.price)} × {i.qty || 1}
                                                    </p>
                                                </div>
                                            </div>
                                            <span className="shrink-0 text-xs font-extrabold text-slate-900 tabular-nums sm:text-sm">
                                                {inr((i.price || 0) * (i.qty || 1))}
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            <div className="space-y-1.5 rounded-xl border border-slate-200/80 bg-white p-3.5 text-xs sm:text-sm">
                                <div className="flex justify-between text-slate-500">
                                    <span>Item total</span>
                                    <span className="font-semibold text-slate-800 tabular-nums">{inr(bill.itemTotal)}</span>
                                </div>
                                {bill.discount > 0 && (
                                    <div className="flex justify-between text-blue-600">
                                        <span>Discount</span>
                                        <span className="font-semibold tabular-nums">-{inr(bill.discount)}</span>
                                    </div>
                                )}
                                <div className="flex justify-between text-slate-500">
                                    <span>Delivery</span>
                                    <span className={bill.delivery ? 'font-semibold text-slate-800 tabular-nums' : 'font-bold text-emerald-600'}>
                                        {bill.delivery ? inr(bill.delivery) : 'FREE'}
                                    </span>
                                </div>
                                <div className="flex items-center justify-between border-t border-slate-100 pt-2 text-sm font-extrabold text-slate-900 sm:text-base">
                                    <span>Bill total</span>
                                    <span className="tabular-nums">{inr(bill.total)}</span>
                                </div>
                                <div className="flex items-center justify-between rounded-lg bg-slate-50 px-2.5 py-2 text-xs font-bold">
                                    <span className="text-slate-500">{o.isPaid ? 'Amount collected' : 'Amount due'}</span>
                                    <span className={o.isPaid ? 'text-emerald-700 tabular-nums' : 'text-amber-700 tabular-nums'}>{inr(bill.total)}</span>
                                </div>
                            </div>
                        </div>

                        <div className="space-y-4 lg:col-span-5">
                            <div>
                                <div className="mb-2.5 flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
                                    <MapPin size={13} />
                                    <span>Delivery address</span>
                                </div>
                                <div className="rounded-xl border border-slate-200/80 bg-white p-3.5 text-xs sm:text-sm">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <span className="font-bold text-slate-900">{addr.name || o.user?.name || 'Customer'}</span>
                                        <span className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-[10px] font-bold text-slate-600">
                                            {addr.addressType || 'Home'}
                                        </span>
                                    </div>
                                    {addr.phone && <p className="mt-1 font-medium text-slate-700">+91 {String(addr.phone).replace(/^\+91\s*/, '')}</p>}
                                    {addressLine && <p className="mt-1 leading-relaxed text-slate-500">{addressLine}</p>}
                                </div>
                            </div>

                            <div>
                                <div className="mb-2.5 text-[11px] font-extrabold uppercase tracking-wider text-slate-400">Order metadata</div>
                                <div className="space-y-2 rounded-xl border border-slate-200/80 bg-white p-3.5 text-xs sm:text-sm">
                                    <div>
                                        <span className="text-slate-400">Order ID: </span>
                                        <span className="break-all font-mono text-xs font-bold text-slate-800">#{o._id}</span>
                                    </div>
                                    <div>
                                        <span className="text-slate-400">Placed on: </span>
                                        <span className="font-semibold text-slate-800">{dateTime(o.createdAt)}</span>
                                    </div>
                                    <div>
                                        <span className="text-slate-400">Payment: </span>
                                        <span className="font-semibold text-slate-800">{pay.label}</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Delivery card: mounted only while open, so the socket and map run only for this order */}
                    {open && showDelivery && (
                        <div className="border-t border-slate-200/80 bg-white p-4 sm:p-5">
                            <DeliveryAssign order={o} warehouse={warehouse} onAssigned={onRefresh} />
                        </div>
                    )}
                </div>
            </div>
        </article>
    );
}

function Orders() {
    const sp = useSearchParams();
    const router = useRouter();

    const status = sp.get('status') || '';
    const date = sp.get('date') || '';
    const month = sp.get('month') || '';
    const deliveryBoy = sp.get('deliveryBoy') || '';
    const q = sp.get('q') || '';
    const page = Math.max(1, Number(sp.get('page') || 1));

    const [data, setData] = useState(null);
    const [deliveryBoys, setDeliveryBoys] = useState([]);
    const [loading, setLoading] = useState(true);
    const [busyId, setBusyId] = useState('');
    const [search, setSearch] = useState(q);

    useEffect(() => {
        setSearch(q);
    }, [q]);

    useEffect(() => {
        api('/admin/delivery-boys')
            .then((res) => setDeliveryBoys(Array.isArray(res) ? res : res?.items || []))
            .catch(() => { });
    }, []);

    const update = useCallback(
        (obj) => {
            const p = new URLSearchParams(sp.toString());
            Object.entries(obj).forEach(([k, v]) => (v === '' || v == null ? p.delete(k) : p.set(k, String(v))));
            if (!('page' in obj)) p.delete('page');
            const s = p.toString();
            router.replace(s ? `/admin/orders?${s}` : '/admin/orders', { scroll: false });
        },
        [router, sp]
    );

    // Debounced search: writes the query to the URL after the user stops typing.
    useEffect(() => {
        const t = setTimeout(() => {
            if (search.trim() !== q) update({ q: search.trim() });
        }, 350);
        return () => clearTimeout(t);
    }, [search, q, update]);

    const queryString = useMemo(() => {
        const params = new URLSearchParams();
        params.set('limit', '15');
        params.set('page', String(page));
        if (status) params.set('status', status);
        if (date) params.set('date', date);
        if (month) params.set('month', month);
        if (deliveryBoy) params.set('deliveryBoy', deliveryBoy);
        if (q) params.set('q', q);
        return params.toString();
    }, [status, date, month, deliveryBoy, q, page]);

    const load = useCallback(
        () =>
            api(`/admin/orders?${queryString}`)
                .then(setData)
                .catch((e) => toast.error(e.message)),
        [queryString]
    );

    useEffect(() => {
        setLoading(true);
        load().finally(() => setLoading(false));
    }, [load]);

    // Live refresh from the dashboard activity event, and a light poll so rider updates show up.
    useEffect(() => {
        const on = () => load();
        window.addEventListener('bt:admin-activity', on);
        const t = setInterval(load, 30000);
        return () => {
            window.removeEventListener('bt:admin-activity', on);
            clearInterval(t);
        };
    }, [load]);

    const changeStatus = async (id, s) => {
        if (s === 'Cancelled' && !window.confirm('Cancel this order? Stock will be restored automatically.')) return;
        setBusyId(id);
        try {
            await api(`/admin/orders/${id}/status`, { method: 'PATCH', body: { status: s } });
            toast.success(`Order marked as ${DISPLAY_STATUS[s] || s}`);
            await load();
        } catch (e) {
            toast.error(e.message);
        } finally {
            setBusyId('');
        }
    };

    const items = data?.items || [];
    const pages = data?.pages || 1;
    const statusCounts = data?.statusCounts || {};
    const warehouse = data?.warehouse || null;

    const tabCounts = useMemo(() => {
        if (!data) return {};
        return {
            '': data.total ?? items.length,
            Placed: statusCounts.Placed ?? 0,
            Processing: statusCounts.Processing ?? 0,
            Shipped: statusCounts.Shipped ?? 0,
            Delivered: statusCounts.Delivered ?? 0,
            Cancelled: statusCounts.Cancelled ?? 0,
        };
    }, [data, items.length, statusCounts]);

    const awaitingAction = (statusCounts.Placed || 0) + (statusCounts.Processing || 0);
    const pageValue = items.filter((o) => o.status !== 'Cancelled').reduce((s, o) => s + (o.totalPrice || 0), 0);

    const chips = [];
    if (date) {
        chips.push([
            'Date',
            new Date(`${date}T00:00:00`).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }),
            () => update({ date: '' }),
        ]);
    }
    if (month) {
        chips.push([
            'Month',
            new Date(`${month}-01T00:00:00`).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' }),
            () => update({ month: '' }),
        ]);
    }
    if (deliveryBoy) {
        const partner = deliveryBoys.find((b) => b._id === deliveryBoy);
        chips.push(['Partner', partner?.name || deliveryBoy, () => update({ deliveryBoy: '' })]);
    }

    const hasActiveFilters = Boolean(status || date || month || deliveryBoy || q);

    const summary = [
        { label: 'Total orders', value: data?.total ?? '—', icon: Package, tone: 'text-blue-200' },
        { label: 'Awaiting action', value: data ? awaitingAction : '—', icon: Clock, tone: 'text-amber-200' },
        { label: 'Delivered', value: data ? statusCounts.Delivered ?? 0 : '—', icon: CheckCircle2, tone: 'text-emerald-200' },
        { label: 'Value on page', value: data ? inr(pageValue) : '—', icon: Wallet, tone: 'text-indigo-200' },
    ];

    return (
        <div className="min-w-0 space-y-5">
            {/* Hero header */}
            <section className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#0b2a5b] via-blue-800 to-indigo-700 p-5 text-white shadow-lg sm:p-6">
                <div aria-hidden="true" className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-white/10 blur-2xl" />
                <div aria-hidden="true" className="pointer-events-none absolute -bottom-20 left-1/3 h-48 w-48 rounded-full bg-cyan-300/10 blur-2xl" />

                <div className="relative flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
                    <div>
                        <p className="text-[11px] font-bold uppercase tracking-widest text-blue-200">Order management</p>
                        <h1 className="mt-1 text-2xl font-extrabold tracking-tight sm:text-3xl">Orders</h1>
                        <p className="mt-1 text-sm text-blue-100/90">Confirm, ship and track every customer order from one place.</p>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:min-w-[600px]">
                        {summary.map(({ label, value, icon: Icon, tone }) => (
                            <div key={label} className="rounded-xl bg-white/10 p-3 ring-1 ring-white/15 backdrop-blur-sm">
                                <div className="flex items-center justify-between">
                                    <span className="text-[11px] font-semibold text-blue-100/90">{label}</span>
                                    <Icon size={14} className={tone} />
                                </div>
                                <p className="mt-1.5 truncate text-lg font-extrabold tabular-nums sm:text-xl">{value}</p>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* Toolbar */}
            <div className="space-y-3 rounded-2xl border border-slate-200/80 bg-white p-3 shadow-sm sm:p-3.5">
                <div className="no-scrollbar -mx-1 flex gap-1.5 overflow-x-auto px-1 pb-0.5">
                    {QUICK_TABS.map((tab) => {
                        const active = status === tab.key;
                        const count = tabCounts[tab.key];
                        return (
                            <button
                                key={tab.key || 'all'}
                                type="button"
                                onClick={() => update({ status: tab.key })}
                                className={`inline-flex shrink-0 items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-bold transition-all duration-200 active:scale-[0.97] sm:text-sm ${active
                                    ? 'bg-[#0b2a5b] text-white shadow-md'
                                    : 'border border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900'
                                    }`}
                            >
                                <span className={`h-2 w-2 rounded-full ${active ? 'bg-white' : tab.dot}`} />
                                <span>{tab.label}</span>
                                <span
                                    className={`inline-flex min-w-[1.25rem] items-center justify-center rounded-full px-1.5 py-0.5 text-[11px] font-extrabold tabular-nums ${active ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
                                        }`}
                                >
                                    {count == null ? '…' : count}
                                </span>
                            </button>
                        );
                    })}
                </div>

                <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
                    <div className="relative min-w-0 flex-1">
                        <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                        <input
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Search by customer name, email, phone, or order ID"
                            className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50/60 pl-10 pr-9 text-sm font-medium text-slate-800 placeholder:text-slate-400 outline-none transition focus:border-[#0b2a5b] focus:bg-white focus:ring-2 focus:ring-[#0b2a5b]/15"
                        />
                        {search && (
                            <button
                                type="button"
                                onClick={() => setSearch('')}
                                aria-label="Clear search"
                                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
                            >
                                <X size={14} />
                            </button>
                        )}
                    </div>

                    <select
                        value={deliveryBoy}
                        onChange={(e) => update({ deliveryBoy: e.target.value })}
                        aria-label="Filter by delivery partner"
                        className="h-10 w-full shrink-0 rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 text-sm font-semibold text-slate-700 outline-none transition focus:border-[#0b2a5b] focus:bg-white focus:ring-2 focus:ring-[#0b2a5b]/15 sm:w-56"
                    >
                        <option value="">All delivery partners</option>
                        {deliveryBoys.map((b) => (
                            <option key={b._id} value={b._id}>
                                {VEHICLE[b.vehicleType]?.icon || '🛵'} {b.name}
                            </option>
                        ))}
                    </select>

                    <button
                        type="button"
                        onClick={() => load()}
                        aria-label="Refresh orders"
                        className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-bold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50 active:scale-95"
                    >
                        <RefreshCw size={14} className={loading ? 'animate-spin text-[#0b2a5b]' : ''} />
                        <span>Refresh</span>
                    </button>
                </div>
            </div>

            {/* Filter chips and result count */}
            <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                    {chips.map(([k, v, remove]) => (
                        <button
                            key={k}
                            type="button"
                            onClick={remove}
                            className="group inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-blue-900 ring-1 ring-blue-100 transition hover:bg-blue-100"
                        >
                            <span>
                                {k}: {v}
                            </span>
                            <X size={13} className="text-blue-500 transition group-hover:text-rose-600" />
                        </button>
                    ))}
                </div>
                {data && (
                    <p className="text-xs font-medium text-slate-500">
                        Showing <span className="font-bold text-slate-800">{items.length}</span> of{' '}
                        <span className="font-bold text-slate-800">{data.total ?? 0}</span> · Page {page} of {pages}
                    </p>
                )}
            </div>

            {/* Orders list */}
            <div className={`space-y-3.5 transition-opacity duration-300 ${loading && data ? 'opacity-60' : 'opacity-100'}`}>
                {!data && [1, 2, 3].map((i) => <div key={i} className="h-48 animate-pulse rounded-2xl bg-slate-200/70" />)}

                {data && items.length === 0 && (
                    <div className="grid place-items-center rounded-2xl border border-dashed border-slate-300 bg-white px-4 py-16 text-center">
                        <div>
                            <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-slate-100">
                                <SearchX className="h-7 w-7 text-slate-400" />
                            </div>
                            <p className="mt-3 text-base font-bold text-slate-800">No matching orders found</p>
                            <p className="mt-1 text-xs text-slate-500">Try a different keyword or clear the active filters.</p>
                            {hasActiveFilters && (
                                <button
                                    type="button"
                                    onClick={() => {
                                        setSearch('');
                                        router.replace('/admin/orders');
                                    }}
                                    className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[#0b2a5b] px-4 py-2 text-xs font-bold text-white transition hover:bg-blue-900 active:scale-95"
                                >
                                    Reset filters
                                </button>
                            )}
                        </div>
                    </div>
                )}

                {items.map((o) => (
                    <OrderCard
                        key={o._id}
                        o={o}
                        onStatusChange={changeStatus}
                        busyId={busyId}
                        warehouse={warehouse}
                        onRefresh={load}
                    />
                ))}
            </div>

            {/* Pagination */}
            {pages > 1 && (
                <div className="flex items-center justify-center gap-3 pt-2">
                    <button
                        type="button"
                        disabled={page <= 1}
                        onClick={() => update({ page: page - 1 })}
                        aria-label="Previous page"
                        className="grid h-10 w-10 place-items-center rounded-xl border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-50 active:scale-95 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                        <ChevronLeft size={16} />
                    </button>
                    <span className="rounded-xl bg-white px-4 py-2 text-xs font-bold text-slate-700 shadow-sm ring-1 ring-slate-200 tabular-nums sm:text-sm">
                        Page {page} of {pages}
                    </span>
                    <button
                        type="button"
                        disabled={page >= pages}
                        onClick={() => update({ page: page + 1 })}
                        aria-label="Next page"
                        className="grid h-10 w-10 place-items-center rounded-xl border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-50 active:scale-95 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                        <ChevronRight size={16} />
                    </button>
                </div>
            )}
        </div>
    );
}

export default function AdminOrdersPage() {
    return (
        <Suspense
            fallback={
                <div className="space-y-4">
                    <div className="h-36 animate-pulse rounded-2xl bg-slate-200/70" />
                    <div className="h-48 animate-pulse rounded-2xl bg-slate-200/70" />
                    <div className="h-48 animate-pulse rounded-2xl bg-slate-200/70" />
                </div>
            }
        >
            <Orders />
        </Suspense>
    );
}