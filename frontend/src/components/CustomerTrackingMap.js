'use client';
import { Bike, Phone } from 'lucide-react';
import TrackingMap from '@/components/TrackingMap';

const STATUS_LINE = {
    assigned: 'Delivery partner assigned',
    accepted: 'Rider accepted and is heading to the shop',
    picked_up: 'Picked up from the shop',
    out_for_delivery: 'Out for delivery, arriving soon',
};

// Before pickup the route goes to the shop. After pickup it goes to the customer.
const legFor = (status) => (['assigned', 'accepted'].includes(status) ? 'shop' : 'customer');

export default function CustomerTrackingMap({
    orderId,
    shop,
    customer,
    courier,
    deliveryStatus,
    partnerName,
    partnerPhone,
    partnerVehicle,
    partnerVehicleType,
}) {
    return (
        <div className="space-y-3">
            <p className="text-sm font-extrabold text-slate-900">{STATUS_LINE[deliveryStatus] || 'Tracking your order'}</p>

            <TrackingMap
                orderId={orderId}
                shop={shop}
                customer={customer}
                courier={courier}
                vehicle={partnerVehicleType}
                leg={legFor(deliveryStatus)}
                fitKey={`customer-${deliveryStatus}`}
            />

            <div className="flex flex-col gap-2.5 rounded-xl border border-blue-200 bg-blue-50/70 p-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex min-w-0 items-center gap-2.5">
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-blue-600 text-white">
                        <Bike size={16} />
                    </span>
                    <div className="min-w-0">
                        <p className="truncate text-sm font-extrabold text-slate-900">{partnerName || 'Rider being assigned'}</p>
                        {partnerVehicle && (
                            <p className="truncate text-[11px] font-semibold uppercase text-slate-500">{partnerVehicle}</p>
                        )}
                    </div>
                </div>
                {partnerPhone && (
                    <a
                        href={`tel:${partnerPhone}`}
                        className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-700 active:scale-[0.99]"
                    >
                        <Phone size={15} /> Call rider
                    </a>
                )}
            </div>
        </div>
    );
}












// 'use client';
// import { useEffect, useState } from 'react';
// import { Bike, Phone, Radio } from 'lucide-react';
// import TrackingMap from '@/components/TrackingMap';
// import { toPoint } from '@/lib/geo';

// const STATUS_LINE = {
//     assigned: 'Delivery partner assigned',
//     accepted: 'Rider accepted and is heading to the shop',
//     picked_up: 'Picked up from the shop',
//     out_for_delivery: 'Out for delivery, arriving soon',
// };

// export default function CustomerTrackingMap({
//     shop,
//     customer,
//     courier,
//     deliveryStatus,
//     partnerName,
//     partnerPhone,
//     partnerVehicle,
//     lastUpdatedAt,
// }) {
//     const courierP = toPoint(courier);

//     // Before pickup the route goes to the shop, after pickup it goes to the customer.
//     const leg = ['assigned', 'accepted'].includes(deliveryStatus) ? 'shop' : 'customer';

//     // Refreshes the "updated Xs ago" label every 5 seconds.
//     const [, tick] = useState(0);
//     useEffect(() => {
//         const t = setInterval(() => tick((n) => n + 1), 5000);
//         return () => clearInterval(t);
//     }, []);
//     const ago = lastUpdatedAt
//         ? Math.max(0, Math.round((Date.now() - new Date(lastUpdatedAt).getTime()) / 1000))
//         : null;

//     return (
//         <div className="space-y-3">
//             <div className="flex flex-wrap items-center justify-between gap-2">
//                 <p className="text-sm font-extrabold text-slate-900">{STATUS_LINE[deliveryStatus] || 'Tracking your order'}</p>
//                 <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700 ring-1 ring-emerald-200">
//                     <span className="relative flex h-2 w-2">
//                         <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
//                         <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
//                     </span>
//                     {courierP ? `Live · updated ${ago ?? 0}s ago` : 'Waiting for live location'}
//                 </span>
//             </div>

//             <TrackingMap
//                 shop={shop}
//                 customer={customer}
//                 courier={courierP}
//                 leg={leg}
//                 fitKey={`customer-${deliveryStatus}`}
//             />

//             <div className="flex flex-col gap-2.5 rounded-xl border border-blue-200 bg-blue-50/70 p-3 sm:flex-row sm:items-center sm:justify-between">
//                 <div className="flex min-w-0 items-center gap-2.5">
//                     <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-blue-600 text-white">
//                         <Bike size={16} />
//                     </span>
//                     <div className="min-w-0">
//                         <p className="truncate text-sm font-extrabold text-slate-900">{partnerName || 'Rider being assigned'}</p>
//                         {partnerVehicle && (
//                             <p className="truncate text-[11px] font-semibold uppercase text-slate-500">{partnerVehicle}</p>
//                         )}
//                     </div>
//                 </div>
//                 {partnerPhone && (
//                     <a
//                         href={`tel:${partnerPhone}`}
//                         className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-700 active:scale-[0.99]"
//                     >
//                         <Phone size={15} /> Call rider
//                     </a>
//                 )}
//             </div>

//             <p className="flex items-center gap-1.5 text-[11px] text-slate-400">
//                 <Radio size={11} /> Rider location updates automatically while the order is on the way.
//             </p>
//         </div>
//     );
// }























