'use client';

import Link from 'next/link';
import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
    IndianRupee,
    ShoppingBag,
    Clock,
    Users,
    ChevronRight,
    ChevronLeft,
    RefreshCw,
    AlertTriangle,
    ExternalLink,
    TrendingUp,
    TrendingDown,
    CheckCircle2,
    Calendar as CalendarIcon,
    Table as TableIcon,
    X,
    Package,
    RotateCcw,
    Sparkles,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { api, inr } from '@/lib/api';
import { cld } from '@/lib/img';
import {
    ago,
    dateTime,
    shortId,
    short,
    STATUS_PILL,
    STATUS_LABEL,
    ALL_STATUSES,
} from '@/lib/format';
import CategoryIcon from '@/components/CategoryIcon';
import MessagesCard from '@/components/MessagesCard';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const STATUS_COLOR = {
    'Pending Payment': '#94a3b8',
    Placed: '#f59e0b',
    Processing: '#3b82f6',
    Shipped: '#8b5cf6',
    Delivered: '#10b981',
    Cancelled: '#f43f5e',
};

const CAT_COLORS = ['#0b2a5b', '#2563eb', '#10b981', '#f59e0b', '#8b5cf6', '#f43f5e', '#06b6d4', '#84cc16'];

const TONES = {
    emerald: { grad: 'from-emerald-500 to-teal-500', stroke: '#10b981', glow: 'bg-emerald-200' },
    blue: { grad: 'from-blue-600 to-indigo-500', stroke: '#2563eb', glow: 'bg-blue-200' },
    orange: { grad: 'from-orange-500 to-amber-400', stroke: '#f97316', glow: 'bg-orange-200' },
    indigo: { grad: 'from-indigo-500 to-violet-500', stroke: '#6366f1', glow: 'bg-indigo-200' },
};

