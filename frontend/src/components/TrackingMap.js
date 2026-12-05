'use client';
import dynamic from 'next/dynamic';
import { useEffect, useRef, useState } from 'react';
import { Loader2, Maximize2, Minimize2, X, Crosshair, Store, Home, Bike } from 'lucide-react';
import { fetchRoute } from '@/lib/route';
import { toPoint, haversineKm, estimateMinutes, fmtKm, fmtMin } from '@/lib/geo';

const MapInner = dynamic(() => import('@/components/MapInner'), {
    ssr: false,
    loading: () => (
        <div className="grid h-full w-full place-items-center bg-slate-50">
            <Loader2 className="animate-spin text-blue-600" size={22} />
        </div>
    ),
});

const FOCUS_BUTTONS = [
    { key: 'fit', label: 'Fit all', icon: Crosshair },
    { key: 'shop', label: 'Shop', icon: Store },
    { key: 'customer', label: 'Customer', icon: Home },
    { key: 'rider', label: 'Rider', icon: Bike },
];

const TONES = {
    slate: 'border-slate-200 bg-slate-50',
    blue: 'border-blue-200 bg-blue-50',
    emerald: 'border-emerald-200 bg-emerald-50',
    amber: 'border-amber-200 bg-amber-50',
};

function Stat({ label, value, sub, tone = 'slate' }) {
    return (
        <div className={`min-w-0 rounded-xl border p-3 ${TONES[tone]}`}>
            <p className="truncate text-[10px] font-bold uppercase tracking-wide text-slate-500">{label}</p>
            <p className="mt-1 text-base font-black text-slate-900 sm:text-lg">{value}</p>
            <p className="truncate text-[11px] text-slate-500">{sub}</p>
        </div>
    );
}

