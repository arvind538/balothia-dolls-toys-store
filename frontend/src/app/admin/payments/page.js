'use client';

import { Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import toast from 'react-hot-toast';
import {
    Search,
    X,
    RefreshCw,
    Download,
    Wallet,
    CreditCard,
    Banknote,
    QrCode,
    Clock,
    CheckCircle2,
    AlertTriangle,
    Ban,
    ChevronLeft,
    ChevronRight,
    ExternalLink,
    Copy,
    Phone,
    Mail,
    Receipt,
    SlidersHorizontal,
    Package,
    Hash,
} from 'lucide-react';
import { api, inr } from '@/lib/api';
import { cld } from '@/lib/img';

const METHOD_TABS = [
    { value: '', label: 'All methods' },
    { value: 'online', label: 'Online' },
    { value: 'cod', label: 'COD (all)' },
    { value: 'upi', label: 'UPI QR' },
    { value: 'cash', label: 'Cash' },
];

const STATE_TABS = [
    { value: '', label: 'All' },
    { value: 'paid', label: 'Paid' },
    { value: 'due', label: 'Due' },
    { value: 'pending', label: 'Pending' },
    { value: 'cancelled', label: 'Cancelled' },
];

const SORT_OPTIONS = [
    { value: 'newest', label: 'Newest first' },
    { value: 'oldest', label: 'Oldest first' },
    { value: 'amount-desc', label: 'Amount: high to low' },
    { value: 'amount-asc', label: 'Amount: low to high' },
];

const METHOD_STYLE = {
    online: { cls: 'bg-indigo-50 text-indigo-700 ring-indigo-200', icon: CreditCard, bar: 'bg-indigo-500' },
    upi: { cls: 'bg-violet-50 text-violet-700 ring-violet-200', icon: QrCode, bar: 'bg-violet-500' },
    cash: { cls: 'bg-emerald-50 text-emerald-700 ring-emerald-200', icon: Banknote, bar: 'bg-emerald-500' },
    cod: { cls: 'bg-amber-50 text-amber-800 ring-amber-200', icon: Wallet, bar: 'bg-amber-500' },
};

const STATE_STYLE = {
    paid: { cls: 'bg-emerald-50 text-emerald-700 ring-emerald-200', dot: 'bg-emerald-500' },
    due: { cls: 'bg-amber-50 text-amber-800 ring-amber-200', dot: 'bg-amber-500' },
    pending: { cls: 'bg-slate-100 text-slate-600 ring-slate-200', dot: 'bg-slate-400' },
    cancelled: { cls: 'bg-rose-50 text-rose-700 ring-rose-200', dot: 'bg-rose-500' },
};

const inputCls =
    'w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-[#0b2a5b] focus:ring-2 focus:ring-[#0b2a5b]/15';

const DEFAULT_STATE = { method: '', pstatus: '', from: '', to: '', q: '', sort: 'newest', page: 1 };

// Converts a Date into YYYY-MM-DD in IST, the format the API expects.
const ymd = (d) => d.toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
const daysAgo = (n) => {
    const d = new Date();
    d.setDate(d.getDate() - n);
    return ymd(d);
};
const monthStart = () => {
    const d = new Date();
    return ymd(new Date(d.getFullYear(), d.getMonth(), 1));
};

const DATE_PRESETS = [
    { label: 'Today', range: () => ({ from: ymd(new Date()), to: ymd(new Date()) }) },
    { label: 'Last 7 days', range: () => ({ from: daysAgo(6), to: ymd(new Date()) }) },
    { label: 'Last 30 days', range: () => ({ from: daysAgo(29), to: ymd(new Date()) }) },
    { label: 'This month', range: () => ({ from: monthStart(), to: ymd(new Date()) }) },
];

const readState = (sp) => ({
    method: sp.get('method') || '',
    pstatus: sp.get('pstatus') || '',
    from: sp.get('from') || '',
    to: sp.get('to') || '',
    q: sp.get('q') || '',
    sort: sp.get('sort') || 'newest',
    page: Math.max(1, Number(sp.get('page')) || 1),
});

const toQuery = (state) => {
    const p = new URLSearchParams();
    Object.entries(state).forEach(([k, v]) => {
        if (v === '' || v == null) return;
        if (k === 'sort' && v === DEFAULT_STATE.sort) return;
        if (k === 'page' && Number(v) === 1) return;
        p.set(k, String(v));
    });
    return p;
};

const fmtDate = (d) =>
    d
        ? new Date(d).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
        : '—';

const itemCount = (r) => r.items.reduce((s, i) => s + (i.qty || 1), 0);

const csvCell = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;

function MethodBadge({ method }) {
    const m = METHOD_STYLE[method?.key] || METHOD_STYLE.cod;
    const Icon = m.icon;
    return (
        <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 py-1 text-xs font-bold ring-1 ${m.cls}`}>
            <Icon size={13} />
            {method?.label}
        </span>
    );
}

function StateBadge({ state }) {
    const s = STATE_STYLE[state?.key] || STATE_STYLE.pending;
    return (
        <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-bold ring-1 ${s.cls}`}>
            <span className={`h-1.5 w-1.5 rounded-full ${s.dot}`} />
            {state?.label}
        </span>
    );
}

