'use client';
import { useEffect, useState } from 'react';
import { Bike, Phone, Loader2, RefreshCw, Check, Clock, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { api } from '@/lib/api';
import { dateTime } from '@/lib/format';
import RouteMapCard from '@/components/RouteMapCard';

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
    accepted: 'Accepted',
    picked_up: 'Picked up',
    out_for_delivery: 'Out for delivery',
    delivered: 'Delivered',
    rejected: 'Rejected',
};

function AssignForm({ orderId, onAssigned, canCancel, onCancel }) {
    const [boys, setBoys] = useState(null);
    const [selected, setSelected] = useState('');
    const [busy, setBusy] = useState(false);

    useEffect(() => {
        api('/admin/delivery-boys')
            .then(setBoys)
            .catch(() => setBoys([]));
    }, []);

    const assign = async () => {
        if (!selected) return toast.error('Please choose a delivery partner');
        setBusy(true);
        try {
            await api(`/admin/orders/${orderId}/assign-delivery`, {
                method: 'POST',
                body: { deliveryBoyId: selected },
            });
            toast.success('Order assigned to the delivery partner');
            onAssigned();
        } catch (e) {
            toast.error(e.message);
        } finally {
            setBusy(false);
        }
    };

    return (
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
            <select
                value={selected}
                onChange={(e) => setSelected(e.target.value)}
                disabled={!boys}
                className="h-10 flex-1 rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-700 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 disabled:opacity-50"
            >
                <option value="">{boys ? 'Choose a delivery partner' : 'Loading delivery partners…'}</option>
                {boys?.map((b) => (
                    <option key={b._id} value={b._id}>
                        {b.name} · {b.activeOrders} active order{b.activeOrders === 1 ? '' : 's'}
                    </option>
                ))}
                {boys?.length === 0 && <option disabled>No delivery partners added yet</option>}
            </select>
            <div className="flex gap-2">
                <button
                    type="button"
                    onClick={assign}
                    disabled={busy || boys?.length === 0}
                    className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#0b2a5b] px-4 text-sm font-bold text-white shadow-xs transition hover:bg-blue-900 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
                >
                    {busy ? <Loader2 size={15} className="animate-spin" /> : <Bike size={15} />}
                    <span>Assign</span>
                </button>
                {canCancel && (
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
    );
}

export default function DeliveryAssign({ order, onAssigned, warehouse = null }) {
    const [reassigning, setReassigning] = useState(false);
    const d = order.deliveryBoy;
    const status = order.deliveryStatus;

    // Resolve warehouse/origin coordinates safely
    const origin = warehouse || order.warehouse || order.origin || null;
    const dest = order.shippingAddress;

    // Build Google Maps directions link if coordinates exist
    const mapsHref =
        dest?.lat && dest?.lng
            ? `https://www.google.com/maps/dir/?api=1${origin?.lat && origin?.lng ? `&origin=${origin.lat},${origin.lng}` : ''
            }&destination=${dest.lat},${dest.lng}`
            : undefined;

    // Nothing assigned yet, or showing the "choose a new partner" form.
    if (!d || status === 'rejected' || reassigning) {
        return (
            <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs sm:p-5">
                <h2 className="mb-3 flex items-center gap-2 text-sm font-extrabold uppercase tracking-wider text-slate-600">
                    <Bike size={15} className="text-blue-600" />
                    <span>Delivery assignment</span>
                </h2>

                {status === 'rejected' && !reassigning && (
                    <p className="mb-3 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50/70 px-3.5 py-2.5 text-sm font-semibold text-rose-700">
                        <X size={15} className="shrink-0" />
                        <span>
                            {d?.name || 'The previous delivery partner'} rejected this order
                            {order.rejectionReason ? `: "${order.rejectionReason}"` : ''}. Please assign another partner.
                        </span>
                    </p>
                )}

                <AssignForm
                    orderId={order._id}
                    onAssigned={() => {
                        setReassigning(false);
                        onAssigned();
                    }}
                    canCancel={reassigning}
                    onCancel={() => setReassigning(false)}
                />
            </div>
        );
    }

    // A partner is assigned: show their details, current status, and a timeline.
    return (
        <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs sm:p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h2 className="flex items-center gap-2 text-sm font-extrabold uppercase tracking-wider text-slate-600">
                    <Bike size={15} className="text-blue-600" />
                    <span>Delivery assignment</span>
                </h2>
                <span
                    className={`rounded-full border px-2.5 py-1 text-xs font-bold ${STATUS_PILL[status] || 'border-slate-200 bg-slate-100 text-slate-600'
                        }`}
                >
                    {STATUS_LABEL[status] || status}
                </span>
            </div>

            <div className="flex items-center justify-between gap-3 rounded-xl bg-slate-50 px-3.5 py-3 transition hover:bg-slate-100/80">
                <div className="flex min-w-0 items-center gap-3">
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-blue-50 text-blue-700">
                        <Bike size={18} />
                    </span>
                    <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-slate-900">{d.name}</p>
                        {d.vehicleNumber && <p className="text-xs text-slate-500">Vehicle: {d.vehicleNumber}</p>}
                    </div>
                </div>
                {d.phone && (
                    <a
                        href={`tel:${d.phone}`}
                        className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-blue-700 transition hover:border-blue-300 hover:bg-blue-50 active:scale-95"
                    >
                        <Phone size={13} /> Call
                    </a>
                )}
            </div>

            {dest?.lat && (
                <div className="mt-3.5 w-full min-w-0">
                    <RouteMapCard
                        origin={origin}
                        destination={dest}
                        courier={d?.location}
                        mapsHref={mapsHref}
                        variant="page"
                        defaultOpen
                    />
                </div>
            )}

            {order.deliveryHistory?.length > 0 && (
                <ul className="mt-3.5 space-y-2 border-t border-slate-100 pt-3.5">
                    {order.deliveryHistory.map((h, i) => (
                        <li key={i} className="flex items-start gap-2.5 text-xs">
                            <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-emerald-50 text-emerald-600">
                                {h.status === 'delivered' ? <Check size={11} /> : <Clock size={11} />}
                            </span>
                            <span className="text-slate-600">
                                <b className="font-semibold text-slate-800">{STATUS_LABEL[h.status] || h.status}</b>
                                {h.note ? ` — ${h.note}` : ''}
                                <span className="ml-1.5 text-slate-400">{dateTime(h.at)}</span>
                            </span>
                        </li>
                    ))}
                </ul>
            )}

            {!['delivered'].includes(status) && (
                <button
                    type="button"
                    onClick={() => setReassigning(true)}
                    className="mt-3.5 inline-flex items-center gap-1.5 border-t border-slate-100 pt-3 text-xs font-bold text-blue-700 transition hover:underline"
                >
                    <RefreshCw size={12} /> Reassign to a different partner
                </button>
            )}
        </div>
    );
}