'use client';

import { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import toast from 'react-hot-toast';
import {
    Package,
    MapPin,
    Phone,
    Loader2,
    Check,
    X,
    Truck,
    CheckCircle2,
    AlertCircle,
    Map as MapIcon,
    Navigation,
    Copy,
    RefreshCw,
    Radio,
    Route as RouteIcon,
    Banknote,
} from 'lucide-react';
import { api, inr } from '@/lib/api';
import { useLocationBroadcast } from '@/lib/useLocationBroadcast';
import { toPoint, haversineKm, estimateMinutes, fmtKm, fmtMin } from '@/lib/geo';
import Modal from '@/components/Modal';
import TrackingMap from '@/components/TrackingMap';
import CollectPaymentModal from '@/components/CollectPaymentModal';

const STATUS_LABEL = {
    assigned: 'New assignment',
    accepted: 'Accepted',
    picked_up: 'Picked up',
    out_for_delivery: 'Out for delivery',
    delivered: 'Delivered',
    rejected: 'Rejected',
};

const STATUS_TONE = {
    assigned: 'bg-blue-50 text-blue-700 border-blue-200',
    accepted: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    picked_up: 'bg-amber-50 text-amber-700 border-amber-200',
    out_for_delivery: 'bg-orange-50 text-orange-700 border-orange-200',
    delivered: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    rejected: 'bg-red-50 text-red-700 border-red-200',
};

const STEP_ORDER = ['assigned', 'accepted', 'picked_up', 'out_for_delivery', 'delivered'];
const STEP_LABEL = {
    assigned: 'Assigned',
    accepted: 'Accepted',
    picked_up: 'Picked up',
    out_for_delivery: 'Out for delivery',
    delivered: 'Delivered',
};

const notifyChange = () => window.dispatchEvent(new Event('bt:delivery-activity'));
const legFor = (status) => (['assigned', 'accepted'].includes(status) ? 'shop' : 'customer');
const isLive = (status) => ['accepted', 'picked_up', 'out_for_delivery'].includes(status);
const fmtTime = (d) => (d ? new Date(d).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : '');
const needsPayment = (order) => order.paymentMethod === 'cod' && !order.isPaid;

/* ---------------- Action buttons ---------------- */

function OrderActions({ order, busy, run, onCollect }) {
    const s = order.deliveryStatus;
    const primary = 'btn w-full !py-2.5 text-sm font-bold';
    const collectable = needsPayment(order) && (s === 'picked_up' || s === 'out_for_delivery');

    const collectButton = collectable ? (
        <button
            type="button"
            disabled={busy}
            onClick={() => onCollect?.(order)}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-amber-500 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-amber-600 active:scale-[0.99] disabled:opacity-60"
        >
            <Banknote size={16} />
            <span>Collect {inr(order.totalPrice)} (COD)</span>
        </button>
    ) : null;

    if (s === 'assigned') {
        return (
            <div className="flex w-full gap-2">
                <button type="button" disabled={busy} onClick={() => run(order, 'accept', 'Order accepted')} className={`${primary} flex-1`}>
                    {busy ? <Loader2 className="animate-spin" size={16} /> : <Check size={16} />}
                    <span>Accept</span>
                </button>
                <button
                    type="button"
                    disabled={busy}
                    onClick={() => {
                        const reason = window.prompt('Why are you rejecting this order? (optional)') || '';
                        run(order, 'reject', 'Order rejected', { reason });
                    }}
                    className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-red-200 bg-red-50/60 py-2.5 text-sm font-bold text-red-600 transition hover:bg-red-100 disabled:opacity-50"
                >
                    <X size={16} />
                    <span>Reject</span>
                </button>
            </div>
        );
    }

    if (s === 'accepted') {
        return (
            <button type="button" disabled={busy} onClick={() => run(order, 'picked-up', 'Marked as picked up')} className={primary}>
                {busy ? <Loader2 className="animate-spin" size={16} /> : <Package size={16} />}
                <span>Mark as Picked Up</span>
            </button>
        );
    }

    if (s === 'picked_up') {
        return (
            <div className="flex w-full flex-col gap-2">
                {collectButton}
                <button type="button" disabled={busy} onClick={() => run(order, 'out-for-delivery', 'Marked as out for delivery')} className={primary}>
                    {busy ? <Loader2 className="animate-spin" size={16} /> : <Truck size={16} />}
                    <span>Mark Out for Delivery</span>
                </button>
            </div>
        );
    }

    if (s === 'out_for_delivery') {
        const blocked = needsPayment(order);
        return (
            <div className="flex w-full flex-col gap-2">
                {collectButton}
                <button
                    type="button"
                    disabled={busy || blocked}
                    onClick={() => {
                        if (window.confirm('Confirm that the order has been handed over to the customer?')) {
                            run(order, 'delivered', 'Order marked as delivered');
                        }
                    }}
                    className={`${primary} !bg-emerald-600 hover:!bg-emerald-700 disabled:!bg-slate-300`}
                >
                    {busy ? <Loader2 className="animate-spin" size={16} /> : <CheckCircle2 size={16} />}
                    <span>{blocked ? 'Collect payment first' : 'Mark as Delivered'}</span>
                </button>
            </div>
        );
    }

    if (s === 'delivered') {
        return (
            <p className="flex w-full items-center justify-center gap-1.5 py-1 text-sm font-bold text-emerald-700">
                <CheckCircle2 size={16} />
                <span>Delivered</span>
            </p>
        );
    }

    if (s === 'rejected') {
        return (
            <p className="flex w-full items-center gap-1.5 py-1 text-sm font-medium text-red-600">
                <AlertCircle size={16} />
                <span>You rejected this order{order.rejectionReason ? `: ${order.rejectionReason}` : ''}</span>
            </p>
        );
    }

    return null;
}

/* ---------------- Order card ---------------- */

function OrderCard({ o, warehouse, position, busy, run, onTrack, onCollect }) {
    const addr = o.shippingAddress || {};
    const shop = toPoint(warehouse);
    const dest = toPoint(addr);
    const courier = toPoint(position);
    const leg = legFor(o.deliveryStatus);
    const target = leg === 'shop' ? shop : dest;
    const tripKm = haversineKm(shop, dest);
    const liveKm = haversineKm(courier, target);

    return (
        <article className="flex h-full w-full flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs transition-all duration-200 hover:border-slate-300 hover:shadow-sm sm:p-5">
            <div>
                <div className="flex items-start justify-between gap-3">
                    <div>
                        <p className="font-mono text-xs font-semibold text-slate-400">Order #{String(o._id || '').slice(-6).toUpperCase()}</p>
                        <p className="mt-0.5 text-lg font-extrabold tracking-tight text-slate-900">{inr(o.totalPrice)}</p>
                    </div>
                    <div className="flex flex-col items-end gap-1.5">
                        <span className={`shrink-0 rounded-full border px-2.5 py-1 text-xs font-bold ${STATUS_TONE[o.deliveryStatus] || 'border-slate-200 bg-slate-100 text-slate-700'}`}>
                            {STATUS_LABEL[o.deliveryStatus] || o.deliveryStatus}
                        </span>
                        {needsPayment(o) && (
                            <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-800">COD · Collect</span>
                        )}
                    </div>
                </div>

                <div className="mt-3.5 space-y-2.5 border-t border-slate-100 pt-3.5 text-sm text-slate-700">
                    <p className="flex items-start gap-2.5 leading-relaxed">
                        <MapPin size={16} className="mt-0.5 shrink-0 text-blue-600" />
                        <span>
                            <strong className="font-bold text-slate-900">{addr.name || 'Customer'}</strong> —{' '}
                            {[addr.address, addr.city, addr.state].filter(Boolean).join(', ')}
                            {addr.pincode ? ` - ${addr.pincode}` : ''}
                        </span>
                    </p>

                    {addr.phone && (
                        <a href={`tel:${addr.phone}`} className="inline-flex items-center gap-2 rounded-lg py-0.5 font-semibold text-blue-700 transition hover:text-blue-800 hover:underline">
                            <Phone size={15} className="shrink-0" />
                            <span>{addr.phone}</span>
                        </a>
                    )}

                    <div className="flex flex-wrap gap-2">
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-slate-700">
                            <RouteIcon size={12} /> Trip {fmtKm(tripKm)}
                        </span>
                        <span
                            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold ${liveKm != null ? 'bg-blue-50 text-blue-700 ring-1 ring-blue-200' : 'bg-slate-100 text-slate-600'
                                }`}
                        >
                            <Radio size={12} />
                            {liveKm != null
                                ? `${fmtKm(liveKm)} to ${leg === 'shop' ? 'shop' : 'customer'} · ~${fmtMin(estimateMinutes(liveKm))}`
                                : 'Turn on GPS for live distance'}
                        </span>
                    </div>

                    {o.deliveryStatus === 'delivered' && o.deliveryEarning > 0 && (
                        <p className="rounded-xl border border-emerald-200/80 bg-emerald-50 px-3.5 py-2 text-xs font-bold text-emerald-700">
                            You earned ₹{o.deliveryEarning} for this delivery
                        </p>
                    )}
                </div>
            </div>

            <div className="mt-4 space-y-2.5 border-t border-slate-100 pt-3.5">
                {(isLive(o.deliveryStatus) || o.deliveryStatus === 'assigned') && (
                    <button
                        type="button"
                        onClick={() => onTrack(o)}
                        className="flex w-full items-center justify-center gap-2 rounded-xl border border-blue-200 bg-blue-50/70 py-2.5 text-sm font-bold text-blue-700 transition hover:bg-blue-100 active:scale-[0.99]"
                    >
                        <MapIcon size={16} />
                        <span>Open live map</span>
                    </button>
                )}
                <OrderActions order={o} busy={busy} run={run} onCollect={onCollect} />
            </div>
        </article>
    );
}

/* ---------------- Live tracking popup ---------------- */

function TrackModal({ open, order, warehouse, position, gpsError, busy, run, onClose, onCollect }) {
    const addr = order.shippingAddress || {};
    const shop = toPoint(warehouse);
    const dest = toPoint(addr);
    const courier = toPoint(position);
    const leg = legFor(order.deliveryStatus);

    const fullAddress =
        [addr.address, addr.landmark, addr.city, addr.state].filter(Boolean).join(', ') + (addr.pincode ? ` - ${addr.pincode}` : '');

    const target = leg === 'shop' ? shop : dest;
    const navUrl = target
        ? `https://www.google.com/maps/dir/?api=1${courier ? `&origin=${courier.lat},${courier.lng}` : ''}&destination=${target.lat},${target.lng}&travelmode=bicycling`
        : null;

    const copyAddress = async () => {
        try {
            await navigator.clipboard.writeText(fullAddress);
            toast.success('Address copied');
        } catch {
            toast.error('Could not copy the address');
        }
    };

    const history = order.deliveryHistory || [];
    const stepIdx = STEP_ORDER.indexOf(order.deliveryStatus);

    return (
        <Modal
            open={open}
            onClose={onClose}
            size="xl"
            icon={MapIcon}
            title={`Live tracking · #${String(order._id).slice(-6).toUpperCase()}`}
            subtitle={`${STATUS_LABEL[order.deliveryStatus] || order.deliveryStatus} · ${leg === 'shop' ? 'Heading to the shop' : 'Heading to the customer'}`}
            footer={<OrderActions order={order} busy={busy} run={run} onCollect={onCollect} />}
        >
            <div className="grid gap-4 lg:grid-cols-[1.35fr_1fr]">
                <div>
                    <TrackingMap shop={shop} customer={dest} courier={courier} leg={leg} fitKey={`${order._id}-${leg}`} />
                    {!courier && (
                        <p className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-xs font-medium text-amber-800">
                            {gpsError || 'Waiting for your GPS. Allow location access so the map can show your position.'}
                        </p>
                    )}
                </div>

                <div className="space-y-3">
                    <div className="rounded-2xl border border-slate-200 p-4">
                        <div className="flex items-center justify-between gap-2">
                            <p className="text-sm font-extrabold text-slate-900">{addr.name || 'Customer'}</p>
                            {needsPayment(order) ? (
                                <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-800">COD · {inr(order.totalPrice)}</span>
                            ) : order.paymentMethod === 'cod' ? (
                                <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800">COD · Paid</span>
                            ) : null}
                        </div>
                        <p className="mt-1 text-sm leading-relaxed text-slate-600">{fullAddress}</p>
                        <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3 lg:grid-cols-1 xl:grid-cols-3">
                            {addr.phone && (
                                <a href={`tel:${addr.phone}`} className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-3 py-2.5 text-xs font-bold text-white transition hover:bg-blue-700 active:scale-95">
                                    <Phone size={14} /> Call
                                </a>
                            )}
                            {navUrl && (
                                <a href={navUrl} target="_blank" rel="noreferrer" className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50 px-3 py-2.5 text-xs font-bold text-blue-700 transition hover:bg-blue-100 active:scale-95">
                                    <Navigation size={14} /> Navigate
                                </a>
                            )}
                            <button type="button" onClick={copyAddress} className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-bold text-slate-700 transition hover:bg-slate-50 active:scale-95">
                                <Copy size={14} /> Copy
                            </button>
                        </div>
                    </div>

                    <div className="rounded-2xl border border-slate-200 p-4">
                        <p className="mb-3 text-xs font-bold uppercase tracking-wide text-slate-500">Delivery progress</p>
                        <ol className="space-y-3">
                            {STEP_ORDER.map((s, i) => {
                                const done = stepIdx >= i;
                                const entry = [...history].reverse().find((h) => h.status === s);
                                return (
                                    <li key={s} className="flex items-start gap-3">
                                        <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-full text-xs font-bold ${done ? 'bg-emerald-500 text-white' : 'bg-slate-100 text-slate-400'}`}>
                                            {done ? <Check size={14} /> : i + 1}
                                        </span>
                                        <div>
                                            <p className={`text-sm font-bold ${done ? 'text-slate-900' : 'text-slate-400'}`}>{STEP_LABEL[s]}</p>
                                            {entry && <p className="text-[11px] text-slate-500">{fmtTime(entry.at)}</p>}
                                        </div>
                                    </li>
                                );
                            })}
                        </ol>
                    </div>
                </div>
            </div>
        </Modal>
    );
}

/* ---------------- Dashboard ---------------- */

function DeliveryDashboardInner() {
    const sp = useSearchParams();
    const tab = ['new', 'active', 'completed'].includes(sp?.get('tab')) ? sp.get('tab') : 'new';

    const [data, setData] = useState(null);
    const [refreshing, setRefreshing] = useState(false);
    const [busyId, setBusyId] = useState(null);
    const [track, setTrack] = useState({ id: null, open: false });
    const [payId, setPayId] = useState(null);

    const load = useCallback(async () => {
        setRefreshing(true);
        try {
            setData(await api('/delivery/orders'));
        } catch (e) {
            toast.error(e.message);
        } finally {
            setRefreshing(false);
        }
    }, []);

    const hasActive = (data?.active || []).length > 0;
    const { position, gpsError } = useLocationBroadcast(hasActive);

    useEffect(() => {
        load();
        const t = setInterval(load, 15000);
        window.addEventListener('bt:delivery-activity', load);
        return () => {
            clearInterval(t);
            window.removeEventListener('bt:delivery-activity', load);
        };
    }, [load]);

    const run = useCallback(async (order, path, fallbackMsg, body = {}) => {
        setBusyId(order._id);
        try {
            const res = await api(`/delivery/orders/${order._id}/${path}`, { method: 'POST', body });
            toast.success(res?.message || fallbackMsg);
            notifyChange();
        } catch (e) {
            toast.error(e.message);
        } finally {
            setBusyId(null);
        }
    }, []);

    if (!data) {
        return (
            <div className="grid min-h-[60vh] w-full place-items-center py-16">
                <div className="flex flex-col items-center gap-2 text-slate-500">
                    <Loader2 className="animate-spin text-blue-600" size={28} />
                    <span className="text-xs font-semibold">Loading delivery orders...</span>
                </div>
            </div>
        );
    }

    const warehouse = data.warehouse;
    const list = data[tab] || [];
    const titles = {
        new: ['New Orders', 'Pending assignments'],
        active: ['Active Orders', 'In progress deliveries'],
        completed: ['Completed Orders', 'Delivered and closed'],
    };
    const [title, desc] = titles[tab];

    const allOrders = [...(data.new || []), ...(data.active || []), ...(data.completed || [])];
    const trackOrder = allOrders.find((o) => o._id === track.id) || null;
    const payOrder = allOrders.find((o) => o._id === payId) || null;

    return (
        <main className="w-full p-4 sm:p-6 lg:p-7">
            <div className="mb-5 flex w-full flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white px-4 py-3.5 shadow-2xs sm:px-6">
                <div>
                    <h1 className="text-lg font-black tracking-tight text-slate-900 sm:text-xl">{title}</h1>
                    <p className="mt-0.5 text-xs font-medium text-slate-500">
                        {desc} · {list.length} {list.length === 1 ? 'order' : 'orders'} · Auto-refreshes every 15s
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    <span
                        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold ${hasActive
                            ? position
                                ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'
                                : 'bg-amber-50 text-amber-700 ring-1 ring-amber-200'
                            : 'bg-slate-100 text-slate-500'
                            }`}
                    >
                        <Radio size={12} className={hasActive && position ? 'animate-pulse' : ''} />
                        {hasActive
                            ? position
                                ? `GPS live · ±${Math.round(position.accuracy || 0)} m`
                                : gpsError || 'Waiting for GPS'
                            : 'GPS standby'}
                    </span>
                    <button
                        type="button"
                        onClick={load}
                        disabled={refreshing}
                        aria-label="Refresh orders"
                        className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 shadow-2xs transition hover:bg-slate-50 active:scale-95 disabled:opacity-50"
                    >
                        <RefreshCw size={14} className={refreshing ? 'animate-spin text-blue-600' : ''} />
                        <span>Refresh</span>
                    </button>
                </div>
            </div>

            {list.length === 0 ? (
                <div className="flex min-h-[360px] w-full flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white px-4 py-16 text-center text-slate-400">
                    <Package className="mb-3 text-slate-300" size={38} />
                    <p className="text-sm font-bold text-slate-700">No orders here right now</p>
                    <p className="mt-1 text-xs text-slate-500">New assignments and updates will appear here automatically.</p>
                </div>
            ) : (
                <div className="grid w-full grid-cols-1 gap-4 lg:grid-cols-2 2xl:grid-cols-3">
                    {list.map((o) => (
                        <OrderCard
                            key={o._id}
                            o={o}
                            warehouse={warehouse}
                            position={position}
                            busy={busyId === o._id}
                            run={run}
                            onTrack={(order) => setTrack({ id: order._id, open: true })}
                            onCollect={(order) => setPayId(order._id)}
                        />
                    ))}
                </div>
            )}

            {trackOrder && (
                <TrackModal
                    key={trackOrder._id}
                    open={track.open}
                    order={trackOrder}
                    warehouse={warehouse}
                    position={position}
                    gpsError={gpsError}
                    busy={busyId === trackOrder._id}
                    run={run}
                    onClose={() => setTrack((t) => ({ ...t, open: false }))}
                    onCollect={(order) => setPayId(order._id)}
                />
            )}

            <CollectPaymentModal
                order={payOrder}
                open={!!payOrder}
                onClose={() => setPayId(null)}
                onPaid={load}
            />
        </main>
    );
}

export default function DeliveryDashboard() {
    return (
        <Suspense
            fallback={
                <div className="grid min-h-[60vh] w-full place-items-center py-16">
                    <Loader2 className="animate-spin text-blue-600" size={28} />
                </div>
            }
        >
            <DeliveryDashboardInner />
        </Suspense>
    );
}







// 'use client';

// import { Suspense, useCallback, useEffect, useRef, useState } from 'react';
// import { useSearchParams } from 'next/navigation';
// import toast from 'react-hot-toast';
// import {
//     Package,
//     MapPin,
//     Phone,
//     Loader2,
//     Check,
//     X,
//     Truck,
//     CheckCircle2,
//     AlertCircle,
//     Map as MapIcon,
//     Navigation,
//     Copy,
//     RefreshCw,
//     Radio,
//     Route as RouteIcon,
// } from 'lucide-react';
// import { api, inr } from '@/lib/api';
// import { useLocationBroadcast } from '@/lib/useLocationBroadcast';
// import { toPoint, haversineKm, estimateMinutes, fmtKm, fmtMin } from '@/lib/geo';
// import Modal from '@/components/Modal';
// import TrackingMap from '@/components/TrackingMap';

// const STATUS_LABEL = {
//     assigned: 'New assignment',
//     accepted: 'Accepted',
//     picked_up: 'Picked up',
//     out_for_delivery: 'Out for delivery',
//     delivered: 'Delivered',
//     rejected: 'Rejected',
// };

// const STATUS_TONE = {
//     assigned: 'bg-blue-50 text-blue-700 border-blue-200',
//     accepted: 'bg-indigo-50 text-indigo-700 border-indigo-200',
//     picked_up: 'bg-amber-50 text-amber-700 border-amber-200',
//     out_for_delivery: 'bg-orange-50 text-orange-700 border-orange-200',
//     delivered: 'bg-emerald-50 text-emerald-700 border-emerald-200',
//     rejected: 'bg-red-50 text-red-700 border-red-200',
// };

// const STEP_ORDER = ['assigned', 'accepted', 'picked_up', 'out_for_delivery', 'delivered'];
// const STEP_LABEL = {
//     assigned: 'Assigned',
//     accepted: 'Accepted',
//     picked_up: 'Picked up',
//     out_for_delivery: 'Out for delivery',
//     delivered: 'Delivered',
// };

// const notifyChange = () => window.dispatchEvent(new Event('bt:delivery-activity'));
// const legFor = (status) => (['assigned', 'accepted'].includes(status) ? 'shop' : 'customer');
// const isLive = (status) => ['accepted', 'picked_up', 'out_for_delivery'].includes(status);
// const fmtTime = (d) => (d ? new Date(d).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : '');

// /* ---------------- Action buttons ---------------- */

// function OrderActions({ order, busy, run }) {
//     const s = order.deliveryStatus;
//     const primary = 'btn w-full !py-2.5 text-sm font-bold';

//     if (s === 'assigned') {
//         return (
//             <div className="flex w-full gap-2">
//                 <button type="button" disabled={busy} onClick={() => run(order, 'accept', 'Order accepted')} className={`${primary} flex-1`}>
//                     {busy ? <Loader2 className="animate-spin" size={16} /> : <Check size={16} />}
//                     <span>Accept</span>
//                 </button>
//                 <button
//                     type="button"
//                     disabled={busy}
//                     onClick={() => {
//                         const reason = window.prompt('Why are you rejecting this order? (optional)') || '';
//                         run(order, 'reject', 'Order rejected', { reason });
//                     }}
//                     className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-red-200 bg-red-50/60 py-2.5 text-sm font-bold text-red-600 transition hover:bg-red-100 disabled:opacity-50"
//                 >
//                     <X size={16} />
//                     <span>Reject</span>
//                 </button>
//             </div>
//         );
//     }

//     if (s === 'accepted') {
//         return (
//             <button type="button" disabled={busy} onClick={() => run(order, 'picked-up', 'Marked as picked up')} className={primary}>
//                 {busy ? <Loader2 className="animate-spin" size={16} /> : <Package size={16} />}
//                 <span>Mark as Picked Up</span>
//             </button>
//         );
//     }

//     if (s === 'picked_up') {
//         return (
//             <button type="button" disabled={busy} onClick={() => run(order, 'out-for-delivery', 'Marked as out for delivery')} className={primary}>
//                 {busy ? <Loader2 className="animate-spin" size={16} /> : <Truck size={16} />}
//                 <span>Mark Out for Delivery</span>
//             </button>
//         );
//     }

//     if (s === 'out_for_delivery') {
//         return (
//             <button
//                 type="button"
//                 disabled={busy}
//                 onClick={() => {
//                     if (window.confirm('Confirm that the order has been handed over to the customer?')) {
//                         run(order, 'delivered', 'Order marked as delivered');
//                     }
//                 }}
//                 className={`${primary} !bg-emerald-600 hover:!bg-emerald-700`}
//             >
//                 {busy ? <Loader2 className="animate-spin" size={16} /> : <CheckCircle2 size={16} />}
//                 <span>Mark as Delivered</span>
//             </button>
//         );
//     }

//     if (s === 'delivered') {
//         return (
//             <p className="flex w-full items-center justify-center gap-1.5 py-1 text-sm font-bold text-emerald-700">
//                 <CheckCircle2 size={16} />
//                 <span>Delivered</span>
//             </p>
//         );
//     }

//     if (s === 'rejected') {
//         return (
//             <p className="flex w-full items-center gap-1.5 py-1 text-sm font-medium text-red-600">
//                 <AlertCircle size={16} />
//                 <span>You rejected this order{order.rejectionReason ? `: ${order.rejectionReason}` : ''}</span>
//             </p>
//         );
//     }

//     return null;
// }

// /* ---------------- Order card ---------------- */

// function OrderCard({ o, warehouse, position, busy, run, onTrack }) {
//     const addr = o.shippingAddress || {};
//     const shop = toPoint(warehouse);
//     const dest = toPoint(addr);
//     const courier = toPoint(position);
//     const leg = legFor(o.deliveryStatus);
//     const target = leg === 'shop' ? shop : dest;
//     const tripKm = haversineKm(shop, dest);
//     const liveKm = haversineKm(courier, target);

//     return (
//         <article className="flex h-full w-full flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs transition-all duration-200 hover:border-slate-300 hover:shadow-sm sm:p-5">
//             <div>
//                 <div className="flex items-start justify-between gap-3">
//                     <div>
//                         <p className="font-mono text-xs font-semibold text-slate-400">Order #{String(o._id || '').slice(-6).toUpperCase()}</p>
//                         <p className="mt-0.5 text-lg font-extrabold tracking-tight text-slate-900">{inr(o.totalPrice)}</p>
//                     </div>
//                     <span className={`shrink-0 rounded-full border px-2.5 py-1 text-xs font-bold ${STATUS_TONE[o.deliveryStatus] || 'border-slate-200 bg-slate-100 text-slate-700'}`}>
//                         {STATUS_LABEL[o.deliveryStatus] || o.deliveryStatus}
//                     </span>
//                 </div>

//                 <div className="mt-3.5 space-y-2.5 border-t border-slate-100 pt-3.5 text-sm text-slate-700">
//                     <p className="flex items-start gap-2.5 leading-relaxed">
//                         <MapPin size={16} className="mt-0.5 shrink-0 text-blue-600" />
//                         <span>
//                             <strong className="font-bold text-slate-900">{addr.name || 'Customer'}</strong> —{' '}
//                             {[addr.address, addr.city, addr.state].filter(Boolean).join(', ')}
//                             {addr.pincode ? ` - ${addr.pincode}` : ''}
//                         </span>
//                     </p>

//                     {addr.phone && (
//                         <a href={`tel:${addr.phone}`} className="inline-flex items-center gap-2 rounded-lg py-0.5 font-semibold text-blue-700 transition hover:text-blue-800 hover:underline">
//                             <Phone size={15} className="shrink-0" />
//                             <span>{addr.phone}</span>
//                         </a>
//                     )}

//                     <div className="flex flex-wrap gap-2">
//                         <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-slate-700">
//                             <RouteIcon size={12} /> Trip {fmtKm(tripKm)}
//                         </span>
//                         <span
//                             className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold ${liveKm != null ? 'bg-blue-50 text-blue-700 ring-1 ring-blue-200' : 'bg-slate-100 text-slate-600'
//                                 }`}
//                         >
//                             <Radio size={12} />
//                             {liveKm != null
//                                 ? `${fmtKm(liveKm)} to ${leg === 'shop' ? 'shop' : 'customer'} · ~${fmtMin(estimateMinutes(liveKm))}`
//                                 : 'Turn on GPS for live distance'}
//                         </span>
//                     </div>

//                     {o.deliveryStatus === 'delivered' && o.deliveryEarning > 0 && (
//                         <p className="rounded-xl border border-emerald-200/80 bg-emerald-50 px-3.5 py-2 text-xs font-bold text-emerald-700">
//                             You earned ₹{o.deliveryEarning} for this delivery
//                         </p>
//                     )}
//                 </div>
//             </div>

//             <div className="mt-4 space-y-2.5 border-t border-slate-100 pt-3.5">
//                 {(isLive(o.deliveryStatus) || o.deliveryStatus === 'assigned') && (
//                     <button
//                         type="button"
//                         onClick={() => onTrack(o)}
//                         className="flex w-full items-center justify-center gap-2 rounded-xl border border-blue-200 bg-blue-50/70 py-2.5 text-sm font-bold text-blue-700 transition hover:bg-blue-100 active:scale-[0.99]"
//                     >
//                         <MapIcon size={16} />
//                         <span>Open live map</span>
//                     </button>
//                 )}
//                 <OrderActions order={o} busy={busy} run={run} />
//             </div>
//         </article>
//     );
// }

// /* ---------------- Live tracking popup ---------------- */

// function TrackModal({ open, order, warehouse, position, gpsError, busy, run, onClose }) {
//     const addr = order.shippingAddress || {};
//     const shop = toPoint(warehouse);
//     const dest = toPoint(addr);
//     const courier = toPoint(position);
//     const leg = legFor(order.deliveryStatus);

//     const fullAddress =
//         [addr.address, addr.landmark, addr.city, addr.state].filter(Boolean).join(', ') + (addr.pincode ? ` - ${addr.pincode}` : '');

//     const target = leg === 'shop' ? shop : dest;
//     const navUrl = target
//         ? `https://www.google.com/maps/dir/?api=1${courier ? `&origin=${courier.lat},${courier.lng}` : ''}&destination=${target.lat},${target.lng}&travelmode=bicycling`
//         : null;

//     const copyAddress = async () => {
//         try {
//             await navigator.clipboard.writeText(fullAddress);
//             toast.success('Address copied');
//         } catch {
//             toast.error('Could not copy the address');
//         }
//     };

//     const history = order.deliveryHistory || [];
//     const stepIdx = STEP_ORDER.indexOf(order.deliveryStatus);

//     return (
//         <Modal
//             open={open}
//             onClose={onClose}
//             size="xl"
//             icon={MapIcon}
//             title={`Live tracking · #${String(order._id).slice(-6).toUpperCase()}`}
//             subtitle={`${STATUS_LABEL[order.deliveryStatus] || order.deliveryStatus} · ${leg === 'shop' ? 'Heading to the shop' : 'Heading to the customer'}`}
//             footer={<OrderActions order={order} busy={busy} run={run} />}
//         >
//             <div className="grid gap-4 lg:grid-cols-[1.35fr_1fr]">
//                 <div>
//                     <TrackingMap
//                         shop={shop}
//                         customer={dest}
//                         courier={courier}
//                         leg={leg}
//                         fitKey={`${order._id}-${leg}`}
//                     />
//                     {!courier && (
//                         <p className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-xs font-medium text-amber-800">
//                             {gpsError || 'Waiting for your GPS. Allow location access so the map can show your position.'}
//                         </p>
//                     )}
//                 </div>

//                 <div className="space-y-3">
//                     <div className="rounded-2xl border border-slate-200 p-4">
//                         <p className="text-sm font-extrabold text-slate-900">{addr.name || 'Customer'}</p>
//                         <p className="mt-1 text-sm leading-relaxed text-slate-600">{fullAddress}</p>
//                         <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3 lg:grid-cols-1 xl:grid-cols-3">
//                             {addr.phone && (
//                                 <a href={`tel:${addr.phone}`} className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-3 py-2.5 text-xs font-bold text-white transition hover:bg-blue-700 active:scale-95">
//                                     <Phone size={14} /> Call
//                                 </a>
//                             )}
//                             {navUrl && (
//                                 <a href={navUrl} target="_blank" rel="noreferrer" className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50 px-3 py-2.5 text-xs font-bold text-blue-700 transition hover:bg-blue-100 active:scale-95">
//                                     <Navigation size={14} /> Navigate
//                                 </a>
//                             )}
//                             <button type="button" onClick={copyAddress} className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-bold text-slate-700 transition hover:bg-slate-50 active:scale-95">
//                                 <Copy size={14} /> Copy
//                             </button>
//                         </div>
//                     </div>

//                     <div className="rounded-2xl border border-slate-200 p-4">
//                         <p className="mb-3 text-xs font-bold uppercase tracking-wide text-slate-500">Delivery progress</p>
//                         <ol className="space-y-3">
//                             {STEP_ORDER.map((s, i) => {
//                                 const done = stepIdx >= i;
//                                 const entry = [...history].reverse().find((h) => h.status === s);
//                                 return (
//                                     <li key={s} className="flex items-start gap-3">
//                                         <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-full text-xs font-bold ${done ? 'bg-emerald-500 text-white' : 'bg-slate-100 text-slate-400'}`}>
//                                             {done ? <Check size={14} /> : i + 1}
//                                         </span>
//                                         <div>
//                                             <p className={`text-sm font-bold ${done ? 'text-slate-900' : 'text-slate-400'}`}>{STEP_LABEL[s]}</p>
//                                             {entry && <p className="text-[11px] text-slate-500">{fmtTime(entry.at)}</p>}
//                                         </div>
//                                     </li>
//                                 );
//                             })}
//                         </ol>
//                     </div>
//                 </div>
//             </div>
//         </Modal>
//     );
// }

// /* ---------------- Dashboard ---------------- */

// function DeliveryDashboardInner() {
//     const sp = useSearchParams();
//     const tab = ['new', 'active', 'completed'].includes(sp?.get('tab')) ? sp.get('tab') : 'new';

//     const [data, setData] = useState(null);
//     const [refreshing, setRefreshing] = useState(false);
//     const [busyId, setBusyId] = useState(null);
//     const [track, setTrack] = useState({ id: null, open: false });

//     const load = useCallback(async () => {
//         setRefreshing(true);
//         try {
//             setData(await api('/delivery/orders'));
//         } catch (e) {
//             toast.error(e.message);
//         } finally {
//             setRefreshing(false);
//         }
//     }, []);

//     const hasActive = (data?.active || []).length > 0;
//     const { position, gpsError } = useLocationBroadcast(hasActive);

//     useEffect(() => {
//         load();
//         const t = setInterval(load, 15000);
//         window.addEventListener('bt:delivery-activity', load);
//         return () => {
//             clearInterval(t);
//             window.removeEventListener('bt:delivery-activity', load);
//         };
//     }, [load]);

//     const run = useCallback(async (order, path, fallbackMsg, body = {}) => {
//         setBusyId(order._id);
//         try {
//             const res = await api(`/delivery/orders/${order._id}/${path}`, { method: 'POST', body });
//             toast.success(res?.message || fallbackMsg);
//             notifyChange();
//         } catch (e) {
//             toast.error(e.message);
//         } finally {
//             setBusyId(null);
//         }
//     }, []);

//     if (!data) {
//         return (
//             <div className="grid min-h-[60vh] w-full place-items-center py-16">
//                 <div className="flex flex-col items-center gap-2 text-slate-500">
//                     <Loader2 className="animate-spin text-blue-600" size={28} />
//                     <span className="text-xs font-semibold">Loading delivery orders...</span>
//                 </div>
//             </div>
//         );
//     }

//     const warehouse = data.warehouse;
//     const list = data[tab] || [];
//     const titles = {
//         new: ['New Orders', 'Pending assignments'],
//         active: ['Active Orders', 'In progress deliveries'],
//         completed: ['Completed Orders', 'Delivered and closed'],
//     };
//     const [title, desc] = titles[tab];
//     const trackOrder = [...(data.new || []), ...(data.active || []), ...(data.completed || [])].find((o) => o._id === track.id) || null;

//     return (
//         <main className="w-full p-4 sm:p-6 lg:p-7">
//             <div className="mb-5 flex w-full flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white px-4 py-3.5 shadow-2xs sm:px-6">
//                 <div>
//                     <h1 className="text-lg font-black tracking-tight text-slate-900 sm:text-xl">{title}</h1>
//                     <p className="mt-0.5 text-xs font-medium text-slate-500">
//                         {desc} · {list.length} {list.length === 1 ? 'order' : 'orders'} · Auto-refreshes every 15s
//                     </p>
//                 </div>

//                 <div className="flex flex-wrap items-center gap-2">
//                     <span
//                         className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold ${hasActive
//                             ? position
//                                 ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'
//                                 : 'bg-amber-50 text-amber-700 ring-1 ring-amber-200'
//                             : 'bg-slate-100 text-slate-500'
//                             }`}
//                     >
//                         <Radio size={12} className={hasActive && position ? 'animate-pulse' : ''} />
//                         {hasActive ? (position ? `GPS live · ±${Math.round(position.accuracy || 0)} m` : gpsError || 'Waiting for GPS') : 'GPS standby'}
//                     </span>
//                     <button
//                         type="button"
//                         onClick={load}
//                         disabled={refreshing}
//                         aria-label="Refresh orders"
//                         className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 shadow-2xs transition hover:bg-slate-50 active:scale-95 disabled:opacity-50"
//                     >
//                         <RefreshCw size={14} className={refreshing ? 'animate-spin text-blue-600' : ''} />
//                         <span>Refresh</span>
//                     </button>
//                 </div>
//             </div>

//             {list.length === 0 ? (
//                 <div className="flex min-h-[360px] w-full flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white px-4 py-16 text-center text-slate-400">
//                     <Package className="mb-3 text-slate-300" size={38} />
//                     <p className="text-sm font-bold text-slate-700">No orders here right now</p>
//                     <p className="mt-1 text-xs text-slate-500">New assignments and updates will appear here automatically.</p>
//                 </div>
//             ) : (
//                 <div className="grid w-full grid-cols-1 gap-4 lg:grid-cols-2 2xl:grid-cols-3">
//                     {list.map((o) => (
//                         <OrderCard
//                             key={o._id}
//                             o={o}
//                             warehouse={warehouse}
//                             position={position}
//                             busy={busyId === o._id}
//                             run={run}
//                             onTrack={(order) => setTrack({ id: order._id, open: true })}
//                         />
//                     ))}
//                 </div>
//             )}

//             {trackOrder && (
//                 <TrackModal
//                     key={trackOrder._id}
//                     open={track.open}
//                     order={trackOrder}
//                     warehouse={warehouse}
//                     position={position}
//                     gpsError={gpsError}
//                     busy={busyId === trackOrder._id}
//                     run={run}
//                     onClose={() => setTrack((t) => ({ ...t, open: false }))}
//                 />
//             )}
//         </main>
//     );
// }

// export default function DeliveryDashboard() {
//     return (
//         <Suspense
//             fallback={
//                 <div className="grid min-h-[60vh] w-full place-items-center py-16">
//                     <Loader2 className="animate-spin text-blue-600" size={28} />
//                 </div>
//             }
//         >
//             <DeliveryDashboardInner />
//         </Suspense>
//     );
// }