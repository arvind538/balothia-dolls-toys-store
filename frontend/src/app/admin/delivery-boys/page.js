'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
    Plus,
    Loader2,
    Trash2,
    Pencil,
    X,
    Bike,
    Phone,
    MoreVertical,
    Search,
    Mail,
    PackageCheck,
    Wallet,
    Send,
    ExternalLink,
    MapPin,
    Clock,
    IndianRupee,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { api, inr } from '@/lib/api';
import { dateTime, shortId, STATUS_PILL } from '@/lib/format';

const EMPTY = {
    name: '',
    email: '',
    phone: '',
    password: '',
    vehicleNumber: '',
    monthlySalary: '',
};

const DISPLAY_STATUS = {
    Placed: 'Pending',
    Processing: 'Confirmed',
    Shipped: 'Shipped',
    Delivered: 'Delivered',
    Cancelled: 'Cancelled',
    'Pending Payment': 'Pending Payment',
};

/* ---------------- Add / Edit Partner Modal ---------------- */

function PartnerFormModal({ initial, onClose, onSaved }) {
    const [f, setF] = useState(
        initial
            ? { ...EMPTY, ...initial, password: '', monthlySalary: initial.monthlySalary ?? '' }
            : EMPTY
    );
    const [saving, setSaving] = useState(false);

    const set = (k, v) => setF((s) => ({ ...s, [k]: v }));

    useEffect(() => {
        const handleKeyDown = (e) => {
            if (e.key === 'Escape' && !saving) onClose();
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [onClose, saving]);

    const submit = async (e) => {
        e.preventDefault();
        setSaving(true);
        try {
            const salary = f.monthlySalary === '' ? 0 : Math.max(0, Number(f.monthlySalary) || 0);

            if (initial) {
                const body = {
                    name: f.name.trim(),
                    phone: f.phone.trim(),
                    vehicleNumber: f.vehicleNumber?.trim() || '',
                    monthlySalary: salary,
                };
                if (f.password) body.password = f.password;
                await api(`/admin/delivery-boys/${initial._id}`, {
                    method: 'PUT',
                    body,
                });
            } else {
                await api('/admin/delivery-boys', {
                    method: 'POST',
                    body: {
                        name: f.name.trim(),
                        email: f.email.trim(),
                        phone: f.phone.trim(),
                        password: f.password,
                        vehicleNumber: f.vehicleNumber?.trim() || '',
                        monthlySalary: salary,
                    },
                });
            }
            toast.success(
                initial ? 'Delivery partner updated' : 'Delivery partner added'
            );
            onSaved();
            onClose();
        } catch (err) {
            toast.error(err.message);
        } finally {
            setSaving(false);
        }
    };

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-[2px]"
            onMouseDown={(e) => {
                if (e.target === e.currentTarget && !saving) onClose();
            }}
        >
            <form
                onSubmit={submit}
                className="w-full max-w-md space-y-4 rounded-2xl border border-slate-200/90 bg-white p-6 shadow-2xl"
            >
                <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3.5">
                    <div>
                        <h2 className="text-lg font-bold tracking-tight text-[#0b2a5b]">
                            {initial ? 'Edit Delivery Partner' : 'Add Delivery Partner'}
                        </h2>
                        <p className="mt-0.5 text-xs text-slate-500">
                            {initial
                                ? 'Update partner contact, vehicle, salary, or login credentials.'
                                : 'Create a new delivery partner profile for order fulfilment.'}
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        disabled={saving}
                        aria-label="Close modal"
                        className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:opacity-50"
                    >
                        <X size={18} />
                    </button>
                </div>

                <div className="space-y-3">
                    <div>
                        <label className="mb-1 block text-xs font-semibold text-slate-700">
                            Full Name
                        </label>
                        <input
                            required
                            placeholder="e.g. Arvind Kumar"
                            value={f.name}
                            onChange={(e) => set('name', e.target.value)}
                            className="input w-full rounded-xl border-slate-200 text-sm transition-colors focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15"
                        />
                    </div>

                    {!initial && (
                        <div>
                            <label className="mb-1 block text-xs font-semibold text-slate-700">
                                Email Address
                            </label>
                            <input
                                required
                                type="email"
                                placeholder="e.g. arvind@balothia.com"
                                value={f.email}
                                onChange={(e) => set('email', e.target.value)}
                                className="input w-full rounded-xl border-slate-200 text-sm transition-colors focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15"
                            />
                        </div>
                    )}

                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <label className="mb-1 block text-xs font-semibold text-slate-700">
                                Mobile Number
                            </label>
                            <input
                                required
                                placeholder="10-digit mobile number"
                                value={f.phone}
                                onChange={(e) => set('phone', e.target.value)}
                                className="input w-full rounded-xl border-slate-200 text-sm transition-colors focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15"
                            />
                        </div>
                        <div>
                            <label className="mb-1 block text-xs font-semibold text-slate-700">
                                Vehicle Number{' '}
                                <span className="font-normal text-slate-400">(optional)</span>
                            </label>
                            <input
                                placeholder="e.g. RJ 14 AB 1234"
                                value={f.vehicleNumber || ''}
                                onChange={(e) => set('vehicleNumber', e.target.value)}
                                className="input w-full rounded-xl border-slate-200 text-sm uppercase transition-colors focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15"
                            />
                        </div>
                    </div>

                    <div>
                        <label className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                            <IndianRupee size={12} className="text-slate-400" />
                            Monthly Salary{' '}
                            <span className="font-normal text-slate-400">(optional, 0 = none)</span>
                        </label>
                        <input
                            type="number"
                            min="0"
                            placeholder="e.g. 8000"
                            value={f.monthlySalary}
                            onChange={(e) => set('monthlySalary', e.target.value)}
                            className="input w-full rounded-xl border-slate-200 text-sm transition-colors focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15"
                        />
                        <p className="mt-1 text-[11px] leading-snug text-slate-400">
                            A fixed amount paid every month, in addition to per-delivery earnings.
                        </p>
                    </div>

                    <div>
                        <label className="mb-1 block text-xs font-semibold text-slate-700">
                            {initial ? 'New Password' : 'Password'}
                        </label>
                        <input
                            required={!initial}
                            type="password"
                            placeholder={
                                initial
                                    ? 'Leave blank to keep current password'
                                    : 'Create account password'
                            }
                            value={f.password}
                            onChange={(e) => set('password', e.target.value)}
                            className="input w-full rounded-xl border-slate-200 text-sm transition-colors focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15"
                        />
                    </div>
                </div>

                <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 pt-4">
                    <button
                        type="button"
                        onClick={onClose}
                        disabled={saving}
                        className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 hover:text-slate-800 disabled:opacity-50"
                    >
                        Cancel
                    </button>
                    <button
                        type="submit"
                        disabled={saving}
                        className="btn inline-flex items-center justify-center gap-2 rounded-xl px-5 py-2 text-sm font-semibold shadow-sm transition active:scale-[0.99] disabled:opacity-60"
                    >
                        {saving && <Loader2 size={15} className="animate-spin" />}
                        {saving ? 'Saving...' : 'Save Partner'}
                    </button>
                </div>
            </form>
        </div>
    );
}

/* ---------------- Active Orders Popup Modal ---------------- */

function PartnerOrdersModal({ partner, onClose }) {
    const [orders, setOrders] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        const onKey = (e) => {
            if (e.key === 'Escape') onClose();
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [onClose]);

    useEffect(() => {
        let active = true;
        setLoading(true);
        setError('');

        const fetchPartnerOrders = async () => {
            try {
                const res = await api(`/admin/delivery-boys/${partner._id}/orders`);
                const list = Array.isArray(res) ? res : res?.orders || res?.items || [];
                if (active) setOrders(list);
            } catch {
                try {
                    const fallback = await api(
                        `/admin/orders?deliveryBoy=${encodeURIComponent(partner._id)}&limit=30`
                    );
                    const list = Array.isArray(fallback)
                        ? fallback
                        : fallback?.items || fallback?.orders || [];
                    if (active) setOrders(list);
                } catch (err) {
                    if (active) setError(err.message || 'Could not load active orders');
                }
            } finally {
                if (active) setLoading(false);
            }
        };

        fetchPartnerOrders();
        return () => {
            active = false;
        };
    }, [partner._id]);

    const visibleOrders = useMemo(() => {
        if (!Array.isArray(orders)) return [];
        const activeOnly = orders.filter((o) => !['Delivered', 'Cancelled'].includes(o.status));
        return activeOnly.length > 0 ? activeOnly : orders;
    }, [orders]);

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-3 sm:p-4 backdrop-blur-[2px]"
            onMouseDown={(e) => {
                if (e.target === e.currentTarget) onClose();
            }}
        >
            <div className="flex max-h-[86vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-2xl">
                <div className="flex items-start justify-between gap-3 border-b border-slate-100 px-5 py-4">
                    <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                            <h2 className="truncate text-lg font-bold tracking-tight text-[#0b2a5b]">
                                {partner.name}
                            </h2>
                            <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-bold text-blue-700 ring-1 ring-blue-200/70">
                                {Number(partner.activeOrders) || visibleOrders.length} active
                            </span>
                        </div>
                        <p className="mt-0.5 text-xs text-slate-500">
                            Assigned customer orders &amp; delivery details
                            {partner.vehicleNumber ? ` · ${partner.vehicleNumber}` : ''}
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Close orders modal"
                        className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                    >
                        <X size={18} />
                    </button>
                </div>

                <div className="flex-1 space-y-3 overflow-y-auto bg-slate-50/60 p-4 sm:p-5">
                    {loading && (
                        <div className="flex items-center justify-center py-12 text-sm font-medium text-slate-500">
                            <Loader2 size={18} className="mr-2 animate-spin text-blue-600" />
                            Loading assigned orders...
                        </div>
                    )}

                    {!loading && error && (
                        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-center text-xs font-medium text-rose-700">
                            {error}
                        </div>
                    )}

                    {!loading && !error && visibleOrders.length === 0 && (
                        <div className="rounded-2xl border border-dashed border-slate-200 bg-white px-4 py-12 text-center">
                            <PackageCheck className="mx-auto h-9 w-9 text-slate-300" />
                            <p className="mt-2 text-sm font-bold text-slate-800">
                                No active orders right now
                            </p>
                            <p className="mt-0.5 text-xs text-slate-500">
                                Orders assigned to {partner.name} will appear here.
                            </p>
                        </div>
                    )}

                    {!loading &&
                        !error &&
                        visibleOrders.map((o) => {
                            const addr = o.shippingAddress || o.address || {};
                            const customerName = o.user?.name || addr.name || o.customerName || 'Customer';
                            const phone = addr.phone || o.user?.phone || '';
                            const cityLine = [addr.city, addr.state, addr.pincode || addr.postalCode]
                                .filter(Boolean)
                                .join(', ');
                            const itemsCount = (o.items || []).reduce((sum, item) => sum + (item.qty || 1), 0);
                            const idLabel = String(shortId(o._id) || o._id || '').replace(/^#+/, '');

                            return (
                                <div
                                    key={o._id}
                                    className="rounded-xl border border-slate-200/90 bg-white p-4 shadow-2xs transition hover:border-blue-200"
                                >
                                    <div className="flex flex-wrap items-start justify-between gap-2">
                                        <div>
                                            <div className="flex flex-wrap items-center gap-2">
                                                <span className="text-sm font-bold text-slate-900">{customerName}</span>
                                                <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-slate-500">
                                                    #{idLabel}
                                                </span>
                                                <span
                                                    className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${STATUS_PILL?.[o.status] || 'border-slate-200 bg-slate-100 text-slate-700'
                                                        }`}
                                                >
                                                    {DISPLAY_STATUS[o.status] || o.status}
                                                </span>
                                            </div>

                                            <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                                                {phone && (
                                                    <span className="inline-flex items-center gap-1 font-medium text-slate-700">
                                                        <Phone size={12} className="text-slate-400" />
                                                        {phone}
                                                    </span>
                                                )}
                                                {o.createdAt && (
                                                    <span className="inline-flex items-center gap-1">
                                                        <Clock size={12} className="text-slate-400" />
                                                        {dateTime(o.createdAt)}
                                                    </span>
                                                )}
                                            </div>
                                        </div>

                                        <div className="text-right">
                                            <p className="text-sm font-extrabold text-slate-900 tabular-nums">
                                                {inr(o.totalPrice)}
                                            </p>
                                            <p className="text-[11px] font-medium text-slate-400">
                                                {itemsCount} {itemsCount === 1 ? 'item' : 'items'} ·{' '}
                                                {o.paymentMethod === 'cod' ? 'COD' : 'Online'}
                                            </p>
                                        </div>
                                    </div>

                                    {cityLine && (
                                        <p className="mt-2.5 flex items-start gap-1.5 border-t border-slate-100 pt-2.5 text-xs text-slate-600">
                                            <MapPin size={13} className="mt-0.5 shrink-0 text-slate-400" />
                                            <span>{cityLine}</span>
                                        </p>
                                    )}

                                    <div className="mt-3 flex items-center justify-end">
                                        <Link
                                            href={`/admin/orders/${o._id}`}
                                            onClick={onClose}
                                            className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-bold text-[#0b2a5b] transition hover:bg-blue-100"
                                        >
                                            <span>Open Order</span>
                                            <ExternalLink size={12} />
                                        </Link>
                                    </div>
                                </div>
                            );
                        })}
                </div>

                <div className="flex items-center justify-between border-t border-slate-100 bg-white px-5 py-3">
                    <Link
                        href={`/admin/orders?deliveryBoy=${partner._id}`}
                        onClick={onClose}
                        className="text-xs font-bold text-[#0b2a5b] hover:underline"
                    >
                        View all orders for {partner.name} →
                    </Link>
                    <button
                        type="button"
                        onClick={onClose}
                        className="rounded-xl border border-slate-200 px-4 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                    >
                        Close
                    </button>
                </div>
            </div>
        </div>
    );
}

/* ---------------- Record a Payout Modal ---------------- */

function PayoutModal({ boy, onClose, onDone }) {
    const [amount, setAmount] = useState(boy.pendingPayout || '');
    const [note, setNote] = useState('');
    const [busy, setBusy] = useState(false);
    const [touched, setTouched] = useState(false);

    const amt = Number(amount);
    const error = !amount
        ? 'Enter the amount paid'
        : amt <= 0
            ? 'Amount must be greater than 0'
            : amt > (boy.pendingPayout || 0)
                ? `Cannot exceed the pending amount of ${inr(boy.pendingPayout)}`
                : '';

    useEffect(() => {
        const onKey = (e) => {
            if (e.key === 'Escape' && !busy) onClose();
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [onClose, busy]);

    const submit = async (e) => {
        e.preventDefault();
        setTouched(true);
        if (error) return;
        setBusy(true);
        try {
            await api(`/admin/delivery-boys/${boy._id}/payout`, {
                method: 'POST',
                body: { amount: amt, note: note.trim() },
            });
            toast.success(`Payout of ${inr(amt)} recorded for ${boy.name}`);
            onDone();
            onClose();
        } catch (err) {
            toast.error(err.message);
        } finally {
            setBusy(false);
        }
    };

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-[2px]"
            onMouseDown={(e) => {
                if (e.target === e.currentTarget && !busy) onClose();
            }}
        >
            <form
                onSubmit={submit}
                noValidate
                className="w-full max-w-sm space-y-4 rounded-2xl border border-slate-200/90 bg-white p-6 shadow-2xl"
            >
                <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3.5">
                    <div>
                        <h2 className="text-lg font-bold tracking-tight text-[#0b2a5b]">Record payout</h2>
                        <p className="mt-0.5 text-xs text-slate-500">For {boy.name}</p>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        disabled={busy}
                        aria-label="Close"
                        className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:opacity-50"
                    >
                        <X size={18} />
                    </button>
                </div>

                <div className="space-y-2 rounded-xl bg-amber-50 px-3.5 py-2.5 text-sm">
                    <p>
                        <span className="text-slate-600">Pending amount: </span>
                        <b className="text-amber-700">{inr(boy.pendingPayout)}</b>
                    </p>
                    {(boy.monthlySalary > 0 || boy.deliveryEarnings > 0) && (
                        <p className="text-xs leading-relaxed text-slate-500">
                            {boy.monthlySalary > 0 &&
                                `${inr(boy.salaryEarnedThisMonth || 0)} of this month's ${inr(boy.monthlySalary)} salary (prorated)`}
                            {boy.monthlySalary > 0 && boy.deliveryEarnings > 0 && ' + '}
                            {boy.deliveryEarnings > 0 && `${inr(boy.deliveryEarnings)} from deliveries`}
                        </p>
                    )}
                </div>

                <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">Amount paid (₹)</label>
                    <input
                        type="number"
                        min="1"
                        value={amount}
                        onChange={(e) => setAmount(e.target.value)}
                        onBlur={() => setTouched(true)}
                        placeholder="Enter amount"
                        className={`input w-full rounded-xl text-sm ${touched && error
                            ? 'border-rose-400 focus:ring-rose-500/15'
                            : 'border-slate-200 focus:border-blue-600 focus:ring-blue-600/15'
                            }`}
                    />
                    {touched && error && <p className="mt-1 text-xs font-medium text-rose-600">{error}</p>}
                </div>

                <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                        Note <span className="font-normal text-slate-400">(e.g. UPI, cash)</span>
                    </label>
                    <input
                        value={note}
                        onChange={(e) => setNote(e.target.value)}
                        placeholder="Optional note"
                        className="input w-full rounded-xl border-slate-200 text-sm focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15"
                    />
                </div>

                <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 pt-4">
                    <button
                        type="button"
                        onClick={onClose}
                        disabled={busy}
                        className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
                    >
                        Cancel
                    </button>
                    <button
                        type="submit"
                        disabled={busy}
                        className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 active:scale-[0.99] disabled:opacity-60"
                    >
                        {busy && <Loader2 size={15} className="animate-spin" />}
                        {busy ? 'Saving...' : 'Confirm payout'}
                    </button>
                </div>
            </form>
        </div>
    );
}

/* ---------------- Floating Action Menu (Never clipped by table/card) ---------------- */

function ActionMenu({ partner, onEdit, onRemove, onPayout, onSendCredentials, disabled }) {
    const [coords, setCoords] = useState(null);
    const btnRef = useRef(null);
    const menuRef = useRef(null);

    const open = Boolean(coords);

    const toggleMenu = () => {
        if (open) {
            setCoords(null);
            return;
        }
        const rect = btnRef.current?.getBoundingClientRect();
        if (!rect) return;
        const menuWidth = 200;
        const menuHeight = 168;
        const left = Math.max(12, Math.min(window.innerWidth - menuWidth - 12, rect.right - menuWidth));
        const spaceBelow = window.innerHeight - rect.bottom;
        const top = spaceBelow >= menuHeight + 8 ? rect.bottom + 6 : Math.max(12, rect.top - menuHeight - 6);
        setCoords({ top, left, width: menuWidth });
    };

    useEffect(() => {
        if (!open) return;

        const handleOutside = (e) => {
            if (menuRef.current?.contains(e.target) || btnRef.current?.contains(e.target)) return;
            setCoords(null);
        };

        const handleEsc = (e) => {
            if (e.key === 'Escape') setCoords(null);
        };

        const handleCloseOnScroll = () => setCoords(null);

        document.addEventListener('mousedown', handleOutside);
        window.addEventListener('keydown', handleEsc);
        window.addEventListener('scroll', handleCloseOnScroll, true);
        window.addEventListener('resize', handleCloseOnScroll);
        return () => {
            document.removeEventListener('mousedown', handleOutside);
            window.removeEventListener('keydown', handleEsc);
            window.removeEventListener('scroll', handleCloseOnScroll, true);
            window.removeEventListener('resize', handleCloseOnScroll);
        };
    }, [open]);

    const item = (onClick, icon, label, extraCls = '') => (
        <button
            type="button"
            role="menuitem"
            onClick={() => {
                setCoords(null);
                onClick();
            }}
            className={`flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-xs font-semibold transition-colors ${extraCls}`}
        >
            {icon}
            <span>{label}</span>
        </button>
    );

    return (
        <div className="relative inline-flex justify-end">
            <button
                ref={btnRef}
                type="button"
                disabled={disabled}
                onClick={toggleMenu}
                aria-label={`Actions for ${partner.name}`}
                aria-expanded={open}
                className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border transition focus:outline-none focus:ring-2 focus:ring-blue-600/20 disabled:opacity-50 ${open
                    ? 'border-blue-200 bg-blue-50 text-[#0b2a5b] shadow-2xs'
                    : 'border-transparent text-slate-500 hover:border-slate-200 hover:bg-slate-100 hover:text-[#0b2a5b]'
                    }`}
            >
                <MoreVertical size={16} />
            </button>

            {open && coords && (
                <div
                    ref={menuRef}
                    role="menu"
                    style={{
                        position: 'fixed',
                        top: `${coords.top}px`,
                        left: `${coords.left}px`,
                        width: `${coords.width}px`,
                    }}
                    className="z-50 overflow-hidden rounded-xl border border-slate-200/90 bg-white py-1 shadow-xl ring-1 ring-black/5"
                >
                    {item(
                        () => onEdit(partner),
                        <Pencil size={14} className="text-blue-600" />,
                        'Edit Partner',
                        'text-slate-700 hover:bg-blue-50/80 hover:text-[#0b2a5b]'
                    )}
                    {item(
                        () => onSendCredentials(partner),
                        <Send size={14} className="text-emerald-600" />,
                        'Send Login Details',
                        'text-slate-700 hover:bg-emerald-50/80'
                    )}
                    {item(
                        () => onPayout(partner),
                        <Wallet size={14} className="text-amber-600" />,
                        'Record Payout',
                        `text-slate-700 hover:bg-amber-50/80 ${Number(partner.pendingPayout) > 0 ? '' : 'pointer-events-none opacity-40'
                        }`
                    )}
                    <div className="my-1 border-t border-slate-100" />
                    {item(
                        () => onRemove(partner),
                        <Trash2 size={14} className="text-red-500" />,
                        'Delete Partner',
                        'text-red-600 hover:bg-red-50/80'
                    )}
                </div>
            )}
        </div>
    );
}

/* ---------------- Active Orders Pill Button ---------------- */

function ActiveOrdersPill({ partner, onOpen }) {
    const activeCount = Number(partner.activeOrders) || 0;
    const hasOrders = activeCount > 0;

    return (
        <button
            type="button"
            onClick={() => onOpen(partner)}
            title="Click to view assigned customer orders"
            className={`group/pill inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition-all active:scale-95 ${hasOrders
                ? 'bg-blue-50 text-blue-700 ring-1 ring-blue-200/80 hover:bg-blue-600 hover:text-white hover:ring-blue-600'
                : 'bg-slate-100 text-slate-600 ring-1 ring-slate-200/70 hover:bg-slate-200/80 hover:text-slate-900'
                }`}
        >
            <span
                className={`h-1.5 w-1.5 rounded-full ${hasOrders ? 'bg-blue-600 group-hover/pill:bg-white' : 'bg-slate-400 group-hover/pill:bg-slate-700'
                    }`}
            />
            <span className="tabular-nums">
                {activeCount} active {activeCount === 1 ? 'order' : 'orders'}
            </span>
        </button>
    );
}

/* ---------------- Earnings breakdown (table + card) ---------------- */

function EarningsBreakdown({ b, onPay, compact = false }) {
    const pending = Number(b.pendingPayout) || 0;
    return (
        <div className={compact ? 'text-right text-xs' : 'text-xs'}>
            {b.monthlySalary > 0 && (
                <p className="text-slate-500 tabular-nums">
                    Salary: <b className="text-slate-700">{inr(b.monthlySalary)}</b>
                    <span className="text-slate-400">/mo</span>
                </p>
            )}
            <p className="text-slate-500 tabular-nums">
                Total: <b className="text-slate-800">{inr(b.totalEarned)}</b>
            </p>
            <div className={`mt-0.5 flex items-center gap-1.5 tabular-nums ${compact ? 'justify-end' : ''}`}>
                <span className="text-slate-500">Pending:</span>
                <b className={pending > 0 ? 'text-amber-700' : 'text-emerald-600'}>{inr(pending)}</b>
                {pending > 0 && (
                    <button
                        type="button"
                        onClick={() => onPay(b)}
                        className="rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700 transition hover:border-emerald-300 hover:bg-emerald-100"
                    >
                        {compact ? 'Pay' : 'Pay now'}
                    </button>
                )}
            </div>
        </div>
    );
}

/* ---------------- Main Page ---------------- */

export default function AdminDeliveryBoys() {
    const [boys, setBoys] = useState(null);
    const [form, setForm] = useState(null);
    const [payoutFor, setPayoutFor] = useState(null);
    const [ordersFor, setOrdersFor] = useState(null);
    const [search, setSearch] = useState('');
    const [deletingId, setDeletingId] = useState(null);

    const load = useCallback(
        () => api('/admin/delivery-boys').then(setBoys).catch((e) => toast.error(e.message)),
        []
    );

    useEffect(() => {
        load();
    }, [load]);

    const remove = async (b) => {
        if (!window.confirm(`Remove ${b.name} as a delivery partner?`)) return;
        setDeletingId(b._id);
        try {
            await api(`/admin/delivery-boys/${b._id}`, { method: 'DELETE' });
            toast.success('Delivery partner removed');
            await load();
        } catch (e) {
            toast.error(e.message);
        } finally {
            setDeletingId(null);
        }
    };

    const sendCredentials = async (b) => {
        try {
            const r = await api(`/admin/delivery-boys/${b._id}/send-credentials`, { method: 'POST' });
            if (r.emailed) toast.success(r.message);
            else
                toast((t) => `${r.message} — Password: ${r.tempPassword}`, {
                    duration: 10000,
                    icon: '🔑',
                });
        } catch (e) {
            toast.error(e.message);
        }
    };

    const filteredBoys = useMemo(() => {
        if (!Array.isArray(boys)) return [];
        const q = search.trim().toLowerCase();
        if (!q) return boys;
        return boys.filter((b) =>
            [b.name, b.email, b.phone, b.vehicleNumber].filter(Boolean).some((val) => String(val).toLowerCase().includes(q))
        );
    }, [boys, search]);

    const totals = useMemo(() => {
        if (!Array.isArray(boys)) return { activeOrders: 0, pendingPayout: 0, totalEarned: 0, monthlySalary: 0 };
        return boys.reduce(
            (acc, b) => ({
                activeOrders: acc.activeOrders + (Number(b.activeOrders) || 0),
                pendingPayout: acc.pendingPayout + (Number(b.pendingPayout) || 0),
                totalEarned: acc.totalEarned + (Number(b.totalEarned) || 0),
                monthlySalary: acc.monthlySalary + (Number(b.monthlySalary) || 0),
            }),
            { activeOrders: 0, pendingPayout: 0, totalEarned: 0, monthlySalary: 0 }
        );
    }, [boys]);

    return (
        <div className="min-w-0 space-y-5">
            {/* Page Header */}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h1 className="text-2xl font-extrabold tracking-tight text-[#0b2a5b]">Delivery Partners</h1>
                    <p className="mt-0.5 text-sm text-slate-500">
                        Manage delivery staff, salaries, active customer orders, and payouts.
                    </p>
                </div>

                <button
                    type="button"
                    onClick={() => setForm('new')}
                    className="btn inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold shadow-sm transition active:scale-[0.99]"
                >
                    <Plus size={16} />
                    <span>Add Partner</span>
                </button>
            </div>

            {/* Search & Summary Bar */}
            <div className="flex flex-col gap-3 rounded-2xl border border-slate-200/85 bg-white p-3.5 shadow-2xs lg:flex-row lg:items-center lg:justify-between">
                <div className="relative w-full lg:max-w-sm">
                    <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                        type="text"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Search name, phone, email, vehicle..."
                        className="w-full rounded-xl border border-slate-200 bg-slate-50/60 py-2 pl-9 pr-8 text-sm text-slate-700 placeholder:text-slate-400 transition focus:border-blue-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600/15"
                    />
                    {search && (
                        <button
                            type="button"
                            onClick={() => setSearch('')}
                            aria-label="Clear search"
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-0.5 text-slate-400 hover:text-slate-600"
                        >
                            <X size={14} />
                        </button>
                    )}
                </div>

                {boys && (
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 font-semibold text-slate-700 tabular-nums">
                            <Bike size={13} className="text-[#0b2a5b]" />
                            {boys.length} {boys.length === 1 ? 'Partner' : 'Partners'}
                        </span>
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-100 bg-blue-50/80 px-3 py-1 font-semibold text-[#0b2a5b] tabular-nums">
                            <PackageCheck size={13} className="text-blue-600" />
                            {totals.activeOrders} Active {totals.activeOrders === 1 ? 'Order' : 'Orders'}
                        </span>
                        {totals.monthlySalary > 0 && (
                            <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-100 bg-indigo-50/80 px-3 py-1 font-semibold text-indigo-700 tabular-nums">
                                <IndianRupee size={13} className="text-indigo-600" />
                                {inr(totals.monthlySalary)}/mo Payroll
                            </span>
                        )}
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50/80 px-3 py-1 font-semibold text-amber-700 tabular-nums">
                            <Wallet size={13} className="text-amber-600" />
                            {inr(totals.pendingPayout)} Pending
                        </span>
                    </div>
                )}
            </div>

            {/* Loading State */}
            {!boys && (
                <div className="flex items-center justify-center rounded-2xl border border-slate-200/80 bg-white py-16 shadow-2xs">
                    <div className="flex items-center gap-2.5 text-sm font-medium text-slate-500">
                        <Loader2 size={18} className="animate-spin text-blue-600" />
                        <span>Loading delivery partners...</span>
                    </div>
                </div>
            )}

            {/* Empty State */}
            {boys && filteredBoys.length === 0 && (
                <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-white px-6 py-14 text-center shadow-2xs">
                    <div className="mb-3 grid h-12 w-12 place-items-center rounded-2xl bg-blue-50 text-[#0b2a5b]">
                        <Bike size={22} />
                    </div>
                    <h3 className="text-sm font-bold text-[#0b2a5b]">
                        {search ? 'No matching delivery partners' : 'No delivery partners yet'}
                    </h3>
                    <p className="mt-1 max-w-sm text-xs text-slate-500">
                        {search
                            ? `We couldn't find any delivery partner matching "${search}".`
                            : 'Add your first delivery partner to start assigning customer orders.'}
                    </p>
                    {search ? (
                        <button
                            type="button"
                            onClick={() => setSearch('')}
                            className="mt-4 rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                        >
                            Reset Filter
                        </button>
                    ) : (
                        <button
                            type="button"
                            onClick={() => setForm('new')}
                            className="btn mt-4 inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold"
                        >
                            <Plus size={14} />
                            <span>Add Delivery Partner</span>
                        </button>
                    )}
                </div>
            )}

            {/* Mobile & Tablet Cards (< lg) */}
            {boys && filteredBoys.length > 0 && (
                <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 lg:hidden">
                    {filteredBoys.map((b) => {
                        const isDeleting = deletingId === b._id;

                        return (
                            <article
                                key={b._id}
                                className={`rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs transition hover:border-slate-300 ${isDeleting ? 'opacity-50' : ''
                                    }`}
                            >
                                <div className="flex items-start justify-between gap-3">
                                    <div className="flex min-w-0 items-center gap-3">
                                        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-blue-50 text-[#0b2a5b] ring-1 ring-blue-100">
                                            <Bike size={18} />
                                        </span>
                                        <div className="min-w-0">
                                            <p className="truncate text-sm font-bold text-[#0b2a5b]">{b.name}</p>
                                            {b.email && <p className="truncate text-xs text-slate-500">{b.email}</p>}
                                        </div>
                                    </div>

                                    <ActionMenu
                                        partner={b}
                                        disabled={isDeleting}
                                        onEdit={(partner) => setForm(partner)}
                                        onRemove={remove}
                                        onPayout={(partner) => setPayoutFor(partner)}
                                        onSendCredentials={sendCredentials}
                                    />
                                </div>

                                <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs">
                                    <a
                                        href={`tel:${b.phone}`}
                                        className="inline-flex items-center gap-1.5 font-semibold text-slate-700 hover:text-[#0b2a5b]"
                                    >
                                        <Phone size={13} className="text-slate-400" />
                                        <span>{b.phone}</span>
                                    </a>

                                    {b.vehicleNumber ? (
                                        <span className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono text-[11px] font-semibold uppercase text-slate-700">
                                            {b.vehicleNumber}
                                        </span>
                                    ) : (
                                        <span className="italic text-slate-400">No vehicle</span>
                                    )}
                                </div>

                                <div className="mt-3 flex items-center justify-between gap-2 border-t border-slate-100 pt-3">
                                    <ActiveOrdersPill partner={b} onOpen={(partner) => setOrdersFor(partner)} />
                                    <EarningsBreakdown b={b} onPay={setPayoutFor} compact />
                                </div>
                            </article>
                        );
                    })}
                </div>
            )}

            {/* Desktop Table (lg+) */}
            {boys && filteredBoys.length > 0 && (
                <div className="hidden overflow-hidden rounded-2xl border border-slate-200/85 bg-white shadow-2xs lg:block">
                    <table className="w-full border-collapse text-left">
                        <thead>
                            <tr className="border-b border-slate-200/80 bg-slate-50/90 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                                <th className="px-5 py-3.5">Partner</th>
                                <th className="px-5 py-3.5">Contact</th>
                                <th className="px-5 py-3.5">Vehicle</th>
                                <th className="px-5 py-3.5">Active Orders</th>
                                <th className="px-5 py-3.5">Earnings</th>
                                <th className="px-5 py-3.5 text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 text-sm">
                            {filteredBoys.map((b) => {
                                const isDeleting = deletingId === b._id;

                                return (
                                    <tr
                                        key={b._id}
                                        className={`group transition-colors hover:bg-blue-50/35 ${isDeleting ? 'opacity-50' : ''}`}
                                    >
                                        <td className="px-5 py-3.5">
                                            <div className="flex items-center gap-3">
                                                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-blue-50 text-[#0b2a5b] ring-1 ring-blue-100 transition group-hover:bg-[#0b2a5b] group-hover:text-white">
                                                    <Bike size={17} />
                                                </span>
                                                <div className="min-w-0">
                                                    <p className="truncate font-bold text-[#0b2a5b] transition group-hover:text-blue-700">
                                                        {b.name}
                                                    </p>
                                                    {b.email && (
                                                        <p className="mt-0.5 flex items-center gap-1 truncate text-xs text-slate-500">
                                                            <Mail size={12} className="shrink-0 text-slate-400" />
                                                            <span className="truncate">{b.email}</span>
                                                        </p>
                                                    )}
                                                </div>
                                            </div>
                                        </td>

                                        <td className="whitespace-nowrap px-5 py-3.5">
                                            <a
                                                href={`tel:${b.phone}`}
                                                className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 hover:text-[#0b2a5b]"
                                            >
                                                <Phone size={13} className="text-slate-400" />
                                                <span>{b.phone}</span>
                                            </a>
                                        </td>

                                        <td className="whitespace-nowrap px-5 py-3.5">
                                            {b.vehicleNumber ? (
                                                <span className="inline-flex items-center rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 font-mono text-xs font-semibold uppercase tracking-wide text-slate-700">
                                                    {b.vehicleNumber}
                                                </span>
                                            ) : (
                                                <span className="text-xs italic text-slate-400">Not assigned</span>
                                            )}
                                        </td>

                                        <td className="whitespace-nowrap px-5 py-3.5">
                                            <ActiveOrdersPill partner={b} onOpen={(partner) => setOrdersFor(partner)} />
                                        </td>

                                        <td className="whitespace-nowrap px-5 py-3.5">
                                            <EarningsBreakdown b={b} onPay={setPayoutFor} />
                                        </td>

                                        <td className="whitespace-nowrap px-5 py-3.5 text-right">
                                            <ActionMenu
                                                partner={b}
                                                disabled={isDeleting}
                                                onEdit={(partner) => setForm(partner)}
                                                onRemove={remove}
                                                onPayout={(partner) => setPayoutFor(partner)}
                                                onSendCredentials={sendCredentials}
                                            />
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            )}

            {form && <PartnerFormModal initial={form === 'new' ? null : form} onClose={() => setForm(null)} onSaved={load} />}

            {ordersFor && <PartnerOrdersModal partner={ordersFor} onClose={() => setOrdersFor(null)} />}

            {payoutFor && <PayoutModal boy={payoutFor} onClose={() => setPayoutFor(null)} onDone={load} />}
        </div>
    );
}