const toDateKey = (d) => {
    const dt = d instanceof Date ? d : new Date(d);
    if (Number.isNaN(dt.getTime())) return '';
    const y = dt.getFullYear();
    const m = String(dt.getMonth() + 1).padStart(2, '0');
    const day = String(dt.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
};

const fmtLabel = (l, unit) => {
    if (!l) return '';
    if (unit === 'month') {
        const dt = /^\d{4}-\d{2}$/.test(l) ? new Date(`${l}-01T00:00:00`) : new Date(l);
        return Number.isNaN(dt.getTime())
            ? l
            : dt.toLocaleDateString('en-IN', { month: 'short', year: '2-digit' });
    }
    const dt = /^\d{4}-\d{2}-\d{2}$/.test(l) ? new Date(`${l}T00:00:00`) : new Date(l);
    return Number.isNaN(dt.getTime()) ? l : dt.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
};

// Percent change, safe when the previous value is zero.
const pct = (cur, prev) => {
    if (!prev) return cur > 0 ? 100 : 0;
    return Math.round(((cur - prev) / prev) * 100);
};

// Converts points into a smooth curve (Catmull-Rom to cubic Bezier).
const smoothPath = (pts) => {
    if (pts.length < 2) return '';
    let d = `M${pts[0][0]},${pts[0][1]}`;
    for (let i = 0; i < pts.length - 1; i += 1) {
        const p0 = pts[i - 1] || pts[i];
        const p1 = pts[i];
        const p2 = pts[i + 1];
        const p3 = pts[i + 2] || p2;
        const c1x = p1[0] + (p2[0] - p0[0]) / 6;
        const c1y = p1[1] + (p2[1] - p0[1]) / 6;
        const c2x = p2[0] - (p3[0] - p1[0]) / 6;
        const c2y = p2[1] - (p3[1] - p1[1]) / 6;
        d += ` C${c1x.toFixed(2)},${c1y.toFixed(2)} ${c2x.toFixed(2)},${c2y.toFixed(2)} ${p2[0].toFixed(2)},${p2[1].toFixed(2)}`;
    }
    return d;
};

const payChip = (o) => {
    if (o.paymentMethod === 'cod') {
        return o.isPaid
            ? { label: 'COD · Paid', cls: 'bg-emerald-50 text-emerald-700 ring-emerald-200' }
            : { label: 'COD · Due', cls: 'bg-amber-50 text-amber-700 ring-amber-200' };
    }
    return o.isPaid
        ? { label: 'Online · Paid', cls: 'bg-emerald-50 text-emerald-700 ring-emerald-200' }
        : { label: 'Online · Pending', cls: 'bg-slate-100 text-slate-600 ring-slate-200' };
};

const Card = ({ className = '', children }) => (
    <section
        className={`rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition-shadow duration-300 hover:shadow-md ${className}`}
    >
        {children}
    </section>
);

function Sparkline({ values = [], color, id }) {
    const W = 120;
    const H = 36;
    if (values.length < 2) return <div className="h-9 w-[120px]" />;
    const max = Math.max(1, ...values);
    const pts = values.map((v, i) => [(i / (values.length - 1)) * W, H - 4 - (v / max) * (H - 8)]);
    const line = smoothPath(pts);
    const area = `${line} L${W},${H} L0,${H} Z`;
    return (
        <svg viewBox={`0 0 ${W} ${H}`} className="h-9 w-[120px] overflow-visible" aria-hidden="true">
            <defs>
                <linearGradient id={id} x1="0" x2="0" y1="0" y2="1">
                    <stop offset="0%" stopColor={color} stopOpacity="0.28" />
                    <stop offset="100%" stopColor={color} stopOpacity="0" />
                </linearGradient>
            </defs>
            <path d={area} fill={`url(#${id})`} />
            <path d={line} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" />
        </svg>
    );
}

function KpiCard({ href, title, value, hint, icon: Icon, tone, spark = [], delta }) {
    const rawId = useId();
    const sparkId = `spark-${rawId.replace(/:/g, '')}`;
    const t = TONES[tone];

    return (
        <Link
            href={href}
            className="group relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition duration-300 hover:-translate-y-1 hover:border-slate-300 hover:shadow-lg active:scale-[0.99]"
        >
            <div
                aria-hidden="true"
                className={`pointer-events-none absolute -right-12 -top-12 h-36 w-36 rounded-full ${t.glow} opacity-40 blur-2xl transition duration-500 group-hover:opacity-80`}
            />
            <div className="relative flex items-start justify-between gap-3">
                <div className="min-w-0">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">{title}</p>
                    <p className="mt-2 truncate text-2xl font-extrabold tracking-tight text-slate-900">{value}</p>
                    <div className="mt-2 flex items-center gap-2 text-xs">
                        {delta != null && (
                            <span
                                className={`inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 font-bold ${delta >= 0 ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
                                    }`}
                            >
                                {delta >= 0 ? <TrendingUp size={11} /> : <TrendingDown size={11} />}
                                {Math.abs(delta)}%
                            </span>
                        )}
                        <span className="truncate text-slate-400">{hint}</span>
                    </div>
                </div>
                <span
                    className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-gradient-to-br ${t.grad} text-white shadow-md transition duration-300 group-hover:scale-110`}
                >
                    <Icon size={20} />
                </span>
            </div>
            <div className="relative mt-3 flex items-end justify-between">
                <Sparkline values={spark} color={t.stroke} id={sparkId} />
                <span className="text-[11px] font-semibold text-slate-400 transition group-hover:text-slate-700">
                    View <ChevronRight size={12} className="inline transition group-hover:translate-x-0.5" />
                </span>
            </div>
        </Link>
    );
}

// Interactive area chart: hover shows a crosshair and tooltip, click opens the orders for that point.
function RevenueChart({ rows, unit, onPick }) {
    const wrapRef = useRef(null);
    const [width, setWidth] = useState(0);
    const [hover, setHover] = useState(null);
    const [mounted, setMounted] = useState(false);
    const gid = `rev-${useId().replace(/:/g, '')}`;

    const H = 260;
    const PAD = { t: 16, r: 12, b: 30, l: 52 };

    useEffect(() => {
        const el = wrapRef.current;
        if (!el) return undefined;
        const ro = new ResizeObserver(([entry]) => setWidth(Math.floor(entry.contentRect.width)));
        ro.observe(el);
        const t = requestAnimationFrame(() => setMounted(true));
        return () => {
            ro.disconnect();
            cancelAnimationFrame(t);
        };
    }, []);

    const n = rows.length;
    const max = Math.max(1, ...rows.map((r) => r.revenue || 0));
    const innerW = Math.max(0, width - PAD.l - PAD.r);
    const innerH = H - PAD.t - PAD.b;
    const xAt = (i) => (n <= 1 ? PAD.l + innerW / 2 : PAD.l + (i / (n - 1)) * innerW);
    const yAt = (v) => PAD.t + innerH - (v / max) * innerH;

    const pts = rows.map((r, i) => [xAt(i), yAt(r.revenue || 0)]);
    const line = width && n > 1 ? smoothPath(pts) : '';
    const baseY = PAD.t + innerH;
    const area = line ? `${line} L${xAt(n - 1)},${baseY} L${xAt(0)},${baseY} Z` : '';

    const ticks = [1, 0.75, 0.5, 0.25, 0].map((f) => ({ y: yAt(max * f), label: short(Math.round(max * f)) }));
    const labelStep = Math.max(1, Math.ceil(n / Math.max(1, Math.floor(innerW / 64))));

    const onMove = (e) => {
        if (!n || !innerW) return;
        const rect = e.currentTarget.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const ratio = (x - PAD.l) / innerW;
        setHover(Math.min(n - 1, Math.max(0, Math.round(ratio * (n - 1)))));
    };

    const hoverRow = hover != null ? rows[hover] : null;

    return (
        <div ref={wrapRef} className="relative w-full select-none" style={{ minHeight: H }}>
            {width > 0 && (
                <svg
                    width={width}
                    height={H}
                    className={`block overflow-visible ${hoverRow?.orders > 0 ? 'cursor-pointer' : 'cursor-default'}`}
                    onMouseMove={onMove}
                    onMouseLeave={() => setHover(null)}
                    onClick={() => hoverRow?.orders > 0 && onPick(hoverRow)}
                    role="img"
                    aria-label="Revenue chart"
                >
                    <defs>
                        <linearGradient id={gid} x1="0" x2="0" y1="0" y2="1">
                            <stop offset="0%" stopColor="#f59e0b" stopOpacity="0.35" />
                            <stop offset="100%" stopColor="#f59e0b" stopOpacity="0" />
                        </linearGradient>
                        <linearGradient id={`${gid}-line`} x1="0" x2="1" y1="0" y2="0">
                            <stop offset="0%" stopColor="#f97316" />
                            <stop offset="100%" stopColor="#0b2a5b" />
                        </linearGradient>
                    </defs>

                    {ticks.map((t, i) => (
                        <g key={i}>
                            <line
                                x1={PAD.l}
                                x2={width - PAD.r}
                                y1={t.y}
                                y2={t.y}
                                stroke="#e2e8f0"
                                strokeDasharray={i === ticks.length - 1 ? '0' : '4 4'}
                            />
                            <text x={PAD.l - 10} y={t.y + 4} textAnchor="end" className="fill-slate-400 text-[10px] font-semibold">
                                {t.label}
                            </text>
                        </g>
                    ))}

                    <g className={`transition-opacity duration-700 ${mounted ? 'opacity-100' : 'opacity-0'}`}>
                        {area && <path d={area} fill={`url(#${gid})`} />}
                        {line && (
                            <path
                                d={line}
                                fill="none"
                                stroke={`url(#${gid}-line)`}
                                strokeWidth="3"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                            />
                        )}
                    </g>

                    {hover != null && n > 0 && (
                        <g>
                            <line
                                x1={xAt(hover)}
                                x2={xAt(hover)}
                                y1={PAD.t}
                                y2={baseY}
                                stroke="#94a3b8"
                                strokeDasharray="3 3"
                            />
                            <circle
                                cx={xAt(hover)}
                                cy={yAt(rows[hover].revenue || 0)}
                                r="6"
                                fill="#ffffff"
                                stroke="#f97316"
                                strokeWidth="3"
                            />
                        </g>
                    )}

                    {rows.map((r, i) =>
                        i % labelStep === 0 || i === n - 1 ? (
                            <text
                                key={r.label}
                                x={xAt(i)}
                                y={H - 8}
                                textAnchor="middle"
                                className={`text-[10px] font-semibold ${hover === i ? 'fill-orange-600' : 'fill-slate-400'}`}
                            >
                                {fmtLabel(r.label, unit === 'month' ? 'month' : 'day')}
                            </text>
                        ) : null
                    )}
                </svg>
            )}

            {hoverRow && width > 0 && (
                <div
                    className="pointer-events-none absolute top-2 z-10 w-44 -translate-x-1/2 rounded-xl bg-slate-900 px-3 py-2 text-white shadow-xl"
                    style={{ left: Math.min(width - 90, Math.max(90, xAt(hover))) }}
                >
                    <p className="text-[11px] font-semibold text-slate-300">
                        {fmtLabel(hoverRow.label, unit === 'month' ? 'month' : 'day')}
                    </p>
                    <p className="text-sm font-extrabold">{inr(hoverRow.revenue || 0)}</p>
                    <p className="text-[11px] text-slate-300">
                        {hoverRow.orders} {hoverRow.orders === 1 ? 'order' : 'orders'} · {hoverRow.items || 0} items
                    </p>
                    {hoverRow.orders > 0 && <p className="mt-1 text-[10px] font-bold text-orange-300">Click to view orders</p>}
                </div>
            )}
        </div>
    );
}

