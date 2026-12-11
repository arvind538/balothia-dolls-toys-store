'use client';
import { useEffect, useState } from 'react';
import { Bike, Phone, Loader2, RefreshCw, Check, Clock, X, Navigation, Map as MapIcon, ChevronDown, Route as RouteIcon } from 'lucide-react';
import toast from 'react-hot-toast';
import { api } from '@/lib/api';
import { dateTime } from '@/lib/format';
import { toPoint, fmtKm, fmtMin } from '@/lib/geo';
import TrackingMap from '@/components/TrackingMap';
import { useLiveRider } from '@/hooks/useLiveRider';

const VEHICLE = {
    cycle: { label: 'Cycle', icon: '🚲', travel: 'bicycling' },
    motorcycle: { label: 'Motorcycle', icon: '🛵', travel: 'driving' },
    car: { label: 'Car', icon: '🚗', travel: 'driving' },
};
const vehicleOf = (v) => VEHICLE[v] || VEHICLE.motorcycle;

const ACTIVE = ['assigned', 'accepted', 'picked_up', 'out_for_delivery'];
const SHOP_LEG = ['assigned', 'accepted'];
const CAN_REASSIGN = ['assigned', 'accepted'];
const RIDER_FRESH_MS = 90000;

const STATUS_PILL = {
    assigned: 'border-blue-200 bg-blue-50 text-blue-700',
    accepted: 'border-indigo-200 bg-indigo-50 text-indigo-700',
    picked_up: 'border-amber-200 bg-amber-50 text-amber-700',
    out_for_delivery: 'border-orange-200 bg-orange-50 text-orange-700',
    delivered: 'border-emerald-200 bg-emerald-50 text-emerald-700',
    rejected: 'border-rose-200 bg-rose-50 text-rose-700',
};

const STATUS_LABEL = {
    assigned: 'Waiting for acceptance',
    accepted: 'Accepted · heading to shop',
    picked_up: 'Picked up · heading to customer',
    out_for_delivery: 'Out for delivery',
    delivered: 'Delivered',
    rejected: 'Rejected',
};

function AssignForm({ orderId, onAssigned, onCancel }) {
    const [boys, setBoys] = useState(null);
    const [selected, setSelected] = useState('');
    const [busy, setBusy] = useState(false);

    useEffect(() => {
        api('/admin/delivery-boys')
            .then((res) => setBoys(Array.isArray(res) ? res : res?.items || []))
            .catch(() => setBoys([]));
    }, []);

    const chosen = boys?.find((b) => b._id === selected) || null;

    const assign = async () => {
        if (!selected) return toast.error('Please choose a delivery partner');
        setBusy(true);
        try {
            await api(`/admin/orders/${orderId}/assign-delivery`, {
                method: 'POST',
                body: { deliveryBoyId: selected },
            });
            toast.success(`Order assigned to ${chosen?.name || 'the partner'}`);
            onAssigned?.();
        } catch (e) {
            toast.error(e.message);
        } finally {
            setBusy(false);
        }
    };

    return (
        <div className="space-y-3">
            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
                <select
                    value={selected}
                    onChange={(e) => setSelected(e.target.value)}
                    disabled={!boys}
                    className="h-10 flex-1 rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-700 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 disabled:opacity-50"
                >
                    <option value="">{boys ? 'Choose a delivery partner' : 'Loading delivery partners…'}</option>
                    {boys?.map((b) => {
                        const v = vehicleOf(b.vehicleType);
                        return (
                            <option key={b._id} value={b._id} disabled={b.isAvailable === false}>
                                {v.icon} {b.name} · {v.label} · {b.activeOrders} active
                                {b.isAvailable === false ? ' (unavailable)' : ''}
                            </option>
                        );
                    })}
                    {boys?.length === 0 && <option disabled>No delivery partners added yet</option>}
                </select>

                <div className="flex gap-2">
                    <button
                        type="button"
                        onClick={assign}
                        disabled={busy || !boys || boys.length === 0}
                        className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#0b2a5b] px-4 text-sm font-bold text-white shadow-xs transition hover:bg-blue-900 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        {busy ? <Loader2 size={15} className="animate-spin" /> : <Bike size={15} />}
                        <span>Assign</span>
                    </button>
                    {onCancel && (
                        <button
                            type="button"
                            onClick={onCancel}
                            className="inline-flex h-10 items-center rounded-xl border border-slate-200 px-3 text-sm font-semibold text-slate-500 transition hover:bg-slate-50 active:scale-95"
                        >
                            Cancel
                        </button>
                    )}
                </div>
            </div>

            {chosen && (
                <div className="flex items-center gap-2.5 rounded-xl bg-blue-50/60 px-3 py-2 text-xs text-slate-600 ring-1 ring-blue-100">
                    <span className="text-base">{vehicleOf(chosen.vehicleType).icon}</span>
                    <span>
                        <b className="text-slate-900">{chosen.name}</b> · {vehicleOf(chosen.vehicleType).label}
                        {chosen.vehicleNumber ? ` · ${chosen.vehicleNumber}` : ''} · {chosen.activeOrders} active
                    </span>
                </div>
            )}
        </div>
    );
}

