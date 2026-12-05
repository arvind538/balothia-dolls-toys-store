'use client';
import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import {
    ArrowLeft, Mail, Phone, CalendarDays, Clock, LogIn, Heart, ShieldCheck, ShieldOff, Trash2,
    ChevronRight, Bike, Wallet, Gift, IndianRupee, PackageCheck, CheckCircle2, X, Send, Loader2, ChevronDown,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { api, inr } from '@/lib/api';
import { cld } from '@/lib/img';
import { useAuth } from '@/context/AuthContext';
import { ago, dateOnly, dateTime, shortId, STATUS_PILL } from '@/lib/format';

const Stat = ({ icon: Icon, label, value, sub, onClick, tone = 'blue' }) => {
    const Comp = onClick ? 'button' : 'div';
    const toneCls = { blue: 'bg-blue-50 text-blue-700', amber: 'bg-amber-50 text-amber-700', emerald: 'bg-emerald-50 text-emerald-700' }[tone];
    return (
        <Comp
            type={onClick ? 'button' : undefined}
            onClick={onClick}
            className={`card flex w-full items-center gap-3 p-4 text-left ${onClick ? 'transition hover:border-blue-300 hover:shadow-sm active:scale-[0.99]' : ''}`}
        >
            <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${toneCls}`}><Icon size={18} /></span>
            <div className="min-w-0 flex-1">
                <p className="text-xs text-slate-500">{label}</p>
                <p className="truncate text-lg font-extrabold">{value}</p>
                {sub && <p className="truncate text-[11px] text-slate-400">{sub}</p>}
            </div>
            {onClick && <ChevronDown size={16} className="shrink-0 text-slate-300" />}
        </Comp>
    );
};

/* ---------------- Pending payout: breakdown + record a payout, in one popup ---------------- */
function PayoutModal({ boyId, boyName, delivery, onClose, onDone }) {
    const [amount, setAmount] = useState(delivery.pendingPayout || '');
    const [note, setNote] = useState('');
    const [busy, setBusy] = useState(false);
    const [touched, setTouched] = useState(false);

    useEffect(() => {
        const onKey = (e) => e.key === 'Escape' && !busy && onClose();
        document.addEventListener('keydown', onKey);
        document.body.style.overflow = 'hidden';
        return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = ''; };
    }, [busy, onClose]);

    const amt = Number(amount);
    const error = !amount
        ? 'Enter the amount paid'
        : amt <= 0
            ? 'Amount must be greater than 0'
            : amt > (delivery.pendingPayout || 0)
                ? `Cannot exceed the pending amount of ${inr(delivery.pendingPayout)}`
                : '';

    const submit = async (e) => {
        e.preventDefault();
        setTouched(true);
        if (error) return;
        setBusy(true);
        try {
            await api(`/admin/delivery-boys/${boyId}/payout`, { method: 'POST', body: { amount: amt, note: note.trim() } });
            toast.success(`Payout of ${inr(amt)} recorded for ${boyName}`);
            await onDone();
            onClose();
        } catch (err) {
            toast.error(err.message);
        } finally {
            setBusy(false);
        }
    };

    return (
        <div
            className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/50 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
            onMouseDown={(e) => { if (e.target === e.currentTarget && !busy) onClose(); }}
        >
            <div className="max-h-[92vh] w-full max-w-md overflow-y-auto rounded-t-2xl border border-slate-200/90 bg-white shadow-2xl sm:rounded-2xl">
                <div className="flex items-start justify-between gap-3 border-b border-slate-100 px-5 py-4">
                    <div>
                        <h2 className="text-lg font-bold tracking-tight text-[#0b2a5b]">Payout details</h2>
                        <p className="mt-0.5 text-xs text-slate-500">For {boyName}</p>
                    </div>
                    <button type="button" onClick={onClose} disabled={busy} aria-label="Close" className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:opacity-50">
                        <X size={18} />
                    </button>
                </div>

                <div className="space-y-4 px-5 py-4">
                    {/* Breakdown */}
                    <div className="space-y-1.5 rounded-xl bg-indigo-50/70 px-3.5 py-3 text-sm">
                        {delivery.monthlySalary > 0 && (
                            <p className="flex justify-between">
                                <span className="text-slate-600">Salary earned this month (prorated)</span>
                                <b className="text-slate-900">{inr(delivery.salaryEarnedThisMonth)}</b>
                            </p>
                        )}
                        <p className="flex justify-between">
                            <span className="text-slate-600">Delivery earnings (all time)</span>
                            <b className="text-slate-900">{inr(delivery.deliveryEarnings)}</b>
                        </p>
                        <p className="flex justify-between">
                            <span className="text-slate-600">Already paid out</span>
                            <b className="text-slate-900">{inr(delivery.totalPaid)}</b>
                        </p>
                        <p className="flex justify-between border-t border-indigo-200 pt-1.5 font-bold">
                            <span className="text-indigo-800">Pending now</span>
                            <span className="text-indigo-700">{inr(delivery.pendingPayout)}</span>
                        </p>
                    </div>

                    {/* Record a new payout */}
                    {delivery.pendingPayout > 0 && (
                        <form onSubmit={submit} className="space-y-3 border-t border-slate-100 pt-4">
                            <p className="text-xs font-bold uppercase tracking-wide text-slate-500">Record a payout</p>
                            <div>
                                <input
                                    type="number" min="1" value={amount}
                                    onChange={(e) => setAmount(e.target.value)}
                                    onBlur={() => setTouched(true)}
                                    placeholder="Amount paid"
                                    className={`input w-full rounded-xl text-sm ${touched && error ? 'border-rose-400 focus:ring-rose-500/15' : 'border-slate-200 focus:border-blue-600 focus:ring-blue-600/15'}`}
                                />
                                {touched && error && <p className="mt-1 text-xs font-medium text-rose-600">{error}</p>}
                            </div>
                            <input
                                value={note} onChange={(e) => setNote(e.target.value)}
                                placeholder="Note (e.g. UPI, cash)"
                                className="input w-full rounded-xl border-slate-200 text-sm focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15"
                            />
                            <button
                                type="submit" disabled={busy}
                                className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 active:scale-[0.99] disabled:opacity-60"
                            >
                                {busy && <Loader2 size={15} className="animate-spin" />}
                                {busy ? 'Saving...' : 'Confirm payout'}
                            </button>
                        </form>
                    )}

                    {/* Payout history */}
                    {delivery.payouts?.length > 0 && (
                        <div className="border-t border-slate-100 pt-4">
                            <p className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-500">Payout history</p>
                            <div className="space-y-2">
                                {delivery.payouts.slice(0, 6).map((p) => (
                                    <div key={p._id} className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 text-sm">
                                        <div className="min-w-0">
                                            <p className="font-semibold text-slate-800">{inr(p.amount)}</p>
                                            <p className="truncate text-xs text-slate-500">{p.note || 'No note'} · {dateTime(p.createdAt)}</p>
                                        </div>
                                        <CheckCircle2 size={16} className="shrink-0 text-emerald-600" />
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}

export default function UserDetail() {
    const { id } = useParams();
    const router = useRouter();
    const { user: me } = useAuth();
    const [d, setD] = useState(null);
    const [delivery, setDelivery] = useState(null);
    const [err, setErr] = useState('');
    const [busy, setBusy] = useState(false);
    const [showPayout, setShowPayout] = useState(false);

    const load = useCallback(() => api(`/admin/users/${id}`).then(setD).catch((e) => setErr(e.message)), [id]);
    const loadDelivery = useCallback(() => api(`/admin/delivery-boys/${id}/detail`).then(setDelivery).catch(() => { }), [id]);

    useEffect(() => { load(); }, [load]);
    useEffect(() => { if (d?.user?.role === 'delivery') loadDelivery(); }, [d, loadDelivery]);

    if (err) return <div className="py-20 text-center"><p className="text-slate-600">{err}</p><Link href="/admin/users" className="btn mt-4"><ArrowLeft size={16} /> Back</Link></div>;
    if (!d) return <div className="space-y-4"><div className="h-24 animate-pulse rounded-2xl bg-slate-200" /><div className="h-64 animate-pulse rounded-2xl bg-slate-200" /></div>;

    const { user: u, orders, stats } = d;
    const isMe = me?._id === u._id;
    const isAdmin = u.role === 'admin';
    const isDelivery = u.role === 'delivery';

    const roleLabel = isAdmin ? 'Admin' : isDelivery ? 'Delivery Partner' : 'Customer';
    const roleCls = isAdmin ? 'bg-blue-100 text-blue-700' : isDelivery ? 'bg-amber-100 text-amber-800' : 'bg-slate-100 text-slate-600';

    const toggleRole = async () => {
        const to = isAdmin ? 'user' : 'admin';
        if (!confirm(isAdmin ? `Remove ${u.name} as admin?` : `Make ${u.name} an ADMIN? They will have full admin access.`)) return;
        setBusy(true);
        try { await api(`/admin/users/${id}/role`, { method: 'PATCH', body: { role: to } }); toast.success(to === 'admin' ? 'Now an admin' : 'Admin access removed'); await load(); }
        catch (e) { toast.error(e.message); }
        finally { setBusy(false); }
    };

    const del = async () => {
        if (!confirm(`Delete ${u.name}'s account? This cannot be undone.`)) return;
        setBusy(true);
        try {
            if (isDelivery) await api(`/admin/delivery-boys/${id}`, { method: 'DELETE' });
            else await api(`/admin/users/${id}`, { method: 'DELETE' });
            toast.success('Account deleted');
            router.push('/admin/users');
        } catch (e) { toast.error(e.message); setBusy(false); }
    };

    const sendCredentials = async () => {
        setBusy(true);
        try {
            const r = await api(`/admin/delivery-boys/${id}/send-credentials`, { method: 'POST' });
            if (r.emailed) toast.success(r.message);
            else toast((t) => `${r.message} — Password: ${r.tempPassword}`, { duration: 10000, icon: '🔑' });
        } catch (e) { toast.error(e.message); }
        finally { setBusy(false); }
    };

    return (
        <div className="space-y-5">
            <Link href="/admin/users" className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-700 hover:underline"><ArrowLeft size={16} /> Back to users</Link>

            <div className="card flex flex-wrap items-center gap-4 p-5">
                <span className={`grid h-16 w-16 shrink-0 place-items-center rounded-full text-2xl font-extrabold text-white ${isDelivery ? 'bg-amber-500' : 'bg-indigo-500'}`}>
                    {isDelivery ? <Bike size={26} /> : u.name[0].toUpperCase()}
                </span>
                <div className="min-w-0 flex-1">
                    <h1 className="flex flex-wrap items-center gap-2 text-xl font-extrabold text-slate-900">
                        {u.name}
                        <span className={`rounded-full px-2 py-0.5 text-xs font-bold ${roleCls}`}>{roleLabel}</span>
                        {isMe && <span className="rounded-full bg-green-100 px-2 py-0.5 text-xs font-bold text-green-700">You</span>}
                    </h1>
                    <p className="mt-1 flex items-center gap-2 text-sm text-slate-600"><Mail size={14} /><a href={`mailto:${u.email}`} className="truncate hover:underline">{u.email}</a></p>
                    {u.phone && <p className="mt-0.5 flex items-center gap-2 text-sm text-slate-600"><Phone size={14} /><a href={`tel:${u.phone}`} className="hover:underline">{u.phone}</a></p>}
                    {isDelivery && delivery?.boy?.vehicleNumber && (
                        <p className="mt-0.5 text-xs text-slate-500">Vehicle: <span className="font-mono font-semibold">{delivery.boy.vehicleNumber}</span></p>
                    )}
                </div>
                {!isMe && (
                    <div className="flex flex-wrap gap-2">
                        {isDelivery ? (
                            <button disabled={busy} onClick={sendCredentials} className="btn-outline"><Send size={16} /> Send Login Details</button>
                        ) : (
                            <button disabled={busy} onClick={toggleRole} className="btn-outline">{isAdmin ? <><ShieldOff size={16} /> Remove Admin</> : <><ShieldCheck size={16} /> Make Admin</>}</button>
                        )}
                        <button disabled={busy} onClick={del} className="inline-flex items-center gap-2 rounded-lg border border-red-300 px-4 py-2 text-sm font-semibold text-red-600 transition hover:bg-red-50 disabled:opacity-50"><Trash2 size={16} /> Delete</button>
                    </div>
                )}
            </div>

            {isDelivery ? (
                /* ---------------- Delivery partner view ---------------- */
                !delivery ? (
                    <div className="h-48 animate-pulse rounded-2xl bg-slate-200" />
                ) : (
                    <>
                        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                            <Stat icon={PackageCheck} label="Active orders" value={delivery.activeOrders} tone="blue" />
                            <Stat icon={IndianRupee} label="Monthly salary" value={delivery.monthlySalary > 0 ? inr(delivery.monthlySalary) : '—'} sub={delivery.monthlySalary > 0 ? `${inr(delivery.salaryEarnedThisMonth)} earned this month` : 'No fixed salary'} tone="amber" />
                            <Stat icon={Wallet} label="Delivery earnings" value={inr(delivery.deliveryEarnings)} sub="All-time, per delivery" tone="emerald" />
                            <Stat icon={Clock} label="Pending payout" value={inr(delivery.pendingPayout)} sub="Tap for breakdown & to pay" onClick={() => setShowPayout(true)} />
                        </div>

                        {/* Bonus tiers */}
                        <div className="card overflow-hidden">
                            <h2 className="flex items-center gap-2 border-b p-4 font-bold"><Gift size={16} className="text-amber-600" /> Today&apos;s Bonus Targets</h2>
                            <div className="divide-y">
                                {(delivery.tiers || []).map((t, i) => {
                                    const isNext = !t.achieved && (i === 0 || delivery.tiers[i - 1].achieved);
                                    return (
                                        <div key={t.orders} className={`flex items-center justify-between gap-3 p-3.5 ${t.achieved ? 'bg-emerald-50/40' : isNext ? 'bg-amber-50/50' : ''}`}>
                                            <div className="flex items-center gap-3">
                                                <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg ${t.achieved ? 'bg-emerald-100 text-emerald-700' : isNext ? 'bg-amber-100 text-amber-700' : 'bg-slate-100 text-slate-400'}`}>
                                                    {t.achieved ? <CheckCircle2 size={15} /> : <Gift size={15} />}
                                                </span>
                                                <p className="text-sm font-semibold text-slate-800">{t.orders} deliveries today</p>
                                            </div>
                                            <span className={`text-sm font-extrabold ${t.achieved ? 'text-emerald-700' : isNext ? 'text-amber-700' : 'text-slate-400'}`}>+{inr(t.bonus)}</span>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>

                        {/* Recent deliveries */}
                        <div className="card overflow-hidden">
                            <h2 className="border-b p-4 font-bold">Recent Deliveries ({delivery.recentDeliveries?.length || 0})</h2>
                            {(delivery.recentDeliveries?.length || 0) === 0 && <p className="p-8 text-center text-sm text-slate-400">No deliveries completed yet.</p>}
                            <div className="divide-y">
                                {(delivery.recentDeliveries || []).map((r) => (
                                    <Link key={r.orderId} href={`/admin/orders/${r.orderId}`} className="group flex items-center gap-3 p-4 transition hover:bg-slate-50">
                                        <div className="min-w-0 flex-1">
                                            <p className="font-semibold">#{shortId(r.orderId)}</p>
                                            <p className="text-xs text-slate-500">{dateTime(r.at)}</p>
                                        </div>
                                        <span className="font-extrabold text-emerald-700">+{inr(r.earning)}</span>
                                        <ChevronRight size={16} className="text-slate-300 transition group-hover:translate-x-0.5" />
                                    </Link>
                                ))}
                            </div>
                        </div>

                        {showPayout && (
                            <PayoutModal
                                boyId={id} boyName={u.name} delivery={delivery}
                                onClose={() => setShowPayout(false)}
                                onDone={loadDelivery}
                            />
                        )}
                    </>
                )
            ) : (
                /* ---------------- Customer / admin view (unchanged) ---------------- */
                <>
                    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                        <Stat icon={CalendarDays} label="Joined" value={dateOnly(u.createdAt)} />
                        <Stat icon={Clock} label="Last login" value={ago(u.lastLoginAt)} />
                        <Stat icon={LogIn} label="Total logins" value={u.loginCount || 0} />
                        <Stat icon={Heart} label="Wishlist" value={`${u.wishlist?.length || 0} items`} />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                        <div className="card p-4"><p className="text-xs text-slate-500">Total orders</p><p className="text-2xl font-extrabold">{stats.orders}</p></div>
                        <div className="card p-4"><p className="text-xs text-slate-500">Total spent</p><p className="text-2xl font-extrabold text-emerald-700">{inr(stats.spent)}</p></div>
                    </div>

                    <div className="grid gap-5 lg:grid-cols-3">
                        <div className="card lg:col-span-2">
                            <h2 className="border-b p-4 font-bold">Orders ({orders.length})</h2>
                            {orders.length === 0 && <p className="p-8 text-center text-sm text-slate-400">This user has not placed any orders yet.</p>}
                            <div className="divide-y">
                                {orders.map((o) => (
                                    <Link key={o._id} href={`/admin/orders/${o._id}`} className="group flex items-center gap-3 p-4 transition hover:bg-slate-50">
                                        <div className="min-w-0 flex-1">
                                            <p className="font-semibold">{shortId(o._id)} <span className={`ml-2 rounded-full px-2 py-0.5 text-[11px] font-semibold ${STATUS_PILL[o.status]}`}>{o.status}</span></p>
                                            <p className="truncate text-xs text-slate-500">{dateTime(o.createdAt)} · {o.items.map((i) => i.name).join(', ')}</p>
                                        </div>
                                        <span className="font-extrabold">{inr(o.totalPrice)}</span>
                                        <ChevronRight size={16} className="text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-slate-600" />
                                    </Link>
                                ))}
                            </div>
                        </div>

                        <div className="card h-fit">
                            <h2 className="border-b p-4 font-bold">Wishlist</h2>
                            {(u.wishlist || []).length === 0 && <p className="p-6 text-center text-sm text-slate-400">Wishlist is empty.</p>}
                            <div className="divide-y">
                                {(u.wishlist || []).map((p) => (
                                    <Link key={p._id} href={`/admin/products?search=${encodeURIComponent(p.name)}`} className="flex items-center gap-3 p-3 transition hover:bg-slate-50">
                                        <img src={cld(p.images?.[0], 100)} alt="" className="h-10 w-10 rounded-lg border bg-slate-50 object-cover" />
                                        <div className="min-w-0"><p className="truncate text-sm font-medium">{p.name}</p><p className="text-xs text-slate-500">{inr(p.price)}</p></div>
                                    </Link>
                                ))}
                            </div>
                        </div>
                    </div>
                </>
            )}
        </div>
    );
}