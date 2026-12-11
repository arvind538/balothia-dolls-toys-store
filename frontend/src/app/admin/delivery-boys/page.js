'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
    AlertCircle,
    Bike,
    Car,
    ExternalLink,
    Loader2,
    MapPin,
    MoreVertical,
    PackageCheck,
    Pencil,
    Phone,
    Plus,
    RefreshCw,
    Search,
    Send,
    Trash2,
    Wallet,
    X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { api, inr } from '@/lib/api';

const n = (v) => Number(v) || 0;

const ACTIVE_STATUS = ['assigned', 'accepted', 'picked_up', 'out_for_delivery'];
const isActiveOrder = (o) => ACTIVE_STATUS.includes(o?.deliveryStatus);

const VEHICLES = [
    { value: 'motorcycle', label: 'Motorcycle', Icon: Bike },
    { value: 'cycle', label: 'Cycle', Icon: Bike },
    { value: 'car', label: 'Car', Icon: Car },
];
const vehicleMeta = (v) => VEHICLES.find((x) => x.value === v) || VEHICLES[0];

const STAGE_LABEL = {
    assigned: 'Waiting for acceptance',
    accepted: 'Heading to shop',
    picked_up: 'Picked up',
    out_for_delivery: 'Out for delivery',
};

const EMPTY_FORM = {
    name: '',
    email: '',
    phone: '',
    vehicleType: 'motorcycle',
    vehicleNumber: '',
    monthlySalary: '',
    password: '',
};

const inputCls =
    'h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-800 outline-none transition-colors placeholder:text-slate-400 focus:border-[#0b2a5b] focus:ring-2 focus:ring-[#0b2a5b]/15 disabled:bg-slate-50 disabled:text-slate-500';

const btnPrimary =
    'inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-[#0b2a5b] px-4 text-sm font-medium text-white shadow-sm transition-colors hover:bg-[#0a2450] disabled:cursor-not-allowed disabled:opacity-60';

const btnGhost =
    'inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 shadow-sm transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60';

/* ---------------- Modal shell (shared by all popups) ---------------- */

// Opens with a fade and slide, closes with the same animation, and locks page scroll.
function useModal(onClose, locked) {
    const [visible, setVisible] = useState(false);
    const closing = useRef(false);

    useEffect(() => {
        const raf = requestAnimationFrame(() => setVisible(true));
        return () => cancelAnimationFrame(raf);
    }, []);

    const close = useCallback(() => {
        if (closing.current || locked) return;
        closing.current = true;
        setVisible(false);
        setTimeout(onClose, 150);
    }, [onClose, locked]);

    useEffect(() => {
        const onKey = (e) => {
            if (e.key === 'Escape') close();
        };
        const prevOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        window.addEventListener('keydown', onKey);
        return () => {
            document.body.style.overflow = prevOverflow;
            window.removeEventListener('keydown', onKey);
        };
    }, [close]);

    return { visible, close };
}

function ModalShell({ title, subtitle, onClose, busy = false, size = 'md', onSubmit, footer, children }) {
    const { visible, close } = useModal(onClose, busy);

    return (
        <div
            className={`fixed inset-0 z-50 flex items-end justify-center bg-slate-900/40 transition-opacity duration-150 sm:items-center sm:p-4 ${visible ? 'opacity-100' : 'opacity-0'
                }`}
            onMouseDown={(e) => {
                if (e.target === e.currentTarget) close();
            }}
        >
            <form
                onSubmit={onSubmit || ((e) => e.preventDefault())}
                noValidate
                className={`flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-2xl bg-white shadow-xl ring-1 ring-black/5 transition-all duration-150 ease-out sm:rounded-2xl ${size === 'lg' ? 'sm:max-w-2xl' : 'sm:max-w-md'
                    } ${visible ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0'}`}
            >
                <div className="flex shrink-0 items-start justify-between gap-3 border-b border-slate-100 px-5 py-4">
                    <div className="min-w-0">
                        <h2 className="text-base font-semibold text-slate-900">{title}</h2>
                        {subtitle && <p className="mt-0.5 truncate text-xs text-slate-500">{subtitle}</p>}
                    </div>
                    <button
                        type="button"
                        onClick={close}
                        disabled={busy}
                        aria-label="Close"
                        className="grid h-8 w-8 shrink-0 place-items-center rounded-md text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 disabled:opacity-50"
                    >
                        <X size={17} />
                    </button>
                </div>

                <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5">{children}</div>

                {footer && (
                    <div className="flex shrink-0 items-center justify-end gap-2.5 border-t border-slate-100 bg-slate-50/60 px-5 py-3.5">
                        {footer}
                    </div>
                )}
            </form>
        </div>
    );
}

function Field({ label, hint, error, children }) {
    return (
        <div>
            <div className="mb-1.5 text-xs font-medium text-slate-700">{label}</div>
            {children}
            {error ? (
                <p className="mt-1 text-xs text-rose-600">{error}</p>
            ) : hint ? (
                <p className="mt-1 text-[11px] text-slate-400">{hint}</p>
            ) : null}
        </div>
    );
}