// // 'use client';
// // import dynamic from 'next/dynamic';
// // import { useEffect, useState } from 'react';
// // import { Loader2, Radio, Bike, Phone, MapPin, Clock } from 'lucide-react';
// // import { useRoute } from '@/components/TrackingMap';
// // import { toPoint, haversineKm, estimateMinutes, fmtKm, fmtMin } from '@/lib/geo';

// // const MapInner = dynamic(() => import('@/components/MapInner'), {
// //     ssr: false,
// //     loading: () => (
// //         <div className="grid h-full w-full place-items-center bg-slate-50">
// //             <Loader2 className="animate-spin text-emerald-600" size={22} />
// //         </div>
// //     ),
// // });

// // // Customer tracking map. The courier's live position comes from the server, refreshed every 15 seconds.
// // // Before pickup the route is shop → customer, and after the rider has picked up the parcel it stays the same,
// // // because the courier is already on their way to the customer.
// // export default function CustomerTrackingMap({ shop, customer, courier, deliveryStatus, partnerName, partnerPhone, partnerVehicle, lastUpdatedAt }) {
// //     const shopP = toPoint(shop);
// //     const custP = toPoint(customer);
// //     const courierP = toPoint(courier);

// //     // From the courier if we know it, otherwise from the shop.
// //     const from = courierP || shopP;
// //     const to = custP;
// //     const { route, routing } = useRoute(from, to);

// //     const straight = haversineKm(from, to);
// //     const legKm = route?.distanceKm ?? straight;
// //     const legMin = route?.durationMin ?? estimateMinutes(straight);

// //     const [, force] = useState(0);
// //     useEffect(() => {
// //         const t = setInterval(() => force((n) => n + 1), 1000);
// //         return () => clearInterval(t);
// //     }, []);
// //     const ago = lastUpdatedAt ? Math.max(0, Math.round((Date.now() - new Date(lastUpdatedAt).getTime()) / 1000)) : null;

// //     const statusLine = {
// //         assigned: 'Delivery partner assigned',
// //         accepted: 'Delivery partner accepted your order',
// //         picked_up: 'Picked up from the shop',
// //         out_for_delivery: 'Out for delivery, arriving soon',
// //     }[deliveryStatus] || 'Tracking your order';

// //     return (
// //         <div className="space-y-3">
// //             <div className="flex flex-wrap items-center justify-between gap-2">
// //                 <p className="text-sm font-extrabold text-slate-900">{statusLine}</p>
// //                 <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700 ring-1 ring-emerald-200">
// //                     <span className="relative flex h-2 w-2">
// //                         <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
// //                         <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
// //                     </span>
// //                     {courierP ? `Live · updated ${ago ?? 0}s ago` : 'Waiting for live location'}
// //                 </span>
// //             </div>

// //             <div className="relative h-[52vh] min-h-[300px] w-full overflow-hidden rounded-2xl border border-slate-200 bg-slate-50 sm:h-[400px]">
// //                 <MapInner
// //                     origin={shopP}
// //                     destination={custP}
// //                     courier={courierP}
// //                     routeCoords={route?.coords}
// //                     fitKey={`customer-${deliveryStatus}-${courierP ? 'live' : 'nogps'}`}
// //                     labels={{ origin: 'Shop', destination: 'You' }}
// //                 />
// //                 {routing && (
// //                     <span className="absolute left-3 top-3 z-[500] rounded-full bg-white/95 px-3 py-1 text-[11px] font-bold text-slate-600 shadow">
// //                         Finding best route…
// //                     </span>
// //                 )}
// //             </div>

// //             <div className="grid grid-cols-3 gap-2.5">
// //                 <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3">
// //                     <p className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wide text-slate-500">
// //                         <Clock size={11} /> ETA
// //                     </p>
// //                     <p className="mt-1 text-base font-black text-slate-900 sm:text-lg">{courierP ? fmtMin(legMin) : '—'}</p>
// //                     <p className="truncate text-[11px] text-slate-500">{courierP ? `${fmtKm(legKm)} away` : 'Once the rider starts'}</p>
// //                 </div>
// //                 <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
// //                     <p className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wide text-slate-500">
// //                         <MapPin size={11} /> Shop to you
// //                     </p>
// //                     <p className="mt-1 text-base font-black text-slate-900 sm:text-lg">{fmtKm(haversineKm(shopP, custP))}</p>
// //                     <p className="truncate text-[11px] text-slate-500">Total distance</p>
// //                 </div>
// //                 <div className="rounded-xl border border-blue-200 bg-blue-50 p-3">
// //                     <p className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wide text-slate-500">
// //                         <Bike size={11} /> Rider
// //                     </p>
// //                     <p className="mt-1 truncate text-sm font-black text-slate-900 sm:text-base">{partnerName || 'Assigning'}</p>
// //                     {partnerVehicle && <p className="truncate text-[11px] font-semibold uppercase text-slate-500">{partnerVehicle}</p>}
// //                 </div>
// //             </div>

// //             {partnerPhone && (
// //                 <a
// //                     href={`tel:${partnerPhone}`}
// //                     className="flex items-center justify-center gap-2 rounded-xl bg-emerald-600 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-700 active:scale-[0.99]"
// //                 >
// //                     <Phone size={15} /> Call delivery partner
// //                 </a>
// //             )}
// //         </div>
// //     );
// // }