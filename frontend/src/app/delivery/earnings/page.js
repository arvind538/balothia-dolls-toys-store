'use client';

import { useCallback, useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import {
    Wallet,
    TrendingUp,
    Gift,
    Clock,
    RefreshCw,
    ArrowLeft,
    Coins,
    CheckCircle2,
    IndianRupee,
    ChevronRight,
    MapPin,
    PackageCheck,
} from 'lucide-react';
import Link from 'next/link';
import { api, inr } from '@/lib/api';
import { toPoint, fmtKm } from '@/lib/geo';
import Modal from '@/components/Modal';

const MapInner = dynamic(() => import('@/components/MapInner'), {
    ssr: false,
    loading: () => <div className="grid h-full place-items-center text-xs font-medium text-slate-400">Loading map…</div>,
});

const fmtDateTime = (d) =>
    d ? new Date(d).toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—';
const fmtDay = (d) => (d ? new Date(d).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' }) : '—');
const orderCode = (id) => (id ? `#${String(id).slice(-6).toUpperCase()}` : '—');
const sumBy = (list, key) => list.reduce((s, i) => s + Number(i?.[key] || 0), 0);

/* ---------------- Small pieces ---------------- */

function Section({ title, empty, children }) {
    return (
        <div>
            <p className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-500">{title}</p>
            <div className="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200">
                {empty ? <p className="px-4 py-8 text-center text-sm text-slate-400">{empty}</p> : children}
            </div>
        </div>
    );
}

function MiniStat({ label, value, tone = 'slate' }) {
    const tones = {
        slate: 'border-slate-200 bg-slate-50',
        blue: 'border-blue-200 bg-blue-50',
        emerald: 'border-emerald-200 bg-emerald-50',
    };
    return (
        <div className={`rounded-xl border p-3 ${tones[tone]}`}>
            <p className="text-[10px] font-bold uppercase tracking-wide text-slate-500">{label}</p>
            <p className="mt-1 text-base font-black text-slate-900 sm:text-lg">{value}</p>
        </div>
    );
}

function Row({ label, value, strong = false }) {
    return (
        <div className="flex items-center justify-between gap-3 py-2.5 text-sm">
            <span className="text-slate-500">{label}</span>
            <span className={strong ? 'font-extrabold text-emerald-700' : 'font-semibold text-slate-800'}>{value}</span>
        </div>
    );
}

function DeliveryRow({ item, onClick }) {
    return (
        <button
            type="button"
            onClick={onClick}
            className="flex w-full items-center justify-between gap-3 px-3.5 py-3 text-left transition hover:bg-slate-50 active:scale-[0.99]"
        >
            <div className="flex min-w-0 items-center gap-3">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-emerald-50 text-emerald-700">
                    <CheckCircle2 size={17} />
                </span>
                <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-slate-900">
                        Order {orderCode(item.orderId)} · {item.customer || 'Customer'}
                    </p>
                    <p className="truncate text-xs text-slate-500">
                        {fmtDateTime(item.at)} · {fmtKm(item.distanceKm)}
                    </p>
                </div>
            </div>
            <div className="flex shrink-0 items-center gap-2">
                <span className="text-sm font-extrabold text-emerald-700">+{inr(item.earning)}</span>
                <ChevronRight size={16} className="text-slate-300" />
            </div>
        </button>
    );
}

function StatCard({ icon: Icon, label, badge, value, sub, valueCls = 'text-slate-900', onClick }) {
    return (
        <button
            type="button"
            onClick={onClick}
            className="group rounded-2xl border border-slate-200/90 bg-white p-4 text-left shadow-2xs transition hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-md active:scale-[0.99] sm:p-5"
        >
            <div className="flex items-center justify-between text-xs font-bold text-slate-500">
                <span className="inline-flex items-center gap-1.5">
                    <Icon size={15} className="text-blue-600" />
                    {label}
                </span>
                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-extrabold text-slate-600 transition group-hover:bg-blue-50 group-hover:text-blue-700">
                    {badge}
                </span>
            </div>
            <p className={`mt-2.5 text-2xl font-black tracking-tight ${valueCls}`}>{value}</p>
            <p className="mt-1 flex items-center justify-between text-xs text-slate-500">
                <span>{sub}</span>
                <ChevronRight size={14} className="text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-blue-600" />
            </p>
        </button>
    );
}

/* ---------------- Popup bodies ---------------- */

function TodayBody({ d, onOpen }) {
    const today = d.today || { orders: 0, deliveryEarning: 0, bonus: 0, total: 0 };
    const list = d.todayDeliveries || [];
    const tiers = d.tiers || [];
    const top = tiers[tiers.length - 1]?.orders || 16;
    const pct = Math.min(100, Math.round(((today.orders || 0) / top) * 100));

    return (
        <div className="space-y-4">
            <div className="grid grid-cols-3 gap-2.5">
                <MiniStat label="Deliveries" value={today.orders || 0} />
                <MiniStat label="Delivery pay" value={inr(today.deliveryEarning || 0)} />
                <MiniStat label="Bonus" value={inr(today.bonus || 0)} tone="emerald" />
            </div>

            <div>
                <div className="mb-1.5 flex items-center justify-between text-xs font-semibold text-slate-500">
                    <span>Progress to the top bonus</span>
                    <span>
                        {today.orders || 0} / {top}
                    </span>
                </div>
                <div className="h-2.5 overflow-hidden rounded-full bg-slate-100">
                    <div className="h-full rounded-full bg-gradient-to-r from-amber-400 to-emerald-500 transition-all duration-500" style={{ width: `${pct}%` }} />
                </div>
            </div>

            <Section title="Today's deliveries" empty={list.length === 0 ? 'No deliveries completed today yet' : null}>
                {list.map((it) => (
                    <DeliveryRow key={it._id} item={it} onClick={() => onOpen(it)} />
                ))}
            </Section>

            <p className="text-center text-xs text-slate-500">
                Total today: <b className="text-slate-800">{inr(today.total || 0)}</b> (delivery pay + bonus)
            </p>
        </div>
    );
}

function WeekBody({ d, onOpen }) {
    const week = d.week || { orders: 0, earning: 0 };
    const list = d.weekDeliveries || [];
    const groups = [];
    const index = {};
    list.forEach((it) => {
        const key = fmtDay(it.at);
        if (!index[key]) {
            index[key] = { key, items: [], total: 0 };
            groups.push(index[key]);
        }
        index[key].items.push(it);
        index[key].total += Number(it.earning || 0);
    });

    return (
        <div className="space-y-4">
            <div className="grid grid-cols-2 gap-2.5">
                <MiniStat label="Deliveries" value={week.orders || 0} />
                <MiniStat label="Earned" value={inr(week.earning || 0)} tone="blue" />
            </div>

            {groups.length === 0 && <Section title="Days" empty="No deliveries this week yet" />}

            {groups.map((g) => (
                <Section key={g.key} title={`${g.key} · ${g.items.length} · ${inr(g.total)}`}>
                    {g.items.map((it) => (
                        <DeliveryRow key={it._id} item={it} onClick={() => onOpen(it)} />
                    ))}
                </Section>
            ))}
        </div>
    );
}

function AvgBody({ d, onOpen }) {
    const list = d.deliveries || d.recentDeliveries || [];
    const total = sumBy(list, 'earning');
    const avg = list.length ? Math.round(total / list.length) : 0;
    const rates = d.rates || { basePay: 0, freeKm: 0, perExtraKm: 0 };

    return (
        <div className="space-y-4">
            <div className="rounded-2xl bg-amber-50 p-5 text-center">
                <p className="text-xs font-semibold text-amber-700">Average per delivery</p>
                <p className="mt-1 text-3xl font-black text-amber-900">{inr(avg)}</p>
                <p className="mt-1 text-xs text-slate-600">
                    {inr(total)} ÷ {list.length} deliveries
                </p>
            </div>

            <p className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs leading-relaxed text-slate-600">
                Each delivery pays a base of <b>{inr(rates.basePay)}</b>, plus <b>{inr(rates.perExtraKm)}</b> for every km beyond the free{' '}
                <b>{rates.freeKm} km</b>. The average is the total of your recent deliveries divided by their count.
            </p>

            <Section title="Latest deliveries" empty={list.length === 0 ? 'No deliveries yet' : null}>
                {list.slice(0, 10).map((it) => (
                    <DeliveryRow key={it._id} item={it} onClick={() => onOpen(it)} />
                ))}
            </Section>
        </div>
    );
}

function PendingBody({ d }) {
    const salary = d.salaryEarnedThisMonth || 0;
    const delivery = d.deliveryEarnings || 0;
    const paid = d.totalPaid || 0;
    const pending = d.pendingPayout || 0;

    return (
        <div className="space-y-4">
            <div className="rounded-2xl bg-indigo-50 p-5 text-center">
                <p className="text-xs font-semibold text-indigo-700">Pending with admin</p>
                <p className="mt-1 text-4xl font-black text-indigo-800">{inr(pending)}</p>
            </div>

            <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 px-4">
                {d.monthlySalary > 0 && <Row label="Salary earned this month (prorated)" value={inr(salary)} />}
                <Row label="Delivery earnings (all time)" value={inr(delivery)} />
                <Row label="Already paid by admin" value={`− ${inr(paid)}`} />
                <Row label="Pending" value={inr(pending)} strong />
            </div>

            <p className="text-xs text-slate-500">
                Settled periodically by the admin, in cash or UPI. Each payout you receive reduces this amount.
            </p>
        </div>
    );
}

function SalaryBody({ d }) {
    const salary = d.monthlySalary || 0;
    const daysInMonth = d.daysInMonth || 30;
    const daysElapsed = d.daysElapsed || 0;
    const perDay = Math.round(salary / daysInMonth);
    const earned = d.salaryEarnedThisMonth || 0;
    const remaining = Math.max(0, salary - earned);
    const pct = Math.min(100, Math.round((daysElapsed / daysInMonth) * 100));

    return (
        <div className="space-y-4">
            <div className="rounded-2xl bg-blue-50 p-5 text-center">
                <p className="text-xs font-semibold text-blue-700">Fixed monthly salary</p>
                <p className="mt-1 text-3xl font-black text-blue-900">
                    {inr(salary)}
                    <span className="text-sm font-semibold text-blue-600">/month</span>
                </p>
            </div>

            <div>
                <div className="mb-1.5 flex items-center justify-between text-xs font-semibold text-slate-500">
                    <span>Month completed</span>
                    <span>
                        {daysElapsed} of {daysInMonth} days
                    </span>
                </div>
                <div className="h-2.5 overflow-hidden rounded-full bg-slate-100">
                    <div className="h-full rounded-full bg-gradient-to-r from-blue-500 to-indigo-500 transition-all duration-500" style={{ width: `${pct}%` }} />
                </div>
            </div>

            <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 px-4">
                <Row label="Per day" value={inr(perDay)} />
                <Row label="Earned so far this month" value={inr(earned)} strong />
                <Row label="Remaining this month" value={inr(remaining)} />
            </div>

            <p className="text-xs text-slate-500">
                The salary is prorated: each completed day adds {inr(perDay)}. It is part of your pending payout.
            </p>
        </div>
    );
}

function TierBody({ d, tier }) {
    const today = d.today?.orders || 0;
    const achieved = !!tier.achieved;
    const left = Math.max(0, tier.orders - today);
    const pct = Math.min(100, Math.round((today / tier.orders) * 100));
    const tiers = d.tiers || [];
    const idx = tiers.findIndex((t) => t.orders === tier.orders);
    const prev = idx > 0 ? tiers[idx - 1] : null;

    return (
        <div className="space-y-4">
            <div className={`rounded-2xl p-5 text-center ${achieved ? 'bg-emerald-50' : 'bg-amber-50'}`}>
                <p className="text-xs font-semibold text-slate-600">Reward for {tier.orders} deliveries today</p>
                <p className={`mt-1 text-4xl font-black ${achieved ? 'text-emerald-700' : 'text-amber-800'}`}>+{inr(tier.bonus)}</p>
                <span
                    className={`mt-2 inline-flex rounded-full px-3 py-1 text-xs font-bold ${achieved ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-800'
                        }`}
                >
                    {achieved ? 'Unlocked' : `${left} more to go`}
                </span>
            </div>

            <div>
                <div className="mb-1.5 flex items-center justify-between text-xs font-semibold text-slate-500">
                    <span>Your progress today</span>
                    <span>
                        {today} / {tier.orders}
                    </span>
                </div>
                <div className="h-2.5 overflow-hidden rounded-full bg-slate-100">
                    <div
                        className={`h-full rounded-full transition-all duration-500 ${achieved ? 'bg-emerald-500' : 'bg-gradient-to-r from-amber-400 to-amber-500'}`}
                        style={{ width: `${pct}%` }}
                    />
                </div>
            </div>

            <ul className="space-y-2 text-sm text-slate-600">
                <li>• The bonus counts deliveries completed today.</li>
                {prev && <li>• This tier unlocks after the {prev.orders}-delivery target.</li>}
                <li>• Only your highest unlocked tier is paid for the day. Tiers are not added together.</li>
            </ul>
        </div>
    );
}

function DeliveryBody({ d, item }) {
    const shop = toPoint(d.warehouse);
    const dest = toPoint(item.destination);
    const navUrl = dest
        ? `https://www.google.com/maps/dir/?api=1${shop ? `&origin=${shop.lat},${shop.lng}` : ''}&destination=${dest.lat},${dest.lng}&travelmode=bicycling`
        : null;

    return (
        <div className="space-y-4">
            {shop && dest && (
                <div className="h-[220px] overflow-hidden rounded-2xl border border-slate-200 sm:h-[260px]">
                    <MapInner origin={shop} destination={dest} fitKey={item._id} labels={{ origin: 'Shop', destination: 'Customer' }} />
                </div>
            )}

            <div className="grid grid-cols-2 gap-2.5">
                <MiniStat label="Distance" value={fmtKm(item.distanceKm)} tone="blue" />
                <MiniStat label="Total earned" value={`+${inr(item.earning)}`} tone="emerald" />
            </div>

            <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 px-4">
                <Row label="Order" value={`#${orderCode(item.orderId)}`} />
                <Row label="Completed" value={fmtDateTime(item.at)} />
                <Row label="Customer" value={item.customer || '—'} />
                <Row label="Area" value={item.area || '—'} />
                <Row label="Base pay" value={inr(item.basePay)} />
                <Row label="Extra distance pay" value={inr(item.extraPay)} />
                <Row label="Total" value={inr(item.earning)} strong />
            </div>

            {navUrl && (
                <a
                    href={navUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center justify-center gap-2 rounded-xl border border-blue-200 bg-blue-50 py-2.5 text-sm font-bold text-blue-700 transition hover:bg-blue-100"
                >
                    <MapPin size={15} /> View route in Google Maps
                </a>
            )}
        </div>
    );
}

const MODAL_META = {
    today: { title: "Today's earnings", subtitle: 'Deliveries and bonus progress for today', icon: Wallet, size: 'lg' },
    week: { title: 'This week', subtitle: 'Completed deliveries, day by day', icon: TrendingUp, size: 'lg' },
    avg: { title: 'Average per delivery', subtitle: 'How this number is calculated', icon: Coins, size: 'md' },
    pending: { title: 'Pending payout', subtitle: 'What the admin still owes you', icon: Clock, size: 'md' },
    salary: { title: 'Monthly salary', subtitle: 'Prorated for the days completed this month', icon: IndianRupee, size: 'md' },
    tier: { title: 'Bonus target', subtitle: 'Daily target and reward', icon: Gift, size: 'md' },
};

/* ---------------- Page ---------------- */

export default function DeliveryEarnings() {
    const [d, setD] = useState(null);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [open, setOpen] = useState(false);
    const [modal, setModal] = useState(null); // { type, data }

    const load = useCallback(async (isRefresh = false) => {
        if (isRefresh) setRefreshing(true);
        else setLoading(true);
        try {
            setD(await api('/delivery/earnings'));
        } catch {
            // Keep the screen usable if a request fails
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, []);

    useEffect(() => {
        load(false);
        const t = setInterval(() => load(true), 60000);
        const onActivity = () => load(true);
        window.addEventListener('bt:delivery-activity', onActivity);
        return () => {
            clearInterval(t);
            window.removeEventListener('bt:delivery-activity', onActivity);
        };
    }, [load]);

    const openModal = useCallback((type, data = null) => {
        setModal({ type, data });
        setOpen(true);
    }, []);
    const closeModal = useCallback(() => setOpen(false), []);

    if (loading && !d) {
        return (
            <div className="w-full p-4 sm:p-6 lg:p-7">
                <div className="grid w-full grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    {[1, 2, 3, 4].map((n) => (
                        <div key={n} className="h-32 animate-pulse rounded-2xl border border-slate-200/80 bg-white p-5" />
                    ))}
                </div>
            </div>
        );
    }

    if (!d) {
        return (
            <div className="flex min-h-[60vh] w-full flex-col items-center justify-center p-6 text-center">
                <p className="text-sm font-bold text-slate-800">Unable to load earnings right now</p>
                <button
                    type="button"
                    onClick={() => load(true)}
                    className="mt-3 inline-flex items-center gap-2 rounded-xl bg-[#0b2a5b] px-4 py-2 text-xs font-bold text-white transition hover:bg-blue-900"
                >
                    <RefreshCw size={14} />
                    <span>Try again</span>
                </button>
            </div>
        );
    }

    const today = d.today || { total: 0, orders: 0, bonus: 0 };
    const week = d.week || { earning: 0, orders: 0 };
    const deliveries = Array.isArray(d.deliveries) ? d.deliveries : d.recentDeliveries || [];
    const tiers = Array.isArray(d.tiers) ? d.tiers : [];
    const hasSalary = Number(d.monthlySalary) > 0;
    const avg = deliveries.length ? Math.round(sumBy(deliveries, 'earning') / deliveries.length) : 0;

    const meta = modal ? MODAL_META[modal.type] : null;

    const renderBody = () => {
        if (!modal) return null;
        switch (modal.type) {
            case 'today':
                return <TodayBody d={d} onOpen={(it) => openModal('delivery', it)} />;
            case 'week':
                return <WeekBody d={d} onOpen={(it) => openModal('delivery', it)} />;
            case 'avg':
                return <AvgBody d={d} onOpen={(it) => openModal('delivery', it)} />;
            case 'pending':
                return <PendingBody d={d} />;
            case 'salary':
                return <SalaryBody d={d} />;
            case 'tier':
                return <TierBody d={d} tier={modal.data} />;
            case 'delivery':
                return <DeliveryBody d={d} item={modal.data} />;
            default:
                return null;
        }
    };

    // The delivery popup has its own title, based on the order it shows.
    const modalTitle = modal?.type === 'delivery' ? `Order ${orderCode(modal.data?.orderId)}` : meta?.title || '';
    const modalSubtitle = modal?.type === 'delivery' ? 'Route, distance and earning breakdown' : meta?.subtitle || '';
    const modalIcon = modal?.type === 'delivery' ? PackageCheck : meta?.icon;

    return (
        <div className="w-full p-4 sm:p-6 lg:p-7">
            <div className="w-full space-y-5">
                {/* Header */}
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white px-4 py-3.5 shadow-2xs sm:px-6">
                    <div className="flex items-center gap-3">
                        <Link
                            href="/delivery"
                            aria-label="Back to orders"
                            title="Back to orders"
                            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-700 transition hover:bg-slate-100 active:scale-95"
                        >
                            <ArrowLeft size={16} />
                        </Link>
                        <div>
                            <h1 className="text-lg font-black tracking-tight text-slate-900 sm:text-xl">My Earnings</h1>
                            <p className="text-xs font-medium text-slate-500">Tap any card, target or delivery to see the details</p>
                        </div>
                    </div>

                    <button
                        type="button"
                        onClick={() => load(true)}
                        disabled={refreshing}
                        className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 shadow-2xs transition hover:bg-slate-50 active:scale-95 disabled:opacity-50"
                    >
                        <RefreshCw size={14} className={refreshing ? 'animate-spin text-blue-600' : ''} />
                        <span>Refresh</span>
                    </button>
                </div>

                {/* Salary (clickable) */}
                {hasSalary && (
                    <button
                        type="button"
                        onClick={() => openModal('salary')}
                        className="group flex w-full flex-col justify-between gap-3 rounded-2xl border border-blue-200/90 bg-blue-50/90 p-4 text-left transition hover:border-blue-300 hover:shadow-md active:scale-[0.99] sm:flex-row sm:items-center sm:px-5"
                    >
                        <div className="flex items-center gap-3">
                            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-blue-100 text-blue-700">
                                <IndianRupee size={20} />
                            </span>
                            <div>
                                <p className="text-xs font-bold uppercase tracking-wide text-blue-700">Fixed monthly salary</p>
                                <p className="text-xl font-black tracking-tight text-blue-900">
                                    {inr(d.monthlySalary)}
                                    <span className="ml-1 text-sm font-semibold text-blue-600">/month</span>
                                </p>
                            </div>
                        </div>
                        <span className="inline-flex items-center gap-1 self-start rounded-full bg-blue-100/80 px-3 py-1 text-xs font-bold text-blue-800 sm:self-auto">
                            {inr(d.salaryEarnedThisMonth || 0)} earned so far this month
                            <ChevronRight size={13} className="transition group-hover:translate-x-0.5" />
                        </span>
                    </button>
                )}

                {/* Summary cards (all clickable) */}
                <div className="grid w-full grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    <StatCard
                        icon={Wallet}
                        label="Today"
                        badge={`${today.orders || 0} ${today.orders === 1 ? 'delivery' : 'deliveries'}`}
                        value={inr(today.total || 0)}
                        sub={today.bonus > 0 ? `Includes +${inr(today.bonus)} bonus` : 'Delivery pay so far'}
                        onClick={() => openModal('today')}
                    />
                    <StatCard
                        icon={TrendingUp}
                        label="This Week"
                        badge={`${week.orders || 0} ${week.orders === 1 ? 'delivery' : 'deliveries'}`}
                        value={inr(week.earning || 0)}
                        sub="Completed deliveries this week"
                        onClick={() => openModal('week')}
                    />
                    <StatCard
                        icon={Coins}
                        label="Avg / Delivery"
                        badge="Per order"
                        value={inr(avg)}
                        sub={`Across ${deliveries.length} ${deliveries.length === 1 ? 'delivery' : 'deliveries'}`}
                        onClick={() => openModal('avg')}
                    />
                    <StatCard
                        icon={Clock}
                        label="Pending Payout"
                        badge="Settlement"
                        value={inr(d.pendingPayout || 0)}
                        sub="Tap to see the breakdown"
                        valueCls="text-blue-700"
                        onClick={() => openModal('pending')}
                    />
                </div>

                {/* Bonus targets (each one clickable) */}
                {tiers.length > 0 && (
                    <div className="w-full overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-2xs">
                        <div className="flex items-center gap-2 border-b border-slate-100 px-4 py-4 sm:px-6">
                            <Gift size={18} className="text-amber-600" />
                            <h2 className="text-sm font-extrabold text-slate-900 sm:text-base">Today&apos;s Bonus Targets</h2>
                        </div>
                        <div className="divide-y divide-slate-100">
                            {tiers.map((t, i) => {
                                const isNext = !t.achieved && (i === 0 || tiers[i - 1].achieved);
                                return (
                                    <button
                                        key={t.orders}
                                        type="button"
                                        onClick={() => openModal('tier', t)}
                                        className={`flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left transition hover:bg-slate-50 active:scale-[0.99] sm:px-6 ${t.achieved ? 'bg-emerald-50/40' : isNext ? 'bg-amber-50/50' : ''
                                            }`}
                                    >
                                        <div className="flex items-center gap-3">
                                            <span
                                                className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl ${t.achieved ? 'bg-emerald-100 text-emerald-700' : isNext ? 'bg-amber-100 text-amber-700' : 'bg-slate-100 text-slate-400'
                                                    }`}
                                            >
                                                {t.achieved ? <CheckCircle2 size={17} /> : <Gift size={17} />}
                                            </span>
                                            <div>
                                                <p className="text-sm font-bold text-slate-900">Complete {t.orders} deliveries today</p>
                                                <p className="text-xs text-slate-500">
                                                    {t.achieved
                                                        ? 'Unlocked'
                                                        : isNext
                                                            ? `${t.orders - (today.orders || 0)} more to go`
                                                            : 'Locked until the earlier target is reached'}
                                                </p>
                                            </div>
                                        </div>
                                        <div className="flex shrink-0 items-center gap-2">
                                            <span className={`text-sm font-extrabold ${t.achieved ? 'text-emerald-700' : isNext ? 'text-amber-700' : 'text-slate-400'}`}>
                                                +{inr(t.bonus)}
                                            </span>
                                            <ChevronRight size={16} className="text-slate-300" />
                                        </div>
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                )}

                {/* Recent deliveries (each one clickable) */}
                <div className="w-full overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-2xs">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-4 py-4 sm:px-6">
                        <div className="flex items-center gap-2">
                            <PackageCheck size={18} className="text-blue-600" />
                            <h2 className="text-sm font-extrabold text-slate-900 sm:text-base">Recent Deliveries &amp; Payouts</h2>
                        </div>
                        <span className="text-xs font-semibold text-slate-500">
                            {deliveries.length} {deliveries.length === 1 ? 'delivery' : 'deliveries'}
                        </span>
                    </div>

                    {deliveries.length === 0 ? (
                        <div className="px-4 py-12 text-center text-slate-400">
                            <p className="text-sm font-bold text-slate-600">No completed deliveries yet</p>
                            <p className="mt-1 text-xs text-slate-500">Once orders are delivered, each delivery&apos;s earning will appear here.</p>
                        </div>
                    ) : (
                        <div className="divide-y divide-slate-100">
                            {deliveries.slice(0, 15).map((r) => (
                                <DeliveryRow key={r._id || r.orderId} item={r} onClick={() => openModal('delivery', r)} />
                            ))}
                        </div>
                    )}
                </div>
            </div>

            <Modal open={open} onClose={closeModal} size={meta?.size || 'md'} title={modalTitle} subtitle={modalSubtitle} icon={modalIcon}>
                {renderBody()}
            </Modal>
        </div>
    );
}