function Line({ label, value, hint, tone = 'text-slate-900', strong = false }) {
    return (
        <div className="flex items-center justify-between gap-3">
            <span className={strong ? 'font-medium text-slate-700' : 'text-slate-500'}>
                {label}
                {hint && <span className="text-slate-400"> {hint}</span>}
            </span>
            <span className={`tabular-nums ${strong ? 'font-semibold' : 'font-medium'} ${tone}`}>{value}</span>
        </div>
    );
}

/* ---------------- Add / edit partner ---------------- */

function PartnerFormModal({ initial, onClose, onSaved }) {
    const isEdit = Boolean(initial?._id);

    const [f, setF] = useState(() =>
        isEdit
            ? {
                name: initial.name || '',
                email: initial.email || '',
                phone: initial.phone || '',
                vehicleType: initial.vehicleType || 'motorcycle',
                vehicleNumber: initial.vehicleNumber || '',
                monthlySalary: initial.monthlySalary ? String(initial.monthlySalary) : '',
                password: '',
            }
            : EMPTY_FORM
    );
    const [saving, setSaving] = useState(false);

    const set = (key, value) => setF((s) => ({ ...s, [key]: value }));

    const validate = () => {
        if (f.name.trim().length < 2) return 'Enter the partner name';
        if (!isEdit && !/^\S+@\S+\.\S+$/.test(f.email.trim())) return 'Enter a valid email address';
        if (!/^\d{10}$/.test(f.phone.replace(/[\s-]/g, ''))) return 'Mobile number must be 10 digits';
        if (!isEdit && f.password.length < 6) return 'Password must be at least 6 characters';
        if (f.password && f.password.length < 6) return 'New password must be at least 6 characters';
        if (f.monthlySalary !== '' && n(f.monthlySalary) < 0) return 'Salary cannot be negative';
        return '';
    };

    const submit = async (e) => {
        e.preventDefault();
        const problem = validate();
        if (problem) return toast.error(problem);

        setSaving(true);
        const base = {
            name: f.name.trim(),
            phone: f.phone.replace(/[\s-]/g, ''),
            vehicleType: f.vehicleType,
            vehicleNumber: f.vehicleNumber.trim().toUpperCase(),
            monthlySalary: Math.max(0, Math.round(n(f.monthlySalary))),
        };

        try {
            if (isEdit) {
                const body = f.password ? { ...base, password: f.password } : base;
                await api(`/admin/delivery-boys/${initial._id}`, { method: 'PUT', body });
                toast.success('Partner updated');
            } else {
                await api('/admin/delivery-boys', {
                    method: 'POST',
                    body: { ...base, email: f.email.trim().toLowerCase(), password: f.password },
                });
                toast.success('Partner added');
            }
            onSaved?.();
            onClose();
        } catch (err) {
            toast.error(err.message);
        } finally {
            setSaving(false);
        }
    };

    return (
        <ModalShell
            title={isEdit ? 'Edit delivery partner' : 'Add delivery partner'}
            subtitle={isEdit ? initial.email : 'Create a login and set the pay details'}
            onClose={onClose}
            busy={saving}
            onSubmit={submit}
            size="lg"
            footer={
                <>
                    <button type="button" onClick={onClose} disabled={saving} className={btnGhost}>
                        Cancel
                    </button>
                    <button type="submit" disabled={saving} className={btnPrimary}>
                        {saving && <Loader2 size={14} className="animate-spin" />}
                        {saving ? 'Saving…' : isEdit ? 'Save changes' : 'Add partner'}
                    </button>
                </>
            }
        >
            <div className="grid gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                    <Field label="Full name">
                        <input
                            className={inputCls}
                            value={f.name}
                            onChange={(e) => set('name', e.target.value)}
                            placeholder="e.g. Arvind Kumar"
                        />
                    </Field>
                </div>

                <Field label="Email" hint={isEdit ? 'Email cannot be changed' : 'Used to sign in'}>
                    <input
                        type="email"
                        className={inputCls}
                        value={f.email}
                        disabled={isEdit}
                        onChange={(e) => set('email', e.target.value)}
                        placeholder="name@example.com"
                    />
                </Field>

                <Field label="Mobile number">
                    <input
                        inputMode="tel"
                        className={inputCls}
                        value={f.phone}
                        onChange={(e) => set('phone', e.target.value)}
                        placeholder="10-digit number"
                    />
                </Field>

                <Field label="Vehicle type">
                    <select className={inputCls} value={f.vehicleType} onChange={(e) => set('vehicleType', e.target.value)}>
                        {VEHICLES.map((v) => (
                            <option key={v.value} value={v.value}>
                                {v.label}
                            </option>
                        ))}
                    </select>
                </Field>

                <Field label="Vehicle number" hint="Optional">
                    <input
                        className={`${inputCls} uppercase`}
                        value={f.vehicleNumber}
                        onChange={(e) => set('vehicleNumber', e.target.value)}
                        placeholder="e.g. RJ14 AB 1234"
                    />
                </Field>

                <Field label="Monthly salary (₹)" hint="Fixed pay, prorated by days worked. Use 0 for none.">
                    <input
                        type="number"
                        min="0"
                        inputMode="numeric"
                        className={inputCls}
                        value={f.monthlySalary}
                        onChange={(e) => set('monthlySalary', e.target.value)}
                        placeholder="0"
                    />
                </Field>

                <div className="sm:col-span-2">
                    <Field
                        label={isEdit ? 'New password' : 'Password'}
                        hint={isEdit ? 'Leave empty to keep the current password' : 'At least 6 characters'}
                    >
                        <input
                            type="password"
                            autoComplete="new-password"
                            className={inputCls}
                            value={f.password}
                            onChange={(e) => set('password', e.target.value)}
                            placeholder={isEdit ? '••••••' : 'Create a password'}
                        />
                    </Field>
                </div>
            </div>
        </ModalShell>
    );
}