function StatusDonut({ counts, total }) {
    const R = 52;
    const C = 2 * Math.PI * R;
    let offset = 0;
    const segs = ALL_STATUSES.map((s) => {
        const n = counts[s] || 0;
        const len = total ? (n / total) * C : 0;
        const seg = { s, n, len, offset };
        offset += len;
        return seg;
    });

    return (
        <div className="relative grid place-items-center">
            <svg viewBox="0 0 140 140" className="h-40 w-40 -rotate-90" aria-hidden="true">
                <circle cx="70" cy="70" r={R} fill="none" stroke="#f1f5f9" strokeWidth="14" />
                {segs
                    .filter((g) => g.n > 0)
                    .map((g) => (
                        <circle
                            key={g.s}
                            cx="70"
                            cy="70"
                            r={R}
                            fill="none"
                            stroke={STATUS_COLOR[g.s] || '#94a3b8'}
                            strokeWidth="14"
                            strokeDasharray={`${Math.max(0, g.len - 2)} ${C}`}
                            strokeDashoffset={-g.offset}
                            className="transition-all duration-700"
                        />
                    ))}
            </svg>
            <div className="pointer-events-none absolute text-center">
                <p className="text-2xl font-extrabold text-slate-900">{total}</p>
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Orders</p>
            </div>
        </div>
    );
}

function CategoryShareBar({ list }) {
    const totalSold = list.reduce((s, c) => s + (c.sold || 0), 0);
    if (!totalSold) return null;
    return (
        <div className="mb-5">
            <div className="flex h-3 w-full overflow-hidden rounded-full bg-slate-100">
                {list.map((c, i) => {
                    const share = ((c.sold || 0) / totalSold) * 100;
                    if (share <= 0) return null;
                    return (
                        <div
                            key={c._id}
                            title={`${c.name}: ${Math.round(share)}%`}
                            className="h-full transition-all duration-700 first:rounded-l-full last:rounded-r-full hover:brightness-110"
                            style={{ width: `${share}%`, background: CAT_COLORS[i % CAT_COLORS.length] }}
                        />
                    );
                })}
            </div>
            <p className="mt-2 text-[11px] text-slate-400">Share of units sold across categories</p>
        </div>
    );
}

function CategoryBars({ list }) {
    const maxSold = Math.max(1, ...list.map((c) => c.sold || 0));
    const totalSold = list.reduce((s, c) => s + (c.sold || 0), 0);

    return (
        <div className="space-y-1">
            {list.map((c, i) => {
                const color = CAT_COLORS[i % CAT_COLORS.length];
                const width = Math.max(4, Math.round(((c.sold || 0) / maxSold) * 100));
                const share = totalSold ? Math.round(((c.sold || 0) / totalSold) * 100) : 0;

                return (
                    <Link
                        key={c._id}
                        href={`/admin/products?category=${c._id}`}
                        className="group -mx-2.5 block rounded-xl px-2.5 py-2.5 transition-colors duration-200 hover:bg-slate-50"
                    >
                        <div className="mb-2 flex items-center justify-between gap-3">
                            <span className="flex min-w-0 items-center gap-2.5">
                                <span className="shrink-0 transition duration-200 group-hover:scale-110">
                                    <CategoryIcon c={c} size={28} />
                                </span>
                                <span className="truncate text-sm font-bold text-slate-800 group-hover:text-slate-950">
                                    {c.name}
                                </span>
                            </span>
                            <span className="flex shrink-0 items-center gap-2 text-xs">
                                {c.low > 0 && (
                                    <span className="rounded-md bg-rose-50 px-1.5 py-0.5 font-bold text-rose-700">
                                        {c.low} low
                                    </span>
                                )}
                                <span className="font-extrabold text-slate-900">{c.sold || 0} sold</span>
                                <span className="w-9 text-right font-semibold text-slate-400">{share}%</span>
                            </span>
                        </div>
                        <div className="h-2.5 overflow-hidden rounded-full bg-slate-100">
                            <div
                                className="h-full rounded-full transition-all duration-700 ease-out group-hover:brightness-110"
                                style={{ width: `${width}%`, background: `linear-gradient(90deg, ${color}, ${color}bb)` }}
                            />
                        </div>
                        <p className="mt-1.5 text-[11px] text-slate-400">
                            {c.products} products · {c.stock} in stock
                        </p>
                    </Link>
                );
            })}
        </div>
    );
}