// Fetches a road route only when it is needed: the target changed, the rider moved 60 m or more, or 30 seconds passed.
export function useRoute(from, to, enabled = true) {
    const [route, setRoute] = useState(null);
    const [routing, setRouting] = useState(false);
    const seq = useRef(0);
    const last = useRef({ at: 0, from: null, to: null });

    useEffect(() => {
        const a = toPoint(from);
        const b = toPoint(to);

        if (!enabled || !a || !b) {
            // Reset the cache, so reopening the map fetches a fresh route.
            last.current = { at: 0, from: null, to: null };
            setRoute(null);
            setRouting(false);
            return;
        }

        const straight = haversineKm(a, b);
        if (straight != null && straight < 0.02) {
            setRoute(null);
            setRouting(false);
            return;
        }

        const now = Date.now();
        const prev = last.current;
        const movedM = prev.from ? (haversineKm(prev.from, a) ?? 1) * 1000 : Infinity;
        const sameTarget = !!prev.to && prev.to.lat === b.lat && prev.to.lng === b.lng;
        if (sameTarget && movedM < 60 && now - prev.at < 30000) return;

        last.current = { at: now, from: a, to: b };
        const id = ++seq.current;
        setRouting(true);
        fetchRoute(a, b).then((r) => {
            if (id !== seq.current) return;
            setRoute(r);
            setRouting(false);
        });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [enabled, from?.lat, from?.lng, to?.lat, to?.lng]);

    return { route, routing };
}

export default function TrackingMap({ shop, customer, courier, leg = 'customer', fitKey = 'map', variant = 'card' }) {
    const shopP = toPoint(shop);
    const custP = toPoint(customer);
    const courierP = toPoint(courier);

    // Before pickup the rider travels to the shop; after pickup, to the customer.
    const from = courierP || shopP;
    const target = leg === 'shop' ? shopP : custP;
    const { route, routing } = useRoute(from, target);

    const straight = haversineKm(from, target);
    const legKm = route?.distanceKm ?? straight;
    const legMin = route?.durationMin ?? estimateMinutes(straight);
    const tripKm = haversineKm(shopP, custP);

    const [full, setFull] = useState(false);
    const [focus, setFocus] = useState(null);

    // Escape closes full screen, and page scrolling is locked while it is open.
    useEffect(() => {
        if (!full) return undefined;
        const onKey = (e) => e.key === 'Escape' && setFull(false);
        const prevOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        document.addEventListener('keydown', onKey);
        return () => {
            document.body.style.overflow = prevOverflow;
            document.removeEventListener('keydown', onKey);
        };
    }, [full]);

    const focusTo = (key) => setFocus({ target: key, nonce: Date.now() });
    const available = { fit: true, shop: !!shopP, customer: !!custP, rider: !!courierP };

    const heightCls =
        variant === 'page' ? 'h-[calc(100dvh-230px)] min-h-[440px]' : 'h-[340px] sm:h-[420px]';

    const mapBox = (
        <div
            className={`relative w-full overflow-hidden bg-slate-50 ${full ? 'min-h-0 flex-1' : `${heightCls} rounded-2xl border border-slate-200`
                }`}
        >
            <MapInner
                origin={shopP}
                destination={custP}
                courier={courierP}
                routeCoords={route?.coords}
                fitKey={`${fitKey}-${leg}-${full ? 'full' : 'card'}`}
                labels={{ origin: 'Shop', destination: 'Customer' }}
                focus={focus}
            />

            {/* Focus buttons (top-left) */}
            <div className="absolute left-3 top-3 z-[500] flex max-w-[calc(100%-6rem)] gap-1.5 overflow-x-auto pb-0.5">
                {FOCUS_BUTTONS.map(({ key, label, icon: Icon }) => (
                    <button
                        key={key}
                        type="button"
                        onClick={() => focusTo(key)}
                        disabled={!available[key]}
                        className="inline-flex shrink-0 items-center gap-1 rounded-full bg-white/95 px-2.5 py-1.5 text-[11px] font-bold text-slate-700 shadow ring-1 ring-slate-200 transition hover:bg-slate-50 active:scale-95 disabled:opacity-40"
                    >
                        <Icon size={12} />
                        <span>{label}</span>
                    </button>
                ))}
            </div>

            {/* Routing status and full screen (top-right) */}
            <div className="absolute right-3 top-3 z-[500] flex items-center gap-1.5">
                {routing && (
                    <span className="rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-bold text-slate-600 shadow">Routing…</span>
                )}
                <button
                    type="button"
                    onClick={() => setFull((v) => !v)}
                    aria-label={full ? 'Exit full screen' : 'Open full screen'}
                    className="grid h-8 w-8 place-items-center rounded-full bg-white/95 text-slate-700 shadow ring-1 ring-slate-200 transition hover:bg-slate-50 active:scale-95"
                >
                    {full ? <Minimize2 size={15} /> : <Maximize2 size={15} />}
                </button>
            </div>
        </div>
    );

    const stats = (
        <div className="grid grid-cols-3 gap-2.5">
            <Stat
                tone="blue"
                label={leg === 'shop' ? 'To shop' : 'To customer'}
                value={fmtKm(legKm)}
                sub={routing ? 'Calculating…' : `ETA ${fmtMin(legMin)}`}
            />
            <Stat label="Trip total" value={fmtKm(tripKm)} sub="Shop → customer" />
            <Stat
                tone={courierP ? 'emerald' : 'amber'}
                label="Rider"
                value={courierP ? 'Live' : 'Waiting'}
                sub={courierP ? 'GPS on' : 'No GPS yet'}
            />
        </div>
    );

    if (full) {
        return (
            <div className="fixed inset-0 z-[90] flex flex-col bg-white">
                <div className="flex shrink-0 items-center justify-between gap-3 border-b border-slate-200 px-4 py-3">
                    <div className="min-w-0">
                        <p className="truncate text-sm font-extrabold text-slate-900">
                            Live map · {leg === 'shop' ? 'Heading to shop' : 'Heading to customer'}
                        </p>
                        <p className="text-[11px] text-slate-500">
                            {fmtKm(legKm)} · ETA {fmtMin(legMin)}
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={() => setFull(false)}
                        aria-label="Close full screen"
                        className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
                    >
                        <X size={18} />
                    </button>
                </div>
                <div className="flex min-h-0 flex-1 flex-col p-2">{mapBox}</div>
                <div className="shrink-0 border-t border-slate-200 bg-white p-3">{stats}</div>
            </div>
        );
    }

    return (
        <div className="space-y-3">
            {mapBox}
            {stats}
        </div>
    );
}















// 'use client';
// import dynamic from 'next/dynamic';
// import { useEffect, useRef, useState } from 'react';
// import { Loader2 } from 'lucide-react';
// import { fetchRoute } from '@/lib/route';
// import { toPoint, haversineKm, estimateMinutes, fmtKm, fmtMin } from '@/lib/geo';

// const MapInner = dynamic(() => import('@/components/MapInner'), {
//     ssr: false,
//     loading: () => (
//         <div className="grid h-full w-full place-items-center bg-slate-50">
//             <Loader2 className="animate-spin text-blue-600" size={22} />
//         </div>
//     ),
// });

// // Fetches a new road route only when the target changed, the rider moved 60 m or more, or 30 seconds passed.
// export function useRoute(from, to) {
//     const [route, setRoute] = useState(null);
//     const [routing, setRouting] = useState(false);
//     const seq = useRef(0);
//     const last = useRef({ at: 0, from: null, to: null });

//     useEffect(() => {
//         const a = toPoint(from);
//         const b = toPoint(to);
//         if (!a || !b) {
//             setRoute(null);
//             return;
//         }
//         const straight = haversineKm(a, b);
//         if (straight != null && straight < 0.02) {
//             setRoute(null);
//             return;
//         }

//         const now = Date.now();
//         const prev = last.current;
//         const movedM = prev.from ? (haversineKm(prev.from, a) ?? 1) * 1000 : Infinity;
//         const sameTarget = prev.to && prev.to.lat === b.lat && prev.to.lng === b.lng;
//         if (sameTarget && movedM < 60 && now - prev.at < 30000) return;

//         last.current = { at: now, from: a, to: b };
//         const id = ++seq.current;
//         setRouting(true);
//         fetchRoute(a, b).then((r) => {
//             if (id !== seq.current) return;
//             setRoute(r);
//             setRouting(false);
//         });
//         // eslint-disable-next-line react-hooks/exhaustive-deps
//     }, [from?.lat, from?.lng, to?.lat, to?.lng]);

//     return { route, routing };
// }

// export default function TrackingMap({ shop, customer, courier, leg, fitKey }) {
//     const from = toPoint(courier) || toPoint(shop);
//     const target = leg === 'shop' ? toPoint(shop) : toPoint(customer);
//     const { route, routing } = useRoute(from, target);

//     const straight = haversineKm(from, target);
//     const legKm = route?.distanceKm ?? straight;
//     const legMin = route?.durationMin ?? estimateMinutes(straight);

//     return (
//         <div className="space-y-3">
//             <div className="relative h-[52vh] min-h-[300px] w-full overflow-hidden rounded-2xl border border-slate-200 bg-slate-50 sm:h-[460px]">
//                 <MapInner
//                     origin={shop}
//                     destination={customer}
//                     courier={courier}
//                     routeCoords={route?.coords}
//                     fitKey={fitKey}
//                     labels={{ origin: 'Shop', destination: 'Customer' }}
//                 />
//                 {routing && (
//                     <span className="absolute left-3 top-3 z-[500] rounded-full bg-white/95 px-3 py-1 text-[11px] font-bold text-slate-600 shadow">
//                         Finding best route…
//                     </span>
//                 )}
//             </div>

//             <div className="grid grid-cols-3 gap-2.5">
//                 <div className="rounded-xl border border-blue-200 bg-blue-50 p-3">
//                     <p className="text-[10px] font-bold uppercase tracking-wide text-slate-500">{leg === 'shop' ? 'To shop' : 'To customer'}</p>
//                     <p className="mt-1 text-base font-black text-slate-900 sm:text-lg">{fmtKm(legKm)}</p>
//                     <p className="truncate text-[11px] text-slate-500">ETA {fmtMin(legMin)}</p>
//                 </div>
//                 <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
//                     <p className="text-[10px] font-bold uppercase tracking-wide text-slate-500">Trip total</p>
//                     <p className="mt-1 text-base font-black text-slate-900 sm:text-lg">{fmtKm(haversineKm(shop, customer))}</p>
//                     <p className="truncate text-[11px] text-slate-500">Shop → customer</p>
//                 </div>
//                 <div className={`rounded-xl border p-3 ${courier ? 'border-emerald-200 bg-emerald-50' : 'border-amber-200 bg-amber-50'}`}>
//                     <p className="text-[10px] font-bold uppercase tracking-wide text-slate-500">Your GPS</p>
//                     <p className="mt-1 text-base font-black text-slate-900 sm:text-lg">{courier ? 'Live' : 'Off'}</p>
//                     <p className="truncate text-[11px] text-slate-500">{courier ? 'Tracking you' : 'Allow location'}</p>
//                 </div>
//             </div>
//         </div>
//     );
// }