function PaymentDrawer({ row, onClose }) {
    const [visible, setVisible] = useState(false);

    useEffect(() => {
        const raf = requestAnimationFrame(() => setVisible(true));
        return () => cancelAnimationFrame(raf);
    }, []);

    const handleClose = useCallback(() => {
        setVisible(false);
        setTimeout(onClose, 220);
    }, [onClose]);

    useEffect(() => {
        const onKey = (e) => e.key === 'Escape' && handleClose();
        const prev = document.body.style.overflow;
        document.addEventListener('keydown', onKey);
        document.body.style.overflow = 'hidden';
        return () => {
            document.removeEventListener('keydown', onKey);
            document.body.style.overflow = prev;
        };
    }, [handleClose]);

    const itemTotal = row.items.reduce((s, i) => s + i.price * i.qty, 0);
    const discount = Math.max(0, itemTotal + row.shippingPrice - row.totalPrice);

    const copyReference = async () => {
        if (!row.reference) return;
        try {
            await navigator.clipboard.writeText(row.reference);
            toast.success('Payment reference copied');
        } catch {
            toast.error('Could not copy the reference');
        }
    };

    const events = [{ label: 'Order placed', at: row.createdAt, done: true, tone: 'bg-blue-500' }];
    if (row.state.key === 'cancelled') {
        events.push({ label: 'Order cancelled', at: null, done: true, tone: 'bg-rose-500' });
    } else if (row.isPaid) {
        events.push({
            label: row.method.key === 'online' ? 'Paid online' : 'Collected at delivery',
            at: row.paidAt,
            done: true,
            tone: 'bg-emerald-500',
        });
    } else {
        events.push({
            label: row.method.key === 'pending' ? 'Waiting for online payment' : 'Waiting for payment at delivery',
            at: null,
            done: false,
            tone: 'bg-amber-400',
        });
    }

    return (
        <div
            className={`fixed inset-0 z-50 flex items-end justify-center bg-slate-950/50 backdrop-blur-sm transition-opacity duration-200 sm:justify-end ${visible ? 'opacity-100' : 'opacity-0'
                }`}
            onMouseDown={(e) => e.target === e.currentTarget && handleClose()}
        >
            <aside
                role="dialog"
                aria-modal="true"
                aria-label="Payment details"
                className={`flex h-[92dvh] w-full flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl transition-transform duration-300 ease-out sm:h-full sm:max-w-md sm:rounded-none ${visible ? 'translate-y-0 sm:translate-x-0' : 'translate-y-full sm:translate-y-0 sm:translate-x-full'
                    }`}
            >
                <div className="flex justify-center pt-2 sm:hidden">
                    <span className="h-1.5 w-10 rounded-full bg-slate-300" />
                </div>

                {/* Header */}
                <div className="flex shrink-0 items-start justify-between gap-3 border-b border-slate-100 bg-gradient-to-r from-slate-50 to-blue-50/40 px-5 py-4">
                    <div className="min-w-0">
                        <p className="text-[11px] font-bold uppercase tracking-widest text-slate-400">Payment details</p>
                        <h2 className="mt-0.5 font-mono text-lg font-extrabold text-[#0b2a5b]">#{row.code}</h2>
                        <p className="mt-0.5 text-xs text-slate-500">{fmtDate(row.createdAt)}</p>
                    </div>
                    <button
                        type="button"
                        onClick={handleClose}
                        aria-label="Close"
                        className="shrink-0 rounded-xl border border-slate-200 bg-white p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 active:scale-95"
                    >
                        <X size={18} />
                    </button>
                </div>

                <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-5 py-5">
                    {/* Amount hero */}
                    <div className="rounded-2xl bg-gradient-to-br from-[#0b2a5b] to-blue-700 p-5 text-white shadow-lg">
                        <p className="text-xs font-semibold text-blue-200">Order total</p>
                        <p className="mt-1 text-3xl font-extrabold tracking-tight tabular-nums">{inr(row.totalPrice)}</p>
                        <div className="mt-3 flex flex-wrap items-center gap-2">
                            <MethodBadge method={row.method} />
                            <StateBadge state={row.state} />
                        </div>
                    </div>

                    {/* Payment info */}
                    <section className="space-y-2.5">
                        <h3 className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">Payment</h3>
                        <div className="divide-y divide-slate-100 rounded-xl border border-slate-200/80 bg-white text-sm">
                            <div className="flex items-center justify-between gap-3 px-4 py-3">
                                <span className="text-slate-500">Method</span>
                                <span className="font-semibold text-slate-900">{row.method.label}</span>
                            </div>
                            <div className="flex items-center justify-between gap-3 px-4 py-3">
                                <span className="text-slate-500">Status</span>
                                <span className="font-semibold text-slate-900">{row.state.label}</span>
                            </div>
                            <div className="flex items-center justify-between gap-3 px-4 py-3">
                                <span className="text-slate-500">Paid at</span>
                                <span className="font-semibold text-slate-900">{fmtDate(row.paidAt)}</span>
                            </div>
                            <div className="flex items-center justify-between gap-3 px-4 py-3">
                                <span className="shrink-0 text-slate-500">Reference</span>
                                <div className="flex min-w-0 items-center gap-2">
                                    <span className="truncate font-mono text-xs font-semibold text-slate-800">{row.reference || '—'}</span>
                                    {row.reference && (
                                        <button
                                            type="button"
                                            onClick={copyReference}
                                            aria-label="Copy reference"
                                            className="grid h-7 w-7 shrink-0 place-items-center rounded-lg border border-slate-200 text-slate-500 transition hover:bg-slate-50 hover:text-slate-800 active:scale-95"
                                        >
                                            <Copy size={13} />
                                        </button>
                                    )}
                                </div>
                            </div>
                        </div>
                    </section>

                    {/* Customer */}
                    <section className="space-y-2.5">
                        <h3 className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">Customer</h3>
                        <div className="rounded-xl border border-slate-200/80 bg-white p-4">
                            <p className="font-bold text-slate-900">{row.customer.name}</p>
                            <div className="mt-2 flex flex-col gap-1.5 text-sm">
                                {row.customer.phone && (
                                    <a href={`tel:${row.customer.phone}`} className="inline-flex items-center gap-2 text-slate-600 transition hover:text-blue-700">
                                        <Phone size={14} className="text-slate-400" /> +91 {row.customer.phone}
                                    </a>
                                )}
                                {row.customer.email && (
                                    <a href={`mailto:${row.customer.email}`} className="inline-flex items-center gap-2 break-all text-slate-600 transition hover:text-blue-700">
                                        <Mail size={14} className="shrink-0 text-slate-400" /> {row.customer.email}
                                    </a>
                                )}
                            </div>
                        </div>
                    </section>

                    {/* Bill */}
                    <section className="space-y-2.5">
                        <h3 className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
                            Bill ({itemCount(row)} {itemCount(row) === 1 ? 'item' : 'items'})
                        </h3>
                        <div className="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200/80 bg-white">
                            {row.items.map((i, idx) => (
                                <div key={`${i.name}-${idx}`} className="flex items-center justify-between gap-3 p-3">
                                    <div className="flex min-w-0 items-center gap-3">
                                        <img
                                            src={cld(i.image, 120)}
                                            alt={i.name}
                                            className="h-11 w-11 shrink-0 rounded-lg border border-slate-200/70 bg-slate-50 object-contain p-1"
                                            onError={(e) => {
                                                e.currentTarget.onerror = null;
                                                e.currentTarget.src = 'https://placehold.co/100x100?text=Toy';
                                            }}
                                        />
                                        <div className="min-w-0">
                                            <p className="line-clamp-1 text-sm font-semibold text-slate-900">{i.name}</p>
                                            <p className="text-xs text-slate-500">
                                                {inr(i.price)} × {i.qty}
                                            </p>
                                        </div>
                                    </div>
                                    <span className="shrink-0 text-sm font-extrabold text-slate-900 tabular-nums">{inr(i.price * i.qty)}</span>
                                </div>
                            ))}
                        </div>
                        <div className="space-y-1.5 rounded-xl border border-slate-200/80 bg-slate-50/60 p-3.5 text-sm">
                            <div className="flex justify-between text-slate-500">
                                <span>Item total</span>
                                <span className="font-semibold text-slate-800 tabular-nums">{inr(itemTotal)}</span>
                            </div>
                            {discount > 0 && (
                                <div className="flex justify-between text-blue-600">
                                    <span>Discount</span>
                                    <span className="font-semibold tabular-nums">-{inr(discount)}</span>
                                </div>
                            )}
                            <div className="flex justify-between text-slate-500">
                                <span>Delivery</span>
                                <span className={row.shippingPrice ? 'font-semibold text-slate-800 tabular-nums' : 'font-bold text-emerald-600'}>
                                    {row.shippingPrice ? inr(row.shippingPrice) : 'FREE'}
                                </span>
                            </div>
                            <div className="flex justify-between border-t border-slate-200 pt-2 font-extrabold text-slate-900">
                                <span>Total</span>
                                <span className="tabular-nums">{inr(row.totalPrice)}</span>
                            </div>
                        </div>
                    </section>

                    {/* Timeline */}
                    <section className="space-y-2.5">
                        <h3 className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">Timeline</h3>
                        <ol className="space-y-3 rounded-xl border border-slate-200/80 bg-white p-4">
                            {events.map((ev, idx) => (
                                <li key={idx} className="flex items-start gap-3">
                                    <span className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${ev.done ? ev.tone : 'border-2 border-amber-400 bg-white'}`} />
                                    <div>
                                        <p className={`text-sm font-semibold ${ev.done ? 'text-slate-900' : 'text-slate-400'}`}>{ev.label}</p>
                                        {ev.at && <p className="text-xs text-slate-500">{fmtDate(ev.at)}</p>}
                                    </div>
                                </li>
                            ))}
                        </ol>
                    </section>
                </div>

                {/* Footer */}
                <div className="flex shrink-0 items-center justify-between gap-3 border-t border-slate-100 bg-slate-50/70 px-5 py-3.5">
                    <button
                        type="button"
                        onClick={handleClose}
                        className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-slate-700 transition hover:bg-slate-50 active:scale-95"
                    >
                        Close
                    </button>
                    <Link
                        href={`/admin/orders/${row._id}`}
                        className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#0b2a5b] to-blue-700 px-4 py-2.5 text-sm font-bold text-white shadow-md transition hover:shadow-lg active:scale-95"
                    >
                        <ExternalLink size={15} />
                        Open full order
                    </Link>
                </div>
            </aside>
        </div>
    );
}

function Payments() {
    const sp = useSearchParams();
    const router = useRouter();
    const state = useMemo(() => readState(sp), [sp]);

    const listKey = useMemo(() => {
        const p = toQuery(state);
        p.set('limit', '15');
        return p.toString();
    }, [state]);

    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [exporting, setExporting] = useState(false);
    const [search, setSearch] = useState(state.q);
    const [selected, setSelected] = useState(null);

    const update = useCallback(
        (patch) => {
            const next = { ...readState(sp), ...patch };
            if (!('page' in patch)) next.page = 1;
            const qs = toQuery(next).toString();
            router.replace(qs ? `/admin/payments?${qs}` : '/admin/payments', { scroll: false });
        },
        [router, sp]
    );

    // Debounced search: writes to the URL after the user stops typing.
    useEffect(() => {
        const t = setTimeout(() => {
            const trimmed = search.trim();
            if (trimmed !== state.q) update({ q: trimmed });
        }, 350);
        return () => clearTimeout(t);
    }, [search, state.q, update]);

    const load = useCallback(
        () =>
            api(`/admin/payments?${listKey}`)
                .then(setData)
                .catch((e) => toast.error(e.message)),
        [listKey]
    );

    useEffect(() => {
        setLoading(true);
        load().finally(() => setLoading(false));
    }, [load]);

    useEffect(() => {
        const t = setInterval(load, 30000);
        const onActivity = () => load();
        window.addEventListener('bt:admin-activity', onActivity);
        return () => {
            clearInterval(t);
            window.removeEventListener('bt:admin-activity', onActivity);
        };
    }, [load]);

    const refresh = async () => {
        setRefreshing(true);
        await load();
        setRefreshing(false);
    };

    const exportCsv = async () => {
        setExporting(true);
        try {
            const p = toQuery(state);
            p.set('limit', '1000');
            p.set('page', '1');
            const res = await api(`/admin/payments?${p.toString()}`);
            const rows = res.items || [];
            if (!rows.length) {
                toast('No payments match the current filters.');
                return;
            }

            const header = ['Order ID', 'Placed on', 'Customer', 'Phone', 'Email', 'Method', 'Status', 'Amount (INR)', 'Payment reference'];
            const lines = rows.map((r) =>
                [
                    r.code,
                    fmtDate(r.createdAt),
                    r.customer.name,
                    r.customer.phone,
                    r.customer.email,
                    r.method.label,
                    r.state.label,
                    r.totalPrice,
                    r.reference,
                ]
                    .map(csvCell)
                    .join(',')
            );

            const blob = new Blob([[header.map(csvCell).join(','), ...lines].join('\n')], {
                type: 'text/csv;charset=utf-8;',
            });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `payments-${ymd(new Date())}.csv`;
            a.click();
            URL.revokeObjectURL(url);
            toast.success(`${rows.length} payments exported`);
        } catch (e) {
            toast.error(e.message);
        } finally {
            setExporting(false);
        }
    };

    const items = data?.items || [];
    const summary = data?.summary;
    const byMethod = summary?.byMethod || {};
    const byState = summary?.byState || {};
    const pages = data?.pages || 1;

    const activeFilters =
        [state.method, state.pstatus, state.from, state.to, state.q].filter(Boolean).length +
        (state.sort !== DEFAULT_STATE.sort ? 1 : 0);
    const rangeInvalid = Boolean(state.from && state.to && state.from > state.to);

    const codOther = Math.max(0, (byMethod.cod || 0) - (byMethod.upi || 0) - (byMethod.cash || 0));
    const methodSegments = [
        { key: 'online', label: 'Online (Razorpay)', count: byMethod.online || 0, bar: 'bg-indigo-500' },
        { key: 'upi', label: 'COD · UPI QR', count: byMethod.upi || 0, bar: 'bg-violet-500' },
        { key: 'cash', label: 'COD · Cash', count: byMethod.cash || 0, bar: 'bg-emerald-500' },
        { key: 'cod', label: 'COD · Not recorded', count: codOther, bar: 'bg-amber-500' },
    ];
    const methodTotal = methodSegments.reduce((s, m) => s + m.count, 0);

    const tiles = [
        { label: 'Collected', value: inr(summary?.collected || 0), sub: `${byState.paid || 0} paid orders`, icon: CheckCircle2, tone: 'text-emerald-200' },
        { label: 'Due at delivery', value: inr(summary?.due || 0), sub: `${byState.due || 0} COD orders open`, icon: Clock, tone: 'text-amber-200' },
        { label: 'Awaiting online', value: byState.pending ?? 0, sub: 'Checkout not completed', icon: CreditCard, tone: 'text-blue-200' },
        { label: 'Matching orders', value: summary?.count ?? 0, sub: `${byState.cancelled || 0} cancelled in this view`, icon: Receipt, tone: 'text-indigo-200' },
    ];

    return (
        <div className="min-w-0 space-y-5">
            {/* Hero */}
            <section className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#0b2a5b] via-blue-800 to-indigo-700 p-5 text-white shadow-lg sm:p-6">
                <div aria-hidden="true" className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-white/10 blur-2xl" />
                <div aria-hidden="true" className="pointer-events-none absolute -bottom-20 left-1/3 h-48 w-48 rounded-full bg-cyan-300/10 blur-2xl" />

                <div className="relative flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
                    <div>
                        <p className="text-[11px] font-bold uppercase tracking-widest text-blue-200">Finance</p>
                        <h1 className="mt-1 text-2xl font-extrabold tracking-tight sm:text-3xl">Payments</h1>
                        <p className="mt-1 max-w-xl text-sm text-blue-100/90">
                            Payment method, status
                        </p>
                    </div>

                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:min-w-[560px]">
                            {tiles.map(({ label, value, sub, icon: Icon, tone }) => (
                                <div key={label} className="rounded-xl bg-white/10 p-3 ring-1 ring-white/15 backdrop-blur-sm">
                                    <div className="flex items-center justify-between gap-2">
                                        <span className="truncate text-[11px] font-semibold text-blue-100/90">{label}</span>
                                        <Icon size={14} className={`shrink-0 ${tone}`} />
                                    </div>
                                    <p className="mt-1.5 truncate text-lg font-extrabold tabular-nums sm:text-xl">{data ? value : '—'}</p>
                                    <p className="truncate text-[10px] text-blue-100/70">{data ? sub : ' '}</p>
                                </div>
                            ))}
                        </div>
                        <div className="flex gap-2.5">
                            <button
                                type="button"
                                onClick={exportCsv}
                                disabled={exporting}
                                className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-white/10 px-4 py-2.5 text-sm font-bold text-white ring-1 ring-white/20 transition hover:bg-white/20 active:scale-95 disabled:opacity-60 sm:flex-initial"
                            >
                                {exporting ? <RefreshCw size={15} className="animate-spin" /> : <Download size={15} />}
                                <span>CSV</span>
                            </button>
                            <button
                                type="button"
                                onClick={refresh}
                                className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-[#0b2a5b] shadow-lg transition hover:-translate-y-0.5 hover:shadow-xl active:scale-95 sm:flex-initial"
                            >
                                <RefreshCw size={15} className={refreshing ? 'animate-spin' : ''} />
                                <span>Refresh</span>
                            </button>
                        </div>
                    </div>
                </div>
            </section>

            {/* Method split */}
            <section className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm sm:p-5">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <h2 className="text-sm font-extrabold text-slate-900">Payment method split</h2>
                    <span className="text-xs font-semibold text-slate-500">{methodTotal} orders in this view</span>
                </div>

                <div className="flex h-3 w-full overflow-hidden rounded-full bg-slate-100">
                    {methodSegments.map((m) => {
                        const pct = methodTotal ? (m.count / methodTotal) * 100 : 0;
                        if (pct <= 0) return null;
                        return (
                            <div
                                key={m.key}
                                title={`${m.label}: ${m.count}`}
                                className={`h-full transition-all duration-700 ease-out ${m.bar}`}
                                style={{ width: `${pct}%` }}
                            />
                        );
                    })}
                </div>

                <div className="mt-3.5 grid grid-cols-2 gap-2.5 lg:grid-cols-4">
                    {methodSegments.map((m) => {
                        const pct = methodTotal ? Math.round((m.count / methodTotal) * 100) : 0;
                        return (
                            <button
                                key={m.key}
                                type="button"
                                onClick={() => update({ method: m.key === 'cod' ? 'cod' : m.key })}
                                className="group rounded-xl border border-slate-200/80 bg-slate-50/60 p-3 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-slate-300 hover:bg-white hover:shadow-sm"
                            >
                                <span className="flex items-center gap-2 text-xs font-semibold text-slate-600">
                                    <span className={`h-2.5 w-2.5 rounded-full ${m.bar}`} />
                                    {m.label}
                                </span>
                                <span className="mt-1.5 flex items-baseline gap-1.5">
                                    <span className="text-lg font-extrabold text-slate-900 tabular-nums">{m.count}</span>
                                    <span className="text-xs font-semibold text-slate-400">{pct}%</span>
                                </span>
                            </button>
                        );
                    })}
                </div>
            </section>

            {/* Filters */}
            <section className="space-y-3.5 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm sm:p-5">
                <div className="flex flex-col gap-3 xl:flex-row xl:items-center">
                    <div className="relative w-full flex-1">
                        <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                        <input
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Order ID, customer, phone, email ya payment ID se search karo"
                            aria-label="Search payments"
                            className={`${inputCls} py-2.5 pl-10 pr-9`}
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

                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:flex xl:shrink-0">
                        <select
                            aria-label="Payment method"
                            value={state.method}
                            onChange={(e) => update({ method: e.target.value })}
                            className={`${inputCls} py-2.5 text-xs font-semibold xl:w-44`}
                        >
                            {METHOD_TABS.map((t) => (
                                <option key={t.value || 'all'} value={t.value}>
                                    {t.label}
                                </option>
                            ))}
                        </select>
                        <select
                            aria-label="Sort"
                            value={state.sort}
                            onChange={(e) => update({ sort: e.target.value })}
                            className={`${inputCls} py-2.5 text-xs font-semibold xl:w-48`}
                        >
                            {SORT_OPTIONS.map((o) => (
                                <option key={o.value} value={o.value}>
                                    {o.label}
                                </option>
                            ))}
                        </select>
                        {activeFilters > 0 && (
                            <button
                                type="button"
                                onClick={() => {
                                    setSearch('');
                                    router.replace('/admin/payments');
                                }}
                                className="col-span-2 inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-xs font-bold text-rose-600 transition hover:bg-rose-50 active:scale-95 sm:col-span-1"
                            >
                                <X size={13} /> Clear all ({activeFilters})
                            </button>
                        )}
                    </div>
                </div>

                {/* Status tabs */}
                <div className="no-scrollbar -mx-1 flex gap-1.5 overflow-x-auto px-1 pb-0.5">
                    {STATE_TABS.map((t) => {
                        const active = state.pstatus === t.value;
                        return (
                            <button
                                key={t.value || 'all'}
                                type="button"
                                onClick={() => update({ pstatus: t.value })}
                                className={`inline-flex shrink-0 items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-bold transition-all duration-200 active:scale-[0.97] sm:text-sm ${active
                                    ? 'bg-[#0b2a5b] text-white shadow-md'
                                    : 'border border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900'
                                    }`}
                            >
                                {t.value && (
                                    <span className={`h-2 w-2 rounded-full ${active ? 'bg-white' : STATE_STYLE[t.value].dot}`} />
                                )}
                                {t.label}
                            </button>
                        );
                    })}
                </div>

                {/* Date range and presets */}
                <div className="flex flex-col gap-3 border-t border-slate-100 pt-3.5 lg:flex-row lg:items-end lg:justify-between">
                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
                        <label className="block">
                            <span className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-slate-500">From</span>
                            <input
                                type="date"
                                value={state.from}
                                max={state.to || undefined}
                                onChange={(e) => update({ from: e.target.value })}
                                className={`${inputCls} py-2 text-xs`}
                            />
                        </label>
                        <label className="block">
                            <span className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-slate-500">To</span>
                            <input
                                type="date"
                                value={state.to}
                                min={state.from || undefined}
                                onChange={(e) => update({ to: e.target.value })}
                                className={`${inputCls} py-2 text-xs`}
                            />
                        </label>
                        {(state.from || state.to) && (
                            <button
                                type="button"
                                onClick={() => update({ from: '', to: '' })}
                                className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-600 transition hover:bg-slate-50 active:scale-95"
                            >
                                Clear dates
                            </button>
                        )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        <span className="mr-1 inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-slate-400">
                            <SlidersHorizontal size={12} /> Quick
                        </span>
                        {DATE_PRESETS.map((p) => {
                            const r = p.range();
                            const active = state.from === r.from && state.to === r.to;
                            return (
                                <button
                                    key={p.label}
                                    type="button"
                                    onClick={() => update(r)}
                                    className={`rounded-full px-3 py-1.5 text-xs font-bold transition active:scale-95 ${active
                                        ? 'bg-blue-600 text-white shadow-sm'
                                        : 'bg-slate-100 text-slate-600 hover:bg-blue-50 hover:text-blue-700'
                                        }`}
                                >
                                    {p.label}
                                </button>
                            );
                        })}
                    </div>
                </div>

                {rangeInvalid && (
                    <p className="flex items-center gap-1.5 text-xs font-semibold text-rose-600">
                        <AlertTriangle size={13} /> The From date must be before the To date.
                    </p>
                )}
            </section>

            {/* Results header */}
            <div className="flex flex-wrap items-center justify-between gap-2 px-1">
                <p className="text-xs font-medium text-slate-500">
                    {data ? (
                        <>
                            Showing <span className="font-bold text-slate-800">{items.length}</span> of{' '}
                            <span className="font-bold text-slate-800">{data.total ?? 0}</span> payments
                        </>
                    ) : (
                        'Loading payments…'
                    )}
                </p>
                <p className="text-xs font-medium text-slate-400">
                    Page {state.page} of {pages}
                </p>
            </div>

            {/* Desktop table */}
            <div className={`hidden overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm transition-opacity duration-300 md:block ${loading && data ? 'opacity-60' : 'opacity-100'}`}>
                <div className="overflow-x-auto">
                    <table className="w-full min-w-[960px] text-sm">
                        <thead className="border-b border-slate-200 bg-slate-50/90 text-left text-[11px] font-bold uppercase tracking-wider text-slate-500">
                            <tr>
                                <th className="p-4">Order</th>
                                <th className="p-4">Customer</th>
                                <th className="p-4">Method</th>
                                <th className="p-4">Status</th>
                                <th className="p-4 text-right">Amount</th>
                                <th className="p-4">Placed</th>
                                <th className="p-4">Reference</th>
                                <th className="w-10 p-4" />
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {!data &&
                                Array.from({ length: 5 }).map((_, i) => (
                                    <tr key={i}>
                                        <td colSpan={8} className="p-4">
                                            <div className="h-12 animate-pulse rounded-xl bg-slate-100" />
                                        </td>
                                    </tr>
                                ))}

                            {items.map((r) => (
                                <tr
                                    key={r._id}
                                    onClick={() => setSelected(r)}
                                    className="group cursor-pointer transition-colors duration-200 hover:bg-blue-50/40"
                                >
                                    <td className="p-4">
                                        <p className="font-mono text-xs font-bold text-slate-800">#{r.code}</p>
                                        <p className="mt-0.5 text-[11px] text-slate-400">
                                            {itemCount(r)} {itemCount(r) === 1 ? 'item' : 'items'}
                                        </p>
                                    </td>
                                    <td className="p-4">
                                        <p className="font-semibold text-slate-900">{r.customer.name}</p>
                                        <p className="text-xs text-slate-400">{r.customer.phone ? `+91 ${r.customer.phone}` : r.customer.email}</p>
                                    </td>
                                    <td className="p-4">
                                        <MethodBadge method={r.method} />
                                    </td>
                                    <td className="p-4">
                                        <StateBadge state={r.state} />
                                    </td>
                                    <td className="p-4 text-right">
                                        <p className="font-extrabold text-slate-900 tabular-nums">{inr(r.totalPrice)}</p>
                                    </td>
                                    <td className="whitespace-nowrap p-4 text-xs text-slate-500">{fmtDate(r.createdAt)}</td>
                                    <td className="p-4">
                                        <span className="block max-w-[170px] truncate font-mono text-[11px] text-slate-500">{r.reference || '—'}</span>
                                    </td>
                                    <td className="p-4">
                                        <ChevronRight size={16} className="text-slate-300 transition duration-200 group-hover:translate-x-0.5 group-hover:text-slate-600" />
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

                {data && items.length === 0 && <EmptyState onReset={() => router.replace('/admin/payments')} active={activeFilters > 0} />}
            </div>

            {/* Mobile cards */}
            <div className={`space-y-3 transition-opacity duration-300 md:hidden ${loading && data ? 'opacity-60' : 'opacity-100'}`}>
                {!data && [1, 2, 3].map((i) => <div key={i} className="h-36 animate-pulse rounded-2xl bg-slate-200/70" />)}

                {items.map((r) => (
                    <button
                        key={r._id}
                        type="button"
                        onClick={() => setSelected(r)}
                        className="group w-full rounded-2xl border border-slate-200/80 bg-white p-4 text-left shadow-sm transition duration-200 hover:-translate-y-0.5 hover:shadow-md active:scale-[0.99]"
                    >
                        <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                                <p className="font-mono text-xs font-bold text-slate-500">#{r.code}</p>
                                <p className="mt-0.5 truncate text-sm font-extrabold text-slate-900">{r.customer.name}</p>
                                <p className="text-xs text-slate-400">{r.customer.phone ? `+91 ${r.customer.phone}` : r.customer.email}</p>
                            </div>
                            <p className="shrink-0 text-lg font-extrabold text-slate-900 tabular-nums">{inr(r.totalPrice)}</p>
                        </div>

                        <div className="mt-3 flex flex-wrap items-center gap-2">
                            <MethodBadge method={r.method} />
                            <StateBadge state={r.state} />
                        </div>

                        <div className="mt-3 flex items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs text-slate-500">
                            <span>{fmtDate(r.createdAt)}</span>
                            <span className="inline-flex items-center gap-1 font-bold text-blue-700">
                                Details <ChevronRight size={13} className="transition group-hover:translate-x-0.5" />
                            </span>
                        </div>
                    </button>
                ))}

                {data && items.length === 0 && <EmptyState onReset={() => router.replace('/admin/payments')} active={activeFilters > 0} />}
            </div>

            {/* Pagination */}
            {pages > 1 && (
                <div className="flex items-center justify-center gap-3 pt-1">
                    <button
                        type="button"
                        disabled={state.page <= 1}
                        onClick={() => update({ page: state.page - 1 })}
                        aria-label="Previous page"
                        className="grid h-10 w-10 place-items-center rounded-xl border border-slate-200 bg-white text-slate-700 shadow-sm transition hover:bg-slate-50 active:scale-95 disabled:opacity-40"
                    >
                        <ChevronLeft size={16} />
                    </button>
                    <span className="rounded-xl bg-white px-4 py-2 text-xs font-bold text-slate-700 shadow-sm ring-1 ring-slate-200 tabular-nums">
                        Page {state.page} of {pages}
                    </span>
                    <button
                        type="button"
                        disabled={state.page >= pages}
                        onClick={() => update({ page: state.page + 1 })}
                        aria-label="Next page"
                        className="grid h-10 w-10 place-items-center rounded-xl border border-slate-200 bg-white text-slate-700 shadow-sm transition hover:bg-slate-50 active:scale-95 disabled:opacity-40"
                    >
                        <ChevronRight size={16} />
                    </button>
                </div>
            )}

            {selected && <PaymentDrawer row={selected} onClose={() => setSelected(null)} />}
        </div>
    );
}

function EmptyState({ active, onReset }) {
    return (
        <div className="grid place-items-center px-4 py-16 text-center">
            <div>
                <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-slate-100">
                    <Package className="h-7 w-7 text-slate-400" />
                </div>
                <p className="mt-3 text-base font-bold text-slate-800">No payments found</p>
                <p className="mt-1 text-xs text-slate-500">Filters badal kar dekho, ya date range bada karo.</p>
                {active && (
                    <button
                        type="button"
                        onClick={onReset}
                        className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[#0b2a5b] px-4 py-2 text-xs font-bold text-white transition hover:bg-blue-900 active:scale-95"
                    >
                        Reset filters
                    </button>
                )}
            </div>
        </div>
    );
}

export default function AdminPaymentsPage() {
    return (
        <Suspense
            fallback={
                <div className="space-y-4">
                    <div className="h-40 animate-pulse rounded-2xl bg-slate-200/70" />
                    <div className="h-28 animate-pulse rounded-2xl bg-slate-200/70" />
                    <div className="h-64 animate-pulse rounded-2xl bg-slate-200/70" />
                </div>
            }
        >
            <Payments />
        </Suspense>
    );
}