function DaySaleModal({ dayData, onClose, onInspect }) {
    useEffect(() => {
        if (!dayData) return undefined;
        const onKey = (e) => e.key === 'Escape' && onClose();
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [dayData, onClose]);

    if (!dayData) return null;

    const { dateKey, dateObj, revenue = 0, orders = 0, items = 0, restocked = 0 } = dayData;
    const avgOrder = orders > 0 ? Math.round(revenue / orders) : 0;
    const prettyDate = dateObj.toLocaleDateString('en-IN', {
        weekday: 'long',
        day: '2-digit',
        month: 'long',
        year: 'numeric',
    });

    return (
        <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="day-sale-modal-title"
            onMouseDown={(e) => e.target === e.currentTarget && onClose()}
            className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/50 p-3 backdrop-blur-sm sm:items-center sm:p-5"
        >
            <div className="w-full max-w-md overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
                <div className="flex items-start justify-between gap-3 border-b border-slate-100 bg-gradient-to-r from-slate-50 to-blue-50/50 px-5 py-4">
                    <div>
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-100 px-2.5 py-0.5 text-[11px] font-bold text-blue-800">
                            <CalendarIcon size={12} />
                            <span>Daily Sales Snapshot</span>
                        </span>
                        <h3 id="day-sale-modal-title" className="mt-1.5 text-base font-extrabold text-slate-900 sm:text-lg">
                            {prettyDate}
                        </h3>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Close popup"
                        className="rounded-xl border border-slate-200 bg-white p-1.5 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 active:scale-95"
                    >
                        <X size={16} />
                    </button>
                </div>

                <div className="space-y-4 p-5">
                    <div className="rounded-2xl border border-emerald-200/70 bg-gradient-to-br from-emerald-50 to-teal-50 p-4">
                        <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">Total Revenue</p>
                        <p className="mt-1 text-3xl font-extrabold tracking-tight text-slate-900">{inr(revenue)}</p>
                        <p className="mt-1 text-xs font-medium text-emerald-800/80">
                            {orders > 0 ? `Average order value ${inr(avgOrder)}` : 'No sales recorded on this date'}
                        </p>
                    </div>

                    <div className="grid grid-cols-3 gap-2.5">
                        {[
                            { icon: ShoppingBag, color: 'text-blue-600', value: orders, label: 'Orders' },
                            { icon: Package, color: 'text-orange-600', value: items, label: 'Items sold' },
                            { icon: RotateCcw, color: 'text-indigo-600', value: restocked, label: 'Restocked' },
                        ].map(({ icon: Icon, color, value, label }) => (
                            <div key={label} className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 text-center">
                                <Icon size={16} className={`mx-auto ${color}`} />
                                <p className="mt-1.5 text-lg font-extrabold text-slate-900">{value}</p>
                                <p className="text-[11px] font-semibold text-slate-500">{label}</p>
                            </div>
                        ))}
                    </div>

                    <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
                        <button
                            type="button"
                            onClick={onClose}
                            className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-slate-700 transition hover:bg-slate-50 active:scale-95"
                        >
                            Close
                        </button>
                        <button
                            type="button"
                            onClick={() => onInspect(dateKey)}
                            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#0b2a5b] px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-blue-900 active:scale-95"
                        >
                            <span>View orders for {dateKey}</span>
                            <ExternalLink size={14} />
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default function Dashboard() {
    const router = useRouter();
    const [stats, setStats] = useState(null);
    const [dayRows, setDayRows] = useState([]);
    const [monthRows, setMonthRows] = useState([]);
    const [unit, setUnit] = useState('week');
    const [breakdownMode, setBreakdownMode] = useState('calendar');
    const [calMonth, setCalMonth] = useState(() => {
        const n = new Date();
        return new Date(n.getFullYear(), n.getMonth(), 1);
    });
    const [activeDayModal, setActiveDayModal] = useState(null);
    const [error, setError] = useState('');
    const [refreshing, setRefreshing] = useState(false);
    const [updated, setUpdated] = useState(null);
    const [now, setNow] = useState(null);

    // Client-only time, so the server render and the browser render never disagree.
    useEffect(() => {
        setNow(new Date());
        const t = setInterval(() => setNow(new Date()), 60000);
        return () => clearInterval(t);
    }, []);

    const loadStats = useCallback(async (quiet = false) => {
        if (!quiet) setRefreshing(true);
        try {
            setStats(await api('/admin/stats'));
            setUpdated(new Date());
            setError('');
        } catch (e) {
            if (!quiet) setError(e.message);
        } finally {
            setRefreshing(false);
        }
    }, []);

    const loadSales = useCallback(async () => {
        try {
            const [daily, monthly] = await Promise.all([
                api('/admin/sales?unit=day'),
                api('/admin/sales?unit=month'),
            ]);
            setDayRows(daily?.rows || []);
            setMonthRows(monthly?.rows || []);
        } catch {
            // Keep the existing chart data if a background refresh fails
        }
    }, []);

    useEffect(() => {
        loadStats();
        loadSales();
    }, [loadStats, loadSales]);

    useEffect(() => {
        const refresh = () => {
            loadStats(true);
            loadSales();
        };
        const t = setInterval(refresh, 30000);
        window.addEventListener('bt:admin-activity', refresh);
        return () => {
            clearInterval(t);
            window.removeEventListener('bt:admin-activity', refresh);
        };
    }, [loadStats, loadSales]);

    const restock = async (p) => {
        try {
            await api(`/admin/products/${p._id}/stock`, { method: 'PATCH', body: { add: 10 } });
            toast.success(`Added +10 stock to ${p.name}`);
            loadStats(true);
        } catch (e) {
            toast.error(e.message);
        }
    };

    const salesByDate = useMemo(() => {
        const map = {};
        dayRows.forEach((r) => {
            const key = toDateKey(r.label) || r.label;
            if (!key) return;
            const prev = map[key] || { dateKey: key, revenue: 0, orders: 0, items: 0, restocked: 0 };
            map[key] = {
                dateKey: key,
                revenue: prev.revenue + (r.revenue || 0),
                orders: prev.orders + (r.orders || 0),
                items: prev.items + (r.items || 0),
                restocked: prev.restocked + (r.restocked || 0),
            };
        });
        return map;
    }, [dayRows]);

    const rows = useMemo(() => {
        if (unit === 'week') return dayRows.slice(-7);
        if (unit === 'month') return monthRows.slice(-12);
        return dayRows;
    }, [unit, dayRows, monthRows]);

    const trend = useMemo(() => {
        const cur = dayRows.slice(-7);
        const prev = dayRows.slice(-14, -7);
        const s = (list, k) => list.reduce((a, r) => a + (r[k] || 0), 0);
        return {
            revenue: pct(s(cur, 'revenue'), s(prev, 'revenue')),
            orders: pct(s(cur, 'orders'), s(prev, 'orders')),
        };
    }, [dayRows]);

    const revSpark = useMemo(() => dayRows.slice(-14).map((r) => r.revenue || 0), [dayRows]);
    const ordSpark = useMemo(() => dayRows.slice(-14).map((r) => r.orders || 0), [dayRows]);

    const calendarDays = useMemo(() => {
        const year = calMonth.getFullYear();
        const month = calMonth.getMonth();
        const firstDayOfWeek = new Date(year, month, 1).getDay();
        const daysInMonth = new Date(year, month + 1, 0).getDate();
        const todayKey = now ? toDateKey(now) : '';

        const cells = [];
        for (let i = 0; i < firstDayOfWeek; i += 1) cells.push({ empty: true, key: `empty-${i}` });

        for (let day = 1; day <= daysInMonth; day += 1) {
            const dt = new Date(year, month, day);
            const dateKey = toDateKey(dt);
            const info = salesByDate[dateKey] || { dateKey, revenue: 0, orders: 0, items: 0, restocked: 0 };
            cells.push({ empty: false, day, dateObj: dt, dateKey, isToday: dateKey === todayKey, ...info });
        }
        return cells;
    }, [calMonth, salesByDate, now]);

    const calMonthSummary = useMemo(() => {
        const prefix = `${calMonth.getFullYear()}-${String(calMonth.getMonth() + 1).padStart(2, '0')}`;
        return Object.values(salesByDate)
            .filter((d) => d.dateKey.startsWith(prefix))
            .reduce(
                (acc, d) => ({
                    revenue: acc.revenue + (d.revenue || 0),
                    orders: acc.orders + (d.orders || 0),
                }),
                { revenue: 0, orders: 0 }
            );
    }, [calMonth, salesByDate]);

    if (error && !stats) {
        return (
            <div className="grid place-items-center rounded-2xl border border-dashed border-slate-300 bg-white py-20 text-center">
                <div className="px-4">
                    <AlertTriangle className="mx-auto h-10 w-10 text-rose-500" />
                    <p className="mt-3 text-base font-bold text-slate-900">Unable to load dashboard</p>
                    <p className="mt-1 text-sm text-slate-500">{error}</p>
                    <button
                        type="button"
                        onClick={() => loadStats()}
                        className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#0b2a5b] px-4 py-2 text-sm font-bold text-white transition hover:bg-blue-900 active:scale-95"
                    >
                        <RefreshCw size={15} />
                        <span>Retry</span>
                    </button>
                </div>
            </div>
        );
    }

    if (!stats) {
        return (
            <div className="space-y-5">
                <div className="h-16 animate-pulse rounded-2xl bg-slate-200/70" />
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    {[1, 2, 3, 4].map((i) => (
                        <div key={i} className="h-36 animate-pulse rounded-2xl bg-slate-200/70" />
                    ))}
                </div>
                <div className="h-96 animate-pulse rounded-2xl bg-slate-200/70" />
            </div>
        );
    }

    const hour = now ? now.getHours() : 12;
    const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
    const todayLabel = now
        ? now.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
        : '';

    const sc = stats.statusCounts || {};
    const statusTotal = ALL_STATUSES.reduce((s, k) => s + (sc[k] || 0), 0);
    const avg = stats.totalOrders > 0 ? Math.round(stats.totalRevenue / stats.totalOrders) : 0;
    const periodRevenue = rows.reduce((a, r) => a + (r.revenue || 0), 0);
    const periodOrders = rows.reduce((a, r) => a + (r.orders || 0), 0);

    const periodTitle =
        unit === 'week' ? 'Revenue · Last 7 days' : unit === 'day' ? 'Revenue · Last 30 days' : 'Revenue · Last 12 months';

    const drill = (r) => (unit === 'month' ? `/admin/orders?month=${r.label}` : `/admin/orders?date=${r.label}`);

    const sortedCategories = [...(stats.categoryStats || [])].sort((a, b) => (b.sold || 0) - (a.sold || 0));

    return (
        <div className="space-y-5">
            {/* Header */}
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200/80 bg-white px-5 py-4 shadow-sm">
                <div>
                    <div className="flex items-center gap-2">
                        <Sparkles size={16} className="text-amber-500" />
                        <h1 className="text-lg font-extrabold tracking-tight text-slate-900 sm:text-xl">
                            {greeting}, Admin
                        </h1>
                    </div>
                    <p className="mt-0.5 text-xs font-medium text-slate-400">
                        {todayLabel}
                        {updated &&
                            ` · Updated ${updated.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}`}
                    </p>
                </div>

                <div className="flex items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1.5 text-[11px] font-bold text-emerald-700 ring-1 ring-emerald-200">
                        <span className="relative flex h-2 w-2">
                            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                            <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
                        </span>
                        Live · 30s
                    </span>
                    <button
                        type="button"
                        onClick={() => {
                            loadStats();
                            loadSales();
                        }}
                        className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 shadow-sm transition hover:-translate-y-0.5 hover:border-slate-300 hover:bg-slate-50 hover:shadow active:scale-95"
                    >
                        <RefreshCw size={14} className={refreshing ? 'animate-spin text-blue-600' : ''} />
                        <span>Refresh</span>
                    </button>
                </div>
            </div>

            {/* KPI cards */}
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <KpiCard
                    href="/admin/orders?status=counted"
                    title="Total Revenue"
                    value={inr(stats.totalRevenue)}
                    hint={`Avg ${inr(avg)} · Today ${inr(stats.today?.revenue || 0)}`}
                    icon={IndianRupee}
                    tone="emerald"
                    spark={revSpark}
                    delta={trend.revenue}
                />
                <KpiCard
                    href="/admin/orders"
                    title="Total Orders"
                    value={stats.totalOrders}
                    hint={`${stats.today?.orders || 0} today · ${stats.month?.orders || 0} this month`}
                    icon={ShoppingBag}
                    tone="blue"
                    spark={ordSpark}
                    delta={trend.orders}
                />
                <KpiCard
                    href="/admin/orders?status=pending"
                    title="Pending Orders"
                    value={stats.pending}
                    hint={stats.pending === 0 ? 'All orders up to date' : 'Placed & processing'}
                    icon={Clock}
                    tone="orange"
                />
                <KpiCard
                    href="/admin/users?role=user"
                    title="Customers"
                    value={stats.customers}
                    hint={`+${stats.customersToday || 0} today · ${stats.products} products`}
                    icon={Users}
                    tone="indigo"
                />
            </div>

            {/* Revenue chart + status donut */}
            <div className="grid gap-5 lg:grid-cols-12">
                <Card className="lg:col-span-8">
                    <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
                        <div>
                            <h2 className="text-base font-extrabold text-slate-900">{periodTitle}</h2>
                            <p className="mt-0.5 text-xs text-slate-400">
                                <span className="font-bold text-emerald-700">{inr(periodRevenue)}</span> from {periodOrders}{' '}
                                {periodOrders === 1 ? 'order' : 'orders'} · Hover to inspect, click to open orders
                            </p>
                        </div>

                        <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1 text-xs font-bold">
                            {[
                                ['week', 'Weekly'],
                                ['day', 'Daily'],
                                ['month', 'Monthly'],
                            ].map(([v, l]) => (
                                <button
                                    key={v}
                                    type="button"
                                    onClick={() => setUnit(v)}
                                    className={`rounded-lg px-3.5 py-1.5 transition-all duration-200 active:scale-95 ${unit === v
                                        ? 'bg-[#0b2a5b] text-white shadow-sm'
                                        : 'text-slate-600 hover:bg-white hover:text-slate-900'
                                        }`}
                                >
                                    {l}
                                </button>
                            ))}
                        </div>
                    </div>

                    {rows.length === 0 ? (
                        <p className="grid h-64 place-items-center text-sm text-slate-400">No sales data yet</p>
                    ) : (
                        <RevenueChart key={unit} rows={rows} unit={unit} onPick={(r) => router.push(drill(r))} />
                    )}
                </Card>

                <Card className="flex flex-col lg:col-span-4">
                    <div className="mb-4">
                        <h2 className="text-base font-extrabold text-slate-900">Order Status</h2>
                        <p className="mt-0.5 text-xs text-slate-400">Click a status to open those orders</p>
                    </div>

                    <div className="flex justify-center py-2">
                        <StatusDonut counts={sc} total={statusTotal} />
                    </div>

                    <div className="mt-3 space-y-0.5">
                        {ALL_STATUSES.map((s) => {
                            const n = sc[s] || 0;
                            const p = statusTotal ? Math.round((n / statusTotal) * 100) : 0;
                            return (
                                <Link
                                    key={s}
                                    href={`/admin/orders?status=${encodeURIComponent(s)}`}
                                    className="group flex items-center justify-between gap-3 rounded-xl px-2.5 py-2 transition-colors duration-200 hover:bg-slate-50"
                                >
                                    <span className="flex min-w-0 items-center gap-2.5 text-sm font-semibold text-slate-700">
                                        <span
                                            className="h-2.5 w-2.5 shrink-0 rounded-full"
                                            style={{ background: STATUS_COLOR[s] || '#94a3b8' }}
                                        />
                                        <span className="truncate">{STATUS_LABEL[s] || s}</span>
                                    </span>
                                    <span className="flex items-center gap-2 text-xs">
                                        <span className="font-extrabold text-slate-900">{n}</span>
                                        <span className="w-9 text-right font-semibold text-slate-400">{p}%</span>
                                        <ChevronRight
                                            size={14}
                                            className="text-slate-300 transition duration-200 group-hover:translate-x-0.5 group-hover:text-slate-600"
                                        />
                                    </span>
                                </Link>
                            );
                        })}
                    </div>

                    <div className="mt-auto flex items-center justify-between border-t border-slate-100 pt-3 text-xs">
                        <span className="font-medium text-slate-500">This month&apos;s revenue</span>
                        <b className="text-sm font-extrabold text-slate-900">{inr(stats.month?.revenue || 0)}</b>
                    </div>
                </Card>
            </div>

            {/* Categories chart + low stock / top selling */}
            <div className="grid gap-5 lg:grid-cols-12">
                <Card className="lg:col-span-7">
                    <div className="mb-4 flex items-center justify-between gap-3">
                        <div>
                            <h2 className="text-base font-extrabold text-slate-900">Categories &amp; Sales</h2>
                            <p className="mt-0.5 text-xs text-slate-400">Units sold per category · click to open its products</p>
                        </div>
                        <Link href="/admin/categories" className="text-xs font-bold text-blue-600 transition hover:text-blue-800 hover:underline">
                            Manage
                        </Link>
                    </div>

                    {sortedCategories.length === 0 ? (
                        <p className="py-10 text-center text-sm text-slate-400">No categories created yet</p>
                    ) : (
                        <>
                            <CategoryShareBar list={sortedCategories} />
                            <CategoryBars list={sortedCategories} />
                        </>
                    )}
                </Card>

                <div className="space-y-5 lg:col-span-5">
                    <Card>
                        <div className="mb-3 flex items-center justify-between">
                            <h2 className="flex items-center gap-2 text-base font-extrabold text-rose-600">
                                <AlertTriangle size={17} />
                                <span>Low Stock (≤ 5)</span>
                            </h2>
                            <Link href="/admin/products?stock=low" className="text-xs font-bold text-blue-600 hover:underline">
                                {stats.lowStockCount > 0 ? `View all (${stats.lowStockCount})` : 'Manage'}
                            </Link>
                        </div>

                        {stats.lowStock.length === 0 ? (
                            <p className="flex items-center justify-center gap-1.5 py-6 text-sm font-semibold text-emerald-600">
                                <CheckCircle2 size={16} />
                                <span>All products are well stocked</span>
                            </p>
                        ) : (
                            <div className="divide-y divide-slate-100">
                                {stats.lowStock.map((p) => (
                                    <div key={p._id} className="flex items-center justify-between gap-2 py-2.5 text-sm">
                                        <Link
                                            href={`/admin/products?search=${encodeURIComponent(p.name)}`}
                                            className="line-clamp-1 flex-1 font-medium text-slate-700 transition hover:text-blue-700 hover:underline"
                                        >
                                            {p.name}
                                        </Link>
                                        <span
                                            className={`shrink-0 rounded-md px-2 py-0.5 text-xs font-extrabold ${p.stock === 0 ? 'bg-rose-100 text-rose-700' : 'bg-amber-100 text-amber-700'
                                                }`}
                                        >
                                            {p.stock === 0 ? 'Out' : `${p.stock} left`}
                                        </span>
                                        <button
                                            type="button"
                                            onClick={() => restock(p)}
                                            title="Add 10 units to stock"
                                            className="shrink-0 rounded-md border border-blue-200 px-2 py-0.5 text-xs font-bold text-blue-700 transition hover:bg-blue-700 hover:text-white active:scale-95"
                                        >
                                            +10
                                        </button>
                                    </div>
                                ))}
                            </div>
                        )}
                    </Card>

                    <Card>
                        <h2 className="mb-3 text-base font-extrabold text-slate-900">Top Selling</h2>
                        {stats.top.length === 0 ? (
                            <p className="py-6 text-center text-sm text-slate-400">No sales data recorded yet</p>
                        ) : (
                            <div className="divide-y divide-slate-100">
                                {stats.top.map((p, i) => (
                                    <Link
                                        key={p._id}
                                        href={`/admin/products?search=${encodeURIComponent(p.name)}`}
                                        className="group -mx-2 flex items-center justify-between gap-3 rounded-xl px-2 py-2.5 transition-colors duration-200 hover:bg-slate-50"
                                    >
                                        <div className="flex min-w-0 items-center gap-3">
                                            <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-slate-100 text-[11px] font-extrabold text-slate-500 group-hover:bg-[#0b2a5b] group-hover:text-white">
                                                {i + 1}
                                            </span>
                                            <div className="h-10 w-10 shrink-0 overflow-hidden rounded-lg border border-slate-200/80 bg-slate-50">
                                                {p.images?.[0] ? (
                                                    <img src={cld(p.images[0], 100)} alt={p.name} className="h-full w-full object-cover" />
                                                ) : (
                                                    <div className="grid h-full place-items-center text-[10px] text-slate-400">Img</div>
                                                )}
                                            </div>
                                            <div className="min-w-0">
                                                <p className="truncate text-sm font-bold text-slate-900">{p.name}</p>
                                                <p className="text-xs text-slate-400">{p.sold || 0} sold</p>
                                            </div>
                                        </div>
                                        <div className="flex shrink-0 items-center gap-2">
                                            <span className="text-sm font-extrabold text-slate-900">
                                                {inr((p.price || 0) * (p.sold || 0))}
                                            </span>
                                            <ChevronRight size={14} className="text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-slate-600" />
                                        </div>
                                    </Link>
                                ))}
                            </div>
                        )}
                    </Card>
                </div>
            </div>

            {/* Recent orders with totals + new customers */}
            <div className="grid gap-5 lg:grid-cols-12">
                <Card className="lg:col-span-7">
                    <div className="mb-3 flex items-center justify-between">
                        <div>
                            <h2 className="text-base font-extrabold text-slate-900">Recent Orders</h2>
                            <p className="mt-0.5 text-xs text-slate-400">Order total and payment status for each order</p>
                        </div>
                        <Link
                            href="/admin/orders"
                            className="inline-flex items-center gap-1 text-xs font-bold text-blue-600 transition hover:text-blue-800"
                        >
                            <span>View all</span>
                            <ExternalLink size={12} />
                        </Link>
                    </div>

                    {stats.recent.length === 0 ? (
                        <p className="py-8 text-center text-sm text-slate-400">No orders placed yet</p>
                    ) : (
                        <div className="divide-y divide-slate-100">
                            {stats.recent.map((o) => {
                                const chip = payChip(o);
                                const itemCount = (o.items || []).reduce((s, i) => s + (i.qty || 1), 0);
                                return (
                                    <Link
                                        key={o._id}
                                        href={`/admin/orders/${o._id}`}
                                        className="group -mx-2 flex items-center justify-between gap-3 rounded-xl px-2 py-3 transition-colors duration-200 hover:bg-slate-50"
                                    >
                                        <div className="flex min-w-0 items-center gap-3">
                                            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-gradient-to-br from-orange-500 to-amber-400 text-sm font-bold text-white shadow-sm transition group-hover:scale-105">
                                                {(o.user?.name || 'C')[0].toUpperCase()}
                                            </span>
                                            <div className="min-w-0">
                                                <p className="truncate text-sm font-bold text-slate-900">
                                                    {o.user?.name || 'Customer'}{' '}
                                                    <span className="font-mono text-xs font-normal text-slate-400">· {shortId(o._id)}</span>
                                                </p>
                                                <p className="text-xs text-slate-400">
                                                    {dateTime(o.createdAt)} · {itemCount} {itemCount === 1 ? 'item' : 'items'}
                                                </p>
                                                <div className="mt-1 flex flex-wrap items-center gap-1.5">
                                                    <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ring-1 ${chip.cls}`}>
                                                        {chip.label}
                                                    </span>
                                                    <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${STATUS_PILL[o.status] || 'bg-slate-100 text-slate-600'}`}>
                                                        {o.status}
                                                    </span>
                                                </div>
                                            </div>
                                        </div>
                                        <div className="flex shrink-0 items-center gap-2">
                                            <div className="text-right">
                                                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Total</p>
                                                <p className="text-base font-extrabold text-slate-900">{inr(o.totalPrice)}</p>
                                            </div>
                                            <ChevronRight size={16} className="text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-slate-600" />
                                        </div>
                                    </Link>
                                );
                            })}
                        </div>
                    )}
                </Card>

                <Card className="lg:col-span-5">
                    <div className="mb-3 flex items-center justify-between">
                        <h2 className="text-base font-extrabold text-slate-900">New Customers</h2>
                        <Link href="/admin/users" className="inline-flex items-center gap-1 text-xs font-bold text-blue-600 transition hover:text-blue-800">
                            <span>View all</span>
                            <ExternalLink size={12} />
                        </Link>
                    </div>

                    {stats.recentUsers.length === 0 ? (
                        <p className="py-8 text-center text-sm text-slate-400">No customers registered yet</p>
                    ) : (
                        <div className="divide-y divide-slate-100">
                            {stats.recentUsers.map((u) => (
                                <Link
                                    key={u._id}
                                    href={`/admin/users/${u._id}`}
                                    className="group -mx-2 flex items-center justify-between gap-3 rounded-xl px-2 py-2.5 transition-colors duration-200 hover:bg-slate-50"
                                >
                                    <div className="flex min-w-0 items-center gap-3">
                                        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-gradient-to-br from-indigo-500 to-violet-500 text-sm font-bold text-white shadow-sm transition group-hover:scale-105">
                                            {u.name[0].toUpperCase()}
                                        </span>
                                        <div className="min-w-0">
                                            <p className="truncate text-sm font-bold text-slate-900">{u.name}</p>
                                            <p className="truncate text-xs text-slate-400">{u.email}</p>
                                        </div>
                                    </div>
                                    <div className="shrink-0 text-right text-[11px] text-slate-400">
                                        <p>Joined {ago(u.createdAt)}</p>
                                        <p>Seen {ago(u.lastLoginAt)}</p>
                                    </div>
                                </Link>
                            ))}
                        </div>
                    )}
                </Card>
            </div>

            <MessagesCard />

            {/* Sales breakdown: calendar and table */}
            <Card>
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <h2 className="text-base font-extrabold text-slate-900">Sales Breakdown</h2>
                        <p className="mt-0.5 text-xs text-slate-400">
                            {breakdownMode === 'calendar'
                                ? 'Click any date to see that day’s sales'
                                : 'Click a row with orders to open them'}
                        </p>
                    </div>

                    <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1 text-xs font-bold">
                        {[
                            ['calendar', 'Calendar', CalendarIcon],
                            ['table', 'Table', TableIcon],
                        ].map(([mode, label, Icon]) => (
                            <button
                                key={mode}
                                type="button"
                                onClick={() => setBreakdownMode(mode)}
                                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 transition-all duration-200 active:scale-95 ${breakdownMode === mode
                                    ? 'bg-[#0b2a5b] text-white shadow-sm'
                                    : 'text-slate-600 hover:bg-white hover:text-slate-900'
                                    }`}
                            >
                                <Icon size={13} />
                                <span>{label}</span>
                            </button>
                        ))}
                    </div>
                </div>

                {breakdownMode === 'calendar' ? (
                    <div className="space-y-4">
                        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-slate-50/70 px-3.5 py-2.5">
                            <div className="flex items-center gap-2">
                                <button
                                    type="button"
                                    onClick={() => setCalMonth((d) => new Date(d.getFullYear(), d.getMonth() - 1, 1))}
                                    aria-label="Previous month"
                                    className="grid h-8 w-8 place-items-center rounded-lg border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-100 active:scale-95"
                                >
                                    <ChevronLeft size={15} />
                                </button>
                                <span className="min-w-[9rem] text-center text-sm font-extrabold text-slate-900">
                                    {calMonth.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}
                                </span>
                                <button
                                    type="button"
                                    onClick={() => setCalMonth((d) => new Date(d.getFullYear(), d.getMonth() + 1, 1))}
                                    aria-label="Next month"
                                    className="grid h-8 w-8 place-items-center rounded-lg border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-100 active:scale-95"
                                >
                                    <ChevronRight size={15} />
                                </button>
                            </div>

                            <div className="flex flex-wrap items-center gap-4 text-xs font-semibold text-slate-500">
                                <span>
                                    Orders: <strong className="text-slate-900">{calMonthSummary.orders}</strong>
                                </span>
                                <span>
                                    Sales: <strong className="text-emerald-700">{inr(calMonthSummary.revenue)}</strong>
                                </span>
                            </div>
                        </div>

                        <div className="overflow-x-auto pb-1">
                            <div className="min-w-[560px]">
                                <div className="mb-2 grid grid-cols-7 gap-1.5 text-center text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
                                    {WEEKDAYS.map((w) => (
                                        <div key={w} className="py-1">
                                            {w}
                                        </div>
                                    ))}
                                </div>

                                <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
                                    {calendarDays.map((cell) => {
                                        if (cell.empty) {
                                            return <div key={cell.key} className="min-h-[4.5rem] rounded-xl bg-slate-50/40 sm:min-h-[5.25rem]" />;
                                        }
                                        const hasSales = cell.orders > 0 || cell.revenue > 0;
                                        return (
                                            <button
                                                key={cell.dateKey}
                                                type="button"
                                                onClick={() => setActiveDayModal(cell)}
                                                className={`group flex min-h-[4.5rem] flex-col justify-between rounded-xl border p-2 text-left transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md active:scale-95 sm:min-h-[5.25rem] sm:p-2.5 ${hasSales
                                                    ? 'border-emerald-200/90 bg-emerald-50/50 hover:border-emerald-400 hover:bg-emerald-50'
                                                    : 'border-slate-200/70 bg-white hover:border-blue-300 hover:bg-blue-50/40'
                                                    }`}
                                            >
                                                <div className="flex items-center justify-between gap-1">
                                                    <span
                                                        className={`grid h-6 w-6 place-items-center rounded-full text-xs font-extrabold ${cell.isToday ? 'bg-[#0b2a5b] text-white' : hasSales ? 'text-slate-900' : 'text-slate-600'
                                                            }`}
                                                    >
                                                        {cell.day}
                                                    </span>
                                                    {cell.orders > 0 && (
                                                        <span className="rounded-full bg-orange-100 px-1.5 py-0.5 text-[10px] font-extrabold text-orange-700">
                                                            {cell.orders} {cell.orders === 1 ? 'ord' : 'ords'}
                                                        </span>
                                                    )}
                                                </div>
                                                <div className="truncate">
                                                    {cell.revenue > 0 ? (
                                                        <span className="text-xs font-extrabold text-emerald-700 sm:text-[13px]">{inr(cell.revenue)}</span>
                                                    ) : (
                                                        <span className="text-[11px] font-medium text-slate-300">—</span>
                                                    )}
                                                </div>
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>
                        </div>
                    </div>
                ) : (
                    <div className="max-h-80 overflow-auto rounded-xl border border-slate-200/80">
                        <table className="w-full min-w-[520px] text-sm">
                            <thead className="sticky top-0 z-10 bg-slate-50 text-left text-[11px] font-bold uppercase tracking-wider text-slate-500">
                                <tr>
                                    <th className="p-3">{unit === 'month' ? 'Month' : 'Date'}</th>
                                    <th className="p-3">Orders</th>
                                    <th className="p-3">Items</th>
                                    <th className="p-3">Restocked</th>
                                    <th className="p-3 text-right">Revenue</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 bg-white">
                                {[...rows].reverse().map((r) => (
                                    <tr
                                        key={r.label}
                                        onClick={() => r.orders > 0 && router.push(drill(r))}
                                        className={`transition-colors duration-150 ${r.orders > 0 ? 'cursor-pointer hover:bg-blue-50/60' : 'text-slate-400'}`}
                                    >
                                        <td className="p-3 font-semibold">{fmtLabel(r.label, unit === 'month' ? 'month' : 'day')}</td>
                                        <td className="p-3">{r.orders}</td>
                                        <td className="p-3">{r.items}</td>
                                        <td className="p-3">{r.restocked || 0}</td>
                                        <td className="p-3 text-right font-extrabold text-slate-900">{inr(r.revenue)}</td>
                                    </tr>
                                ))}
                            </tbody>
                            <tfoot className="border-t-2 border-slate-200 bg-slate-50 font-extrabold text-slate-900">
                                <tr>
                                    <td className="p-3">Total</td>
                                    <td className="p-3">{periodOrders}</td>
                                    <td className="p-3">{rows.reduce((a, r) => a + (r.items || 0), 0)}</td>
                                    <td className="p-3">{rows.reduce((a, r) => a + (r.restocked || 0), 0)}</td>
                                    <td className="p-3 text-right">{inr(periodRevenue)}</td>
                                </tr>
                            </tfoot>
                        </table>
                    </div>
                )}
            </Card>

            <DaySaleModal
                dayData={activeDayModal}
                onClose={() => setActiveDayModal(null)}
                onInspect={(dateKey) => {
                    setActiveDayModal(null);
                    router.push(`/admin/orders?date=${dateKey}`);
                }}
            />
        </div>
    );
}