/* ---------------- Record payout ---------------- */

function PayoutModal({ boy, onClose, onDone }) {
    const pending = n(boy.pendingPayout);
    const [amount, setAmount] = useState(pending > 0 ? String(pending) : '');
    const [note, setNote] = useState('');
    const [busy, setBusy] = useState(false);

    const amt = Number(amount);
    const error =
        pending <= 0
            ? 'Nothing is pending for this partner'
            : !amount
                ? 'Enter the amount paid'
                : !Number.isFinite(amt) || amt <= 0
                    ? 'Amount must be greater than 0'
                    : amt > pending
                        ? `Cannot be more than the pending ${inr(pending)}`
                        : '';

    const submit = async (e) => {
        e.preventDefault();
        if (error) return toast.error(error);

        setBusy(true);
        try {
            await api(`/admin/delivery-boys/${boy._id}/payout`, {
                method: 'POST',
                body: { amount: Math.round(amt), note: note.trim() },
            });
            toast.success(`Payout of ${inr(Math.round(amt))} recorded for ${boy.name}`);
            onDone?.();
            onClose();
        } catch (err) {
            toast.error(err.message);
        } finally {
            setBusy(false);
        }
    };

    return (
        <ModalShell
            title="Record payout"
            subtitle={boy.name}
            onClose={onClose}
            busy={busy}
            onSubmit={submit}
            footer={
                <>
                    <button type="button" onClick={onClose} disabled={busy} className={btnGhost}>
                        Cancel
                    </button>
                    <button
                        type="submit"
                        disabled={busy || Boolean(error)}
                        className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 text-sm font-medium text-white shadow-sm transition-colors hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                        {busy && <Loader2 size={14} className="animate-spin" />}
                        {busy ? 'Saving…' : 'Confirm payout'}
                    </button>
                </>
            }
        >
            <div className="space-y-5">
                <div className="space-y-2 rounded-xl border border-slate-200 p-4 text-sm">
                    <Line
                        label="Salary this month"
                        hint={n(boy.monthlySalary) > 0 ? `(of ${inr(n(boy.monthlySalary))}, prorated)` : ''}
                        value={inr(n(boy.salaryEarnedThisMonth))}
                    />
                    <Line label="Delivery pay" value={inr(n(boy.deliveryEarnings))} />
                    <Line label="Bonus" value={inr(n(boy.bonusEarned))} tone="text-amber-700" />
                    <div className="border-t border-slate-100 pt-2">
                        <Line label="Total earned" value={inr(n(boy.totalEarned))} strong />
                    </div>
                    <Line label="Already paid" value={`− ${inr(n(boy.totalPaid))}`} />
                    <div className="border-t border-slate-100 pt-2">
                        <Line label="Pending" value={inr(pending)} strong tone="text-amber-700" />
                    </div>
                </div>

                <Field label="Amount paid (₹)" error={error}>
                    <div className="flex gap-2">
                        <input
                            type="number"
                            min="1"
                            inputMode="numeric"
                            className={`${inputCls} flex-1`}
                            value={amount}
                            onChange={(e) => setAmount(e.target.value)}
                            placeholder="Enter amount"
                        />
                        <button
                            type="button"
                            onClick={() => setAmount(String(pending))}
                            disabled={pending <= 0}
                            className="h-10 shrink-0 rounded-lg border border-slate-200 px-3 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-40"
                        >
                            Full pending
                        </button>
                    </div>
                </Field>

                <Field label="Note" hint="Optional, for example UPI reference or cash">
                    <input
                        className={inputCls}
                        value={note}
                        onChange={(e) => setNote(e.target.value)}
                        placeholder="e.g. UPI ref 4821"
                    />
                </Field>
            </div>
        </ModalShell>
    );
}

/* ---------------- Assigned orders popup ---------------- */

