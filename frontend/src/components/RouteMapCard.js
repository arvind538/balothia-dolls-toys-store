'use client';
import { useState } from 'react';
import { ChevronDown, Navigation, Route as RouteIcon } from 'lucide-react';
import TrackingMap, { useSmartRoute } from '@/components/TrackingMap';
import { toPoint, fmtKm, fmtMin } from '@/lib/geo';

export default function RouteMapCard({
    origin,
    destination,
    courier,
    orderId,
    vehicle,
    admin = false,
    mapsHref,
    defaultOpen = false,
    variant = 'card',
    leg = 'customer',
}) {
    const [open, setOpen] = useState(defaultOpen);
    const o = toPoint(origin);
    const d = toPoint(destination);

    // Header summary (shop → customer). It is fetched only while the card is open.
    const { route } = useSmartRoute(o, d, vehicle, open);

    if (!o && !d) return null;

    return (
        <div className="w-full min-w-0 overflow-hidden rounded-xl border border-slate-200/90 bg-white">
            <button
                type="button"
                onClick={() => setOpen((v) => !v)}
                aria-expanded={open}
                className="flex w-full items-center justify-between gap-2 bg-slate-50 px-3.5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-100"
            >
                <span className="flex min-w-0 items-center gap-2">
                    <RouteIcon size={15} className="shrink-0 text-blue-600" />
                    <span>View Route</span>
                    {route && (
                        <span className="truncate font-normal text-slate-500">
                            · Trip {fmtKm(route.distanceKm)} · {fmtMin(route.durationMin)}
                        </span>
                    )}
                </span>
                <ChevronDown
                    size={16}
                    className={`shrink-0 text-slate-400 transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
                />
            </button>

            {open && (
                <div className="p-2.5 sm:p-3">
                    <TrackingMap
                        shop={o}
                        customer={d}
                        courier={courier}
                        orderId={orderId}
                        vehicle={vehicle}
                        admin={admin}
                        leg={leg}
                        fitKey={`card-${o?.lat}-${d?.lat}`}
                        variant={variant}
                    />
                    {mapsHref && (
                        <a
                            href={mapsHref}
                            target="_blank"
                            rel="noreferrer"
                            className="mt-2.5 flex items-center justify-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 py-2 text-xs font-bold text-blue-700 transition hover:bg-blue-100"
                        >
                            <Navigation size={12} /> Open turn-by-turn navigation
                        </a>
                    )}
                </div>
            )}
        </div>
    );
}



// 'use client';
// import { useState } from 'react';
// import { ChevronDown, Navigation, Route as RouteIcon } from 'lucide-react';
// import TrackingMap, { useRoute } from '@/components/TrackingMap';
// import { toPoint, fmtKm, fmtMin } from '@/lib/geo';

// export default function RouteMapCard({
//     origin,
//     destination,
//     courier,
//     mapsHref,
//     defaultOpen = false,
//     variant = 'card',
//     leg = 'customer',
// }) {
//     const [open, setOpen] = useState(defaultOpen);
//     const o = toPoint(origin);
//     const d = toPoint(destination);

//     // The header summary (shop → customer) is fetched only while the card is open.
//     const { route } = useRoute(o, d, open);

//     if (!o && !d) return null;

//     return (
//         <div className="w-full min-w-0 overflow-hidden rounded-xl border border-slate-200/90 bg-white">
//             <button
//                 type="button"
//                 onClick={() => setOpen((v) => !v)}
//                 aria-expanded={open}
//                 className="flex w-full items-center justify-between gap-2 bg-slate-50 px-3.5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-100"
//             >
//                 <span className="flex min-w-0 items-center gap-2">
//                     <RouteIcon size={15} className="shrink-0 text-blue-600" />
//                     <span>View Route</span>
//                     {route && (
//                         <span className="truncate font-normal text-slate-500">
//                             · Trip {fmtKm(route.distanceKm)} · {fmtMin(route.durationMin)}
//                         </span>
//                     )}
//                 </span>
//                 <ChevronDown
//                     size={16}
//                     className={`shrink-0 text-slate-400 transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
//                 />
//             </button>

//             {open && (
//                 <div className="p-2.5 sm:p-3">
//                     <TrackingMap
//                         shop={o}
//                         customer={d}
//                         courier={courier}
//                         leg={leg}
//                         fitKey={`card-${o?.lat}-${d?.lat}`}
//                         variant={variant}
//                     />
//                     {mapsHref && (
//                         <a
//                             href={mapsHref}
//                             target="_blank"
//                             rel="noreferrer"
//                             className="mt-2.5 flex items-center justify-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 py-2 text-xs font-bold text-blue-700 transition hover:bg-blue-100"
//                         >
//                             <Navigation size={12} /> Open turn-by-turn navigation
//                         </a>
//                     )}
//                 </div>
//             )}
//         </div>
//     );
// }














// 'use client';
// import { useState } from 'react';
// import { ChevronDown, Navigation, Route as RouteIcon } from 'lucide-react';
// import TrackingMap, { useRoute } from '@/components/TrackingMap';
// import { toPoint } from '@/lib/geo';

// export default function RouteMapCard({ origin, destination, courier, mapsHref, defaultOpen = false }) {
//     const [open, setOpen] = useState(defaultOpen);
//     const o = toPoint(origin);
//     const d = toPoint(destination);
//     const { route } = useRoute(o, d);

//     if (!o && !d) return null;

//     return (
//         <div className="overflow-hidden rounded-xl border border-slate-200/90 bg-white">
//             <button
//                 type="button"
//                 onClick={() => setOpen((v) => !v)}
//                 aria-expanded={open}
//                 className="flex w-full items-center justify-between gap-2 bg-slate-50 px-3.5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-100"
//             >
//                 <span className="flex min-w-0 items-center gap-2">
//                     <RouteIcon size={15} className="shrink-0 text-blue-600" />
//                     <span>View Route</span>
//                     {route && <span className="truncate font-normal text-slate-500">· {route.distanceKm} km · {route.durationMin} min</span>}
//                 </span>
//                 <ChevronDown size={16} className={`shrink-0 text-slate-400 transition-transform duration-200 ${open ? 'rotate-180' : ''}`} />
//             </button>

//             {open && (
//                 <div className="p-2.5">
//                     <TrackingMap shop={o} customer={d} courier={courier} leg="customer" fitKey={`card-${o?.lat}-${d?.lat}`} />
//                     {mapsHref && (
//                         <a
//                             href={mapsHref}
//                             target="_blank"
//                             rel="noreferrer"
//                             className="mt-2.5 flex items-center justify-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 py-2 text-xs font-bold text-blue-700 transition hover:bg-blue-100"
//                         >
//                             <Navigation size={12} /> Open turn-by-turn navigation
//                         </a>
//                     )}
//                 </div>
//             )}
//         </div>
//     );
// }