export default function DeliveryAssign({ order, warehouse = null, onAssigned }) {
    const [reassigning, setReassigning] = useState(false);
    const [mapOpen, setMapOpen] = useState(true);
    const [track, setTrack] = useState(null);
    const [, setTick] = useState(0);

    const status = order.deliveryStatus;
    const boyObj = order.deliveryBoy && typeof order.deliveryBoy === 'object' ? order.deliveryBoy : null;
    const boyId = boyObj?._id || (typeof order.deliveryBoy === 'string' ? order.deliveryBoy : null);
    const hasPartner = Boolean(boyId) && status !== 'rejected';
    const isActive = ACTIVE.includes(status);

    // Socket first, with the HTTP fallback inside the hook. Only runs while the rider is working on this order.
    const live = useLiveRider(order._id, { admin: true, enabled: hasPartner && isActive });

    // The warehouse comes from the parent page when it is passed. Otherwise it is read once from the track endpoint.
    useEffect(() => {
        if (warehouse || !hasPartner) return undefined;
        let alive = true;
        api(`/admin/orders/${order._id}/track`)
            .then((t) => {
                if (alive) setTrack(t);
            })
            .catch(() => { });
        return () => {
            alive = false;
        };
    }, [order._id, warehouse, hasPartner, boyId]);

    // Refreshes the "updated Xs ago" label every 5 seconds.
    useEffect(() => {
        const t = setInterval(() => setTick((n) => n + 1), 5000);
        return () => clearInterval(t);
    }, []);

    const shop = toPoint(warehouse || track?.warehouse);
    const dest = toPoint(order.shippingAddress);
    const boy = boyObj || track?.deliveryBoy || null;
    const vehicle = vehicleOf(boy?.vehicleType);

    // Rider point: live socket value first, then the last saved location on the partner record.
    const loc = boy?.location;
    const savedRider =
        isActive && loc?.lat != null
            ? {
                lat: loc.lat,
                lng: loc.lng,
                vehicle: boy?.vehicleType,
                at: loc.updatedAt ? new Date(loc.updatedAt).getTime() : 0,
            }
            : null;
    const rider = isActive ? live.rider || savedRider : null;

    const secAgo = rider?.at ? Math.max(0, Math.round((Date.now() - rider.at) / 1000)) : null;
    const fresh = secAgo != null && secAgo * 1000 < RIDER_FRESH_MS;

    const leg = rider && SHOP_LEG.includes(status) ? 'shop' : 'customer';
    const target = leg === 'shop' ? shop : dest;
    const from = rider || shop;

    const routeInfo = order.routeInfo?.distanceM ? order.routeInfo : track?.routeInfo || null;

    const navUrl = target
        ? `https://www.google.com/maps/dir/?api=1${from ? `&origin=${from.lat},${from.lng}` : ''}&destination=${target.lat},${target.lng}&travelmode=${vehicle.travel}`
        : null;

    /* ---------- Not assigned, rejected, or choosing a new partner ---------- */
    if (!hasPartner || reassigning) {
        return (
            <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs sm:p-5">
                <h2 className="mb-3 flex items-center gap-2 text-sm font-extrabold uppercase tracking-wider text-slate-600">
                    <Bike size={15} className="text-blue-600" />
                    <span>Delivery assignment</span>
                </h2>

                {status === 'rejected' && (
                    <p className="mb-3 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50/70 px-3.5 py-2.5 text-sm font-semibold text-rose-700">
                        <X size={15} className="mt-0.5 shrink-0" />
                        <span>
                            {boy?.name || 'The previous partner'} rejected this order
                            {order.rejectionReason ? `: "${order.rejectionReason}"` : ''}. Please assign another partner.
                        </span>
                    </p>
                )}

                <AssignForm
                    orderId={order._id}
                    onAssigned={() => {
                        setReassigning(false);
                        onAssigned?.();
                    }}
                    onCancel={reassigning ? () => setReassigning(false) : undefined}
                />
            </div>
        );
    }

    /* ---------- Partner assigned ---------- */
    return (
        <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs sm:p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h2 className="flex items-center gap-2 text-sm font-extrabold uppercase tracking-wider text-slate-600">
                    <Bike size={15} className="text-blue-600" />
                    <span>Delivery assignment</span>
                </h2>

                <div className="flex flex-wrap items-center gap-2">
                    {isActive && (
                        <span
                            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold ${fresh
                                ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'
                                : rider
                                    ? 'bg-amber-50 text-amber-700 ring-1 ring-amber-200'
                                    : 'bg-slate-100 text-slate-500'
                                }`}
                        >
                            <span className={`h-1.5 w-1.5 rounded-full ${fresh ? 'animate-pulse bg-emerald-500' : rider ? 'bg-amber-500' : 'bg-slate-400'}`} />
                            {fresh ? `Live · ${secAgo}s ago` : rider ? `Last seen ${secAgo}s ago` : 'Waiting for GPS'}
                        </span>
                    )}
                    <span className={`rounded-full border px-2.5 py-1 text-xs font-bold ${STATUS_PILL[status] || 'border-slate-200 bg-slate-100 text-slate-600'}`}>
                        {STATUS_LABEL[status] || status}
                    </span>
                </div>
            </div>

            {/* Partner card */}
            <div className="flex items-center justify-between gap-3 rounded-xl bg-slate-50 px-3.5 py-3 transition hover:bg-slate-100/80">
                <div className="flex min-w-0 items-center gap-3">
                    <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-white text-xl ring-1 ring-slate-200">
                        {vehicle.icon}
                    </span>
                    <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-slate-900">{boy?.name || 'Delivery partner'}</p>
                        <p className="truncate text-xs text-slate-500">
                            {vehicle.label}
                            {boy?.vehicleNumber ? ` · ${boy.vehicleNumber}` : ''}
                        </p>
                    </div>
                </div>

                {boy?.phone && (
                    <a
                        href={`tel:${boy.phone}`}
                        className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-blue-700 transition hover:border-blue-300 hover:bg-blue-50 active:scale-95"
                    >
                        <Phone size={13} /> Call
                    </a>
                )}
            </div>

            {/* Saved trip and next leg */}
            <div className="mt-3 grid grid-cols-2 gap-2.5">
                <div className="rounded-xl border border-blue-200 bg-blue-50/60 p-3">
                    <p className="text-[10px] font-bold uppercase tracking-wide text-slate-500">Trip (saved route)</p>
                    <p className="mt-1 text-base font-black text-slate-900">{routeInfo ? fmtKm(routeInfo.distanceM / 1000) : '—'}</p>
                    <p className="truncate text-[11px] text-slate-500">
                        {routeInfo
                            ? `${fmtMin(Math.round((routeInfo.durationS || 0) / 60))} · ${vehicleOf(routeInfo.mode).label}`
                            : 'Not saved yet'}
                    </p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3">
                    <p className="text-[10px] font-bold uppercase tracking-wide text-slate-500">Next leg</p>
                    <p className="mt-1 text-base font-black text-slate-900">{leg === 'shop' ? 'To shop' : 'To customer'}</p>
                    <p className="truncate text-[11px] text-slate-500">
                        {rider ? (fresh ? 'Live GPS' : 'Last known GPS') : 'Rider GPS not available'}
                    </p>
                </div>
            </div>

            {/* Map (collapsible) */}
            <button
                type="button"
                onClick={() => setMapOpen((v) => !v)}
                aria-expanded={mapOpen}
                className="mt-3 flex w-full items-center justify-between rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-bold text-slate-700 transition hover:bg-slate-50 active:scale-[0.99]"
            >
                <span className="inline-flex items-center gap-2">
                    <MapIcon size={14} className="text-blue-600" />
                    {mapOpen ? 'Hide live map' : 'Show live map'}
                </span>
                <ChevronDown size={15} className={`text-slate-400 transition-transform duration-200 ${mapOpen ? 'rotate-180' : ''}`} />
            </button>

            {mapOpen && (shop || dest) && (
                <div className="mt-3">
                    <TrackingMap
                        shop={shop}
                        customer={dest}
                        courier={rider}
                        vehicle={boy?.vehicleType || 'motorcycle'}
                        leg={leg}
                        fitKey={`admin-${order._id}-${leg}`}
                    />
                </div>
            )}

            {/* Actions */}
            <div className="mt-3 flex flex-wrap items-center gap-2">
                {navUrl && (
                    <a
                        href={navUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-xs font-bold text-blue-700 transition hover:bg-blue-100 active:scale-95"
                    >
                        <Navigation size={13} /> Open in Google Maps
                    </a>
                )}
                {CAN_REASSIGN.includes(status) && (
                    <button
                        type="button"
                        onClick={() => setReassigning(true)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-600 transition hover:bg-slate-50 active:scale-95"
                    >
                        <RefreshCw size={12} /> Reassign
                    </button>
                )}
            </div>

            {/* Timeline */}
            {order.deliveryHistory?.length > 0 && (
                <ul className="mt-3.5 space-y-2 border-t border-slate-100 pt-3.5">
                    {order.deliveryHistory.map((h, i) => (
                        <li key={i} className="flex items-start gap-2.5 text-xs">
                            <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-emerald-50 text-emerald-600">
                                {h.status === 'delivered' ? <Check size={11} /> : <Clock size={11} />}
                            </span>
                            <span className="text-slate-600">
                                <b className="font-semibold text-slate-800">{STATUS_LABEL[h.status]?.split(' ·')[0] || h.status}</b>
                                {h.note ? ` — ${h.note}` : ''}
                                <span className="ml-1.5 text-slate-400">{dateTime(h.at)}</span>
                            </span>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
}