function PartnerOrdersModal({ partner, onClose }) {
    const [orders, setOrders] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    const fetchOrders = useCallback(async () => {
        setLoading(true);
        setError('');
        try {
            const res = await api(`/admin/delivery-boys/${partner._id}/orders`);
            setOrders(Array.isArray(res) ? res : res?.items || []);
        } catch (e) {
            setError(e.message || 'Could not load orders');
        } finally {
            setLoading(false);
        }
    }, [partner._id]);

    useEffect(() => {
        fetchOrders();
    }, [fetchOrders]);

    const active = useMemo(() => (orders || []).filter(isActiveOrder), [orders]);

    return (
        <ModalShell
            title={partner.name}
            subtitle="Customer orders currently with this partner"
            onClose={onClose}
            size="lg"
            footer={
                <>
                    <Link
                        href={`/admin/orders?deliveryBoy=${partner._id}`}
                        onClick={onClose}
                        className="mr-auto text-xs font-medium text-[#0b2a5b] hover:underline"
                    >
                        View all orders
                    </Link>
                    <button type="button" onClick={onClose} className={btnGhost}>
                        Close
                    </button>
                </>
            }
        >
            {loading && (
                <div className="flex items-center justify-center gap-2 py-12 text-sm text-slate-500">
                    <Loader2 size={16} className="animate-spin text-[#0b2a5b]" />
                    Loading orders…
                </div>
            )}

            {!loading && error && (
                <div className="flex flex-col items-center gap-3 rounded-xl border border-rose-200 bg-rose-50 p-5 text-center">
                    <AlertCircle size={20} className="text-rose-600" />
                    <p className="text-sm text-rose-700">{error}</p>
                    <button type="button" onClick={fetchOrders} className={btnGhost}>
                        Try again
                    </button>
                </div>
            )}

            {!loading && !error && active.length === 0 && (
                <div className="rounded-xl border border-dashed border-slate-300 px-4 py-12 text-center">
                    <PackageCheck className="mx-auto h-8 w-8 text-slate-300" />
                    <p className="mt-2 text-sm font-medium text-slate-800">No active orders</p>
                    <p className="mt-1 text-xs text-slate-500">Orders assigned to {partner.name} will appear here.</p>
                </div>
            )}

            {!loading && !error && active.length > 0 && (
                <div className="space-y-3">
                    {active.map((o) => {
                        const addr = o.shippingAddress || {};
                        const customer = o.user?.name || addr.name || 'Customer';
                        const phone = addr.phone || o.user?.phone || '';
                        const place = [addr.city, addr.state].filter(Boolean).join(', ');

                        return (
                            <div key={o._id} className="rounded-xl border border-slate-200 bg-white p-4">
                                <div className="flex items-start justify-between gap-3">
                                    <div className="min-w-0">
                                        <p className="truncate text-sm font-semibold text-slate-900">{customer}</p>
                                        <p className="mt-0.5 font-mono text-[11px] text-slate-400">
                                            #{String(o._id).slice(-6).toUpperCase()}
                                        </p>
                                    </div>
                                    <div className="shrink-0 text-right">
                                        <p className="text-sm font-semibold tabular-nums text-slate-900">{inr(o.totalPrice)}</p>
                                        <p className="text-[11px] text-slate-500">
                                            {o.paymentMethod === 'cod' ? 'Cash on delivery' : 'Paid online'}
                                        </p>
                                    </div>
                                </div>

                                <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-600">
                                    <span className="rounded-md bg-blue-50 px-2 py-0.5 font-medium text-blue-700">
                                        {STAGE_LABEL[o.deliveryStatus] || o.deliveryStatus}
                                    </span>
                                    {phone && (
                                        <a href={`tel:${phone}`} className="inline-flex items-center gap-1 hover:text-[#0b2a5b]">
                                            <Phone size={12} className="text-slate-400" />
                                            {phone}
                                        </a>
                                    )}
                                    {place && (
                                        <span className="inline-flex items-center gap-1">
                                            <MapPin size={12} className="text-slate-400" />
                                            {place}
                                        </span>
                                    )}
                                </div>

                                <div className="mt-3 flex justify-end border-t border-slate-100 pt-3">
                                    <Link
                                        href={`/admin/orders/${o._id}`}
                                        onClick={onClose}
                                        className="inline-flex items-center gap-1.5 text-xs font-medium text-[#0b2a5b] hover:underline"
                                    >
                                        Open order
                                        <ExternalLink size={12} />
                                    </Link>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}
        </ModalShell>
    );
}

/* ---------------- Row helpers ---------------- */

function ActionMenu({ partner, busy, onEdit, onSend, onPay, onRemove }) {
    const [pos, setPos] = useState(null);
    const btnRef = useRef(null);
    const menuRef = useRef(null);
    const open = pos !== null;
    const close = useCallback(() => setPos(null), []);

    const toggle = () => {
        if (open) return close();
        const r = btnRef.current?.getBoundingClientRect();
        if (!r) return;
        const width = 208;
        const height = 184;
        const left = Math.min(Math.max(12, r.right - width), window.innerWidth - width - 12);
        const below = window.innerHeight - r.bottom;
        const top = below > height + 12 ? r.bottom + 6 : Math.max(12, r.top - height - 6);
        setPos({ top, left });
    };

    useEffect(() => {
        if (!open) return undefined;
        const onDown = (e) => {
            if (!menuRef.current?.contains(e.target) && !btnRef.current?.contains(e.target)) close();
        };
        const onKey = (e) => {
            if (e.key === 'Escape') close();
        };
        document.addEventListener('mousedown', onDown);
        window.addEventListener('keydown', onKey);
        window.addEventListener('scroll', close, true);
        window.addEventListener('resize', close);
        return () => {
            document.removeEventListener('mousedown', onDown);
            window.removeEventListener('keydown', onKey);
            window.removeEventListener('scroll', close, true);
            window.removeEventListener('resize', close);
        };
    }, [open, close]);

    const pick = (fn) => {
        close();
        fn(partner);
    };

    const canPay = n(partner.pendingPayout) > 0;
    const itemCls =
        'flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-xs font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-40';

    return (
        <>
            <button
                ref={btnRef}
                type="button"
                onClick={toggle}
                disabled={busy}
                aria-label={`Actions for ${partner.name}`}
                aria-haspopup="menu"
                aria-expanded={open}
                className={`grid h-8 w-8 place-items-center rounded-md border transition-colors disabled:opacity-50 ${open
                    ? 'border-slate-200 bg-slate-100 text-slate-900'
                    : 'border-transparent text-slate-500 hover:bg-slate-100 hover:text-slate-800'
                    }`}
            >
                <MoreVertical size={16} />
            </button>

            {open && pos && (
                <div
                    ref={menuRef}
                    role="menu"
                    style={{ position: 'fixed', top: `${pos.top}px`, left: `${pos.left}px`, width: '208px' }}
                    className="z-50 overflow-hidden rounded-xl border border-slate-200 bg-white py-1 shadow-xl ring-1 ring-black/5"
                >
                    <button role="menuitem" type="button" onClick={() => pick(onEdit)} className={`${itemCls} text-slate-700 hover:bg-slate-50`}>
                        <Pencil size={14} className="text-slate-500" />
                        Edit partner
                    </button>
                    <button role="menuitem" type="button" onClick={() => pick(onSend)} className={`${itemCls} text-slate-700 hover:bg-slate-50`}>
                        <Send size={14} className="text-slate-500" />
                        Send login details
                    </button>
                    <button
                        role="menuitem"
                        type="button"
                        disabled={!canPay}
                        onClick={() => pick(onPay)}
                        className={`${itemCls} text-slate-700 hover:bg-slate-50`}
                    >
                        <Wallet size={14} className="text-slate-500" />
                        Record payout
                    </button>
                    <div className="my-1 border-t border-slate-100" />
                    <button role="menuitem" type="button" onClick={() => pick(onRemove)} className={`${itemCls} text-rose-600 hover:bg-rose-50`}>
                        <Trash2 size={14} />
                        Delete partner
                    </button>
                </div>
            )}
        </>
    );
}

function ActiveOrdersPill({ partner, onOpen }) {
    const count = n(partner.activeOrders);
    return (
        <button
            type="button"
            onClick={() => onOpen(partner)}
            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium transition-colors ${count > 0
                ? 'bg-blue-50 text-blue-700 ring-1 ring-blue-200/70 hover:bg-blue-100'
                : 'bg-slate-100 text-slate-600 ring-1 ring-slate-200/70 hover:bg-slate-200/70'
                }`}
        >
            <span className={`h-1.5 w-1.5 rounded-full ${count > 0 ? 'bg-blue-600' : 'bg-slate-400'}`} />
            <span className="tabular-nums">
                {count} active {count === 1 ? 'order' : 'orders'}
            </span>
        </button>
    );
}

function VehicleBadge({ b }) {
    if (!b.vehicleNumber) return <span className="text-xs text-slate-400">No vehicle</span>;
    const { label, Icon } = vehicleMeta(b.vehicleType);
    return (
        <span className="inline-flex max-w-full items-center gap-1.5 rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-xs text-slate-700">
            <Icon size={12} className="shrink-0 text-slate-500" />
            <span className="truncate font-mono font-semibold uppercase">{b.vehicleNumber}</span>
            <span className="shrink-0 text-slate-400">· {label}</span>
        </span>
    );
}

function PhoneLink({ phone }) {
    if (!phone) return <span className="text-xs text-slate-400">No phone</span>;
    return (
        <a
            href={`tel:${phone}`}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 transition-colors hover:text-[#0b2a5b]"
        >
            <Phone size={12} className="text-slate-400" />
            <span className="tabular-nums">{phone}</span>
        </a>
    );
}

// Earnings for one partner. Same numbers the rider app shows, because both use the same backend calculation.
function EarningsPanel({ b, onPay }) {
    const pending = n(b.pendingPayout);
    const monthly = n(b.monthlySalary);
    const todayBonus = n(b.todayBonus);

    return (
        <div className="space-y-1.5 text-xs">
            {monthly > 0 && (
                <Line label="Salary this month" value={inr(n(b.salaryEarnedThisMonth))} hint={`of ${inr(monthly)}`} />
            )}
            <Line
                label="Delivery pay"
                value={inr(n(b.deliveryEarnings))}
                hint={`· ${n(b.deliveries)} ${n(b.deliveries) === 1 ? 'order' : 'orders'}`}
            />
            <Line label="Bonus" value={inr(n(b.bonusEarned))} tone={n(b.bonusEarned) > 0 ? 'text-amber-700' : 'text-slate-500'} />

            <div className="space-y-1.5 border-t border-slate-100 pt-2">
                <Line label="Total earned" value={inr(n(b.totalEarned))} strong />
                <Line label="Paid" value={inr(n(b.totalPaid))} />
                <div className="flex items-center justify-between gap-3">
                    <span className="font-medium text-slate-700">Pending</span>
                    <span className="flex items-center gap-2">
                        <span className={`font-semibold tabular-nums ${pending > 0 ? 'text-amber-700' : 'text-emerald-600'}`}>
                            {inr(pending)}
                        </span>
                        {pending > 0 && (
                            <button
                                type="button"
                                onClick={() => onPay(b)}
                                className="rounded-md bg-emerald-600 px-2 py-0.5 text-[11px] font-semibold text-white transition-colors hover:bg-emerald-700"
                            >
                                Pay
                            </button>
                        )}
                    </span>
                </div>
            </div>

            {todayBonus > 0 && (
                <p className="inline-flex rounded-md bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-800 ring-1 ring-amber-200/70">
                    Today&apos;s bonus +{inr(todayBonus)} · {n(b.todayDeliveries)} deliveries
                </p>
            )}
        </div>
    );
}

function Avatar() {
    return (
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-slate-100 text-slate-600">
            <Bike size={18} />
        </span>
    );
}

/* ---------------- Main page ---------------- */

export default function AdminDeliveryBoys() {
    const [boys, setBoys] = useState(null);
    const [loadError, setLoadError] = useState('');
    const [lastUpdated, setLastUpdated] = useState(null);
    const [refreshing, setRefreshing] = useState(false);
    const [search, setSearch] = useState('');
    const [filter, setFilter] = useState('all');
    const [form, setForm] = useState(null); // null | 'new' | partner
    const [payoutFor, setPayoutFor] = useState(null);
    const [ordersFor, setOrdersFor] = useState(null);
    const [busyId, setBusyId] = useState(null);

    const load = useCallback(async ({ silent = false } = {}) => {
        if (!silent) setRefreshing(true);
        try {
            const list = await api('/admin/delivery-boys');
            setBoys(Array.isArray(list) ? list : list?.items || []);
            setLoadError('');
            setLastUpdated(new Date());
        } catch (e) {
            setLoadError(e.message || 'Could not load delivery partners');
            setBoys((prev) => prev ?? null);
            if (!silent) toast.error(e.message);
        } finally {
            if (!silent) setRefreshing(false);
        }
    }, []);

    useEffect(() => {
        load();
        const timer = setInterval(() => load({ silent: true }), 30000);
        const onActivity = () => load({ silent: true });
        window.addEventListener('bt:admin-activity', onActivity);
        return () => {
            clearInterval(timer);
            window.removeEventListener('bt:admin-activity', onActivity);
        };
    }, [load]);

    const totals = useMemo(
        () =>
            (boys || []).reduce(
                (a, b) => ({
                    partners: a.partners + 1,
                    active: a.active + n(b.activeOrders),
                    pending: a.pending + n(b.pendingPayout),
                    bonus: a.bonus + n(b.bonusEarned),
                    payroll: a.payroll + n(b.monthlySalary),
                    withPending: a.withPending + (n(b.pendingPayout) > 0 ? 1 : 0),
                }),
                { partners: 0, active: 0, pending: 0, bonus: 0, payroll: 0, withPending: 0 }
            ),
        [boys]
    );

    const filtered = useMemo(() => {
        const q = search.trim().toLowerCase();
        return (boys || []).filter((b) => {
            if (filter === 'pending' && n(b.pendingPayout) <= 0) return false;
            if (filter === 'active' && n(b.activeOrders) <= 0) return false;
            if (!q) return true;
            return [b.name, b.email, b.phone, b.vehicleNumber]
                .filter(Boolean)
                .some((v) => String(v).toLowerCase().includes(q));
        });
    }, [boys, search, filter]);

    const filters = [
        { key: 'all', label: 'All', count: totals.partners },
        { key: 'pending', label: 'Pending payout', count: totals.withPending },
        { key: 'active', label: 'Active orders', count: boys ? boys.filter((b) => n(b.activeOrders) > 0).length : 0 },
    ];

    const remove = async (b) => {
        if (!window.confirm(`Remove ${b.name} as a delivery partner? This cannot be undone.`)) return;
        setBusyId(b._id);
        try {
            await api(`/admin/delivery-boys/${b._id}`, { method: 'DELETE' });
            toast.success('Partner removed');
            load({ silent: true });
        } catch (e) {
            toast.error(e.message);
        } finally {
            setBusyId(null);
        }
    };

    const sendCredentials = async (b) => {
        setBusyId(b._id);
        try {
            const r = await api(`/admin/delivery-boys/${b._id}/send-credentials`, { method: 'POST' });
            if (r.emailed) toast.success(r.message);
            else toast(`${r.message} Temporary password: ${r.tempPassword}`, { duration: 12000 });
        } catch (e) {
            toast.error(e.message);
        } finally {
            setBusyId(null);
        }
    };

    const stats = [
        { label: 'Partners', value: totals.partners, sub: `Payroll ${inr(totals.payroll)}/mo` },
        { label: 'Active orders', value: totals.active, sub: 'Currently with riders' },
        { label: 'Bonus earned', value: inr(totals.bonus), sub: 'Across all delivery days' },
        { label: 'Pending payout', value: inr(totals.pending), sub: 'Yet to be paid', tone: 'text-amber-700' },
    ];

    const hasFilter = search.trim() !== '' || filter !== 'all';

    return (
        <div className="min-w-0 space-y-6">
            {/* Header */}
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                <div>
                    <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Delivery partners</h1>
                    <p className="mt-1 text-sm text-slate-500">
                        Manage riders, their pay, active orders and payouts.
                        {lastUpdated && (
                            <span className="text-slate-400">
                                {' '}
                                · Updated{' '}
                                {lastUpdated.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                            </span>
                        )}
                    </p>
                </div>
                <div className="flex items-center gap-2 self-start sm:self-auto">
                    <button type="button" onClick={() => load()} className={btnGhost} aria-label="Refresh partners">
                        <RefreshCw size={14} className={refreshing ? 'animate-spin text-[#0b2a5b]' : 'text-slate-500'} />
                        Refresh
                    </button>
                    <button type="button" onClick={() => setForm('new')} className={btnPrimary}>
                        <Plus size={15} />
                        Add partner
                    </button>
                </div>
            </div>

            {/* Summary */}
            <div className="grid grid-cols-2 overflow-hidden rounded-xl border border-slate-200 bg-white xl:grid-cols-4">
                {stats.map((s, i) => (
                    <div
                        key={s.label}
                        className={`min-w-0 border-slate-200 p-5 ${i % 2 === 0 ? 'border-r' : ''} ${i < 2 ? 'border-b' : ''} xl:border-b-0 xl:border-r xl:last:border-r-0`}
                    >
                        <p className="text-xs font-medium text-slate-500">{s.label}</p>
                        <p className={`mt-1.5 truncate text-xl font-semibold tabular-nums ${s.tone || 'text-slate-900'}`}>
                            {boys ? s.value : '—'}
                        </p>
                        <p className="mt-0.5 truncate text-xs text-slate-400">{s.sub}</p>
                    </div>
                ))}
            </div>

            {/* Toolbar */}
            <div className="space-y-4">
                <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                    <div className="flex gap-6 overflow-x-auto border-b border-slate-200 md:border-b-0">
                        {filters.map((f) => (
                            <button
                                key={f.key}
                                type="button"
                                onClick={() => setFilter(f.key)}
                                className={`flex shrink-0 items-center gap-2 whitespace-nowrap border-b-2 pb-3 text-sm font-medium transition-colors md:pb-0 ${filter === f.key
                                    ? 'border-[#0b2a5b] text-[#0b2a5b]'
                                    : 'border-transparent text-slate-500 hover:text-slate-800'
                                    }`}
                            >
                                {f.label}
                                <span
                                    className={`rounded-md px-1.5 py-0.5 text-xs tabular-nums ${filter === f.key ? 'bg-[#0b2a5b]/10 text-[#0b2a5b]' : 'bg-slate-100 text-slate-600'
                                        }`}
                                >
                                    {boys ? f.count : '–'}
                                </span>
                            </button>
                        ))}
                    </div>

                    <div className="relative w-full md:max-w-xs">
                        <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                        <input
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Search name, phone, email, vehicle"
                            aria-label="Search delivery partners"
                            className={`${inputCls} pl-9 pr-9`}
                        />
                        {search && (
                            <button
                                type="button"
                                onClick={() => setSearch('')}
                                aria-label="Clear search"
                                className="absolute right-2 top-1/2 grid h-6 w-6 -translate-y-1/2 place-items-center rounded-md text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600"
                            >
                                <X size={14} />
                            </button>
                        )}
                    </div>
                </div>

                {boys && (
                    <div className="flex items-center justify-between gap-3">
                        <p className="text-xs text-slate-500">
                            Showing <span className="font-medium text-slate-800">{filtered.length}</span> of{' '}
                            <span className="font-medium text-slate-800">{boys.length}</span> partners
                        </p>
                        {hasFilter && (
                            <button
                                type="button"
                                onClick={() => {
                                    setSearch('');
                                    setFilter('all');
                                }}
                                className="text-xs font-medium text-slate-500 underline-offset-2 hover:text-slate-800 hover:underline"
                            >
                                Clear filters
                            </button>
                        )}
                    </div>
                )}
            </div>

            {/* Error state */}
            {!boys && loadError && (
                <div className="flex flex-col items-center gap-3 rounded-xl border border-rose-200 bg-rose-50 px-6 py-12 text-center">
                    <AlertCircle size={22} className="text-rose-600" />
                    <p className="text-sm font-medium text-rose-700">{loadError}</p>
                    <button type="button" onClick={() => load()} className={btnGhost}>
                        Try again
                    </button>
                </div>
            )}

            {/* Loading skeleton */}
            {!boys && !loadError && (
                <div className="space-y-3">
                    {[1, 2, 3].map((i) => (
                        <div key={i} className="h-32 animate-pulse rounded-xl bg-slate-100" />
                    ))}
                </div>
            )}

            {/* Empty state */}
            {boys && filtered.length === 0 && (
                <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
                    <div className="grid h-12 w-12 place-items-center rounded-xl bg-slate-100 text-slate-500">
                        <Bike size={22} />
                    </div>
                    <p className="mt-3 text-sm font-semibold text-slate-900">
                        {boys.length === 0 ? 'No delivery partners yet' : 'No partners match these filters'}
                    </p>
                    <p className="mt-1 max-w-sm text-xs text-slate-500">
                        {boys.length === 0
                            ? 'Add your first delivery partner to start assigning orders.'
                            : 'Try a different search or clear the filters.'}
                    </p>
                    <button
                        type="button"
                        onClick={() => (boys.length === 0 ? setForm('new') : (setSearch(''), setFilter('all')))}
                        className={`${boys.length === 0 ? btnPrimary : btnGhost} mt-5`}
                    >
                        {boys.length === 0 ? (
                            <>
                                <Plus size={15} /> Add partner
                            </>
                        ) : (
                            'Clear filters'
                        )}
                    </button>
                </div>
            )}

            {/* Cards: below xl */}
            {boys && filtered.length > 0 && (
                <div className="grid gap-3 md:grid-cols-2 xl:hidden">
                    {filtered.map((b) => {
                        const busy = busyId === b._id;
                        return (
                            <article
                                key={b._id}
                                className={`rounded-xl border border-slate-200 bg-white p-4 transition-opacity ${busy ? 'opacity-60' : ''}`}
                            >
                                <div className="flex items-start justify-between gap-3">
                                    <div className="flex min-w-0 items-center gap-3">
                                        <Avatar />
                                        <div className="min-w-0">
                                            <p className="truncate text-sm font-semibold text-slate-900">{b.name}</p>
                                            {b.email && <p className="truncate text-xs text-slate-500">{b.email}</p>}
                                        </div>
                                    </div>
                                    <ActionMenu
                                        partner={b}
                                        busy={busy}
                                        onEdit={(p) => setForm(p)}
                                        onSend={sendCredentials}
                                        onPay={(p) => setPayoutFor(p)}
                                        onRemove={remove}
                                    />
                                </div>

                                <div className="mt-3 flex flex-wrap items-center gap-2">
                                    <PhoneLink phone={b.phone} />
                                    <VehicleBadge b={b} />
                                </div>

                                <div className="mt-3">
                                    <ActiveOrdersPill partner={b} onOpen={(p) => setOrdersFor(p)} />
                                </div>

                                <div className="mt-3 border-t border-slate-100 pt-3">
                                    <EarningsPanel b={b} onPay={(p) => setPayoutFor(p)} />
                                </div>
                            </article>
                        );
                    })}
                </div>
            )}

            {/* Table: xl and up */}
            {boys && filtered.length > 0 && (
                <div className="hidden overflow-x-auto rounded-xl border border-slate-200 bg-white xl:block">
                    <table className="w-full min-w-[960px] text-left text-sm">
                        <thead className="border-b border-slate-200 bg-slate-50/80 text-xs font-medium text-slate-500">
                            <tr>
                                <th className="px-4 py-3 font-medium">Partner</th>
                                <th className="px-4 py-3 font-medium">Contact</th>
                                <th className="px-4 py-3 font-medium">Vehicle</th>
                                <th className="px-4 py-3 font-medium">Active orders</th>
                                <th className="px-4 py-3 font-medium">Earnings</th>
                                <th className="w-12 px-4 py-3" />
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {filtered.map((b) => {
                                const busy = busyId === b._id;
                                return (
                                    <tr key={b._id} className={`align-top transition-colors hover:bg-slate-50/70 ${busy ? 'opacity-60' : ''}`}>
                                        <td className="px-4 py-4">
                                            <div className="flex items-center gap-3">
                                                <Avatar />
                                                <div className="min-w-0">
                                                    <p className="truncate font-medium text-slate-900">{b.name}</p>
                                                    {b.email && <p className="max-w-[200px] truncate text-xs text-slate-500">{b.email}</p>}
                                                </div>
                                            </div>
                                        </td>
                                        <td className="whitespace-nowrap px-4 py-4">
                                            <PhoneLink phone={b.phone} />
                                        </td>
                                        <td className="px-4 py-4">
                                            <VehicleBadge b={b} />
                                        </td>
                                        <td className="whitespace-nowrap px-4 py-4">
                                            <ActiveOrdersPill partner={b} onOpen={(p) => setOrdersFor(p)} />
                                        </td>
                                        <td className="px-4 py-4">
                                            <div className="w-[260px]">
                                                <EarningsPanel b={b} onPay={(p) => setPayoutFor(p)} />
                                            </div>
                                        </td>
                                        <td className="px-4 py-4 text-right">
                                            <ActionMenu
                                                partner={b}
                                                busy={busy}
                                                onEdit={(p) => setForm(p)}
                                                onSend={sendCredentials}
                                                onPay={(p) => setPayoutFor(p)}
                                                onRemove={remove}
                                            />
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            )}

            {form && (
                <PartnerFormModal
                    initial={form === 'new' ? null : form}
                    onClose={() => setForm(null)}
                    onSaved={() => load({ silent: true })}
                />
            )}

            {ordersFor && <PartnerOrdersModal partner={ordersFor} onClose={() => setOrdersFor(null)} />}

            {payoutFor && (
                <PayoutModal
                    boy={payoutFor}
                    onClose={() => setPayoutFor(null)}
                    onDone={() => load({ silent: true })}
                />
            )}
        </div>
    );
}