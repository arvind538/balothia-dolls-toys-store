'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { Phone, MapPin, Truck, Package, CheckCircle2, Loader2, ArrowLeft } from 'lucide-react';
import { api } from '@/lib/api';
import RouteMapCard from '@/components/RouteMapCard';

const STEPS = [
    ['assigned', 'Order Assigned', Package],
    ['accepted', 'Accepted', CheckCircle2],
    ['picked_up', 'Picked Up', Package],
    ['out_for_delivery', 'Out for Delivery', Truck],
    ['delivered', 'Delivered', CheckCircle2],
];

export default function TrackOrder() {
    const { id } = useParams();
    const [data, setData] = useState(null);

    useEffect(() => {
        const load = () => api(`/orders/${id}/track`).then(setData).catch(() => { });
        load();
        // Refreshes the delivery partner's live position roughly every 15 seconds.
        const t = setInterval(load, 15000);
        return () => clearInterval(t);
    }, [id]);

    if (!data) {
        return (
            <div className="wrap py-16 text-center">
                <Loader2 className="mx-auto animate-spin text-blue-600" />
            </div>
        );
    }

    const idx = STEPS.findIndex(([s]) => s === data.deliveryStatus);
    const courier = data.deliveryBoy?.location?.lat ? data.deliveryBoy.location : null;
    const a = data.shippingAddress || {};
    const mapsHref = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${a.address}, ${a.city}, ${a.state} ${a.pincode}`)}`;

    return (
        <div className="wrap space-y-5 py-6">
            <Link href="/orders" className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-700 hover:underline">
                <ArrowLeft size={15} /> Back to my orders
            </Link>

            <h1 className="text-2xl font-extrabold text-[#0b2a5b]">Track your order</h1>

            {/* Step timeline */}
            <div className="card overflow-x-auto p-4">
                <div className="flex min-w-[500px] items-center">
                    {STEPS.map(([key, label, Icon], i) => {
                        const done = idx >= 0 && i <= idx;
                        return (
                            <div key={key} className="flex flex-1 items-center last:flex-none">
                                <div className="flex flex-col items-center gap-1.5">
                                    <span className={`grid h-10 w-10 place-items-center rounded-full transition-colors ${done ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-400'}`}>
                                        <Icon size={18} />
                                    </span>
                                    <span className={`text-xs font-bold ${done ? 'text-blue-700' : 'text-slate-400'}`}>{label}</span>
                                </div>
                                {i < STEPS.length - 1 && <span className={`mx-2 mb-5 h-1 flex-1 rounded-full transition-colors ${i < idx ? 'bg-blue-600' : 'bg-slate-200'}`} />}
                            </div>
                        );
                    })}
                </div>
            </div>

            {/* Live route, open by default — this IS the main content here, unlike the collapsed admin/delivery-boy card */}
            {idx >= 0 && data.deliveryStatus !== 'delivered' && a.lat && (
                <RouteMapCard
                    origin={data.warehouse}
                    destination={a}
                    courier={courier}
                    mapsHref={mapsHref}
                    defaultOpen
                />
            )}

            {/* Delivery partner contact */}
            {data.deliveryBoy && (
                <div className="card flex items-center justify-between p-4">
                    <div>
                        <p className="text-xs text-slate-500">Your delivery partner</p>
                        <p className="font-bold text-slate-900">{data.deliveryBoy.name}</p>
                        {data.deliveryBoy.vehicleNumber && <p className="text-xs text-slate-500">{data.deliveryBoy.vehicleNumber}</p>}
                    </div>
                    {data.deliveryBoy.phone && (
                        <a href={`tel:${data.deliveryBoy.phone}`} className="btn"><Phone size={15} /> Call</a>
                    )}
                </div>
            )}

            <div className="card flex items-start gap-2 p-4 text-sm text-slate-600">
                <MapPin size={16} className="mt-0.5 shrink-0 text-orange-500" />
                <span>{a.address}, {a.city}, {a.state} - {a.pincode}</span>
            </div>
        </div>
    );
}