'use client';
import dynamic from 'next/dynamic';
import { useEffect, useRef, useState } from 'react';
import { Loader2, Maximize2, Minimize2, X, Crosshair, Store, Home, Bike } from 'lucide-react';
import { toPoint, haversineKm, estimateMinutes, fmtKm, fmtMin } from '@/lib/geo';
import { fetchSmartRoute } from '@/lib/routeApi';
import { useLiveRider } from '@/hooks/useLiveRider';

const MapInner = dynamic(() => import('@/components/MapInner'), {
    ssr: false,
    loading: () => (
        <div className="grid h-full w-full place-items-center bg-slate-50">
            <Loader2 className="animate-spin text-blue-600" size={22} />
        </div>
    ),
});

const REROUTE_METERS = 40;
const REROUTE_MS = 15000;
const LIVE_MS = 90 * 1000; // rider updated within 90 seconds: live
const USABLE_MS = 15 * 60 * 1000; // older than this: rider marker and route are hidden

const FOCUS_BUTTONS = [
    { key: 'fit', label: 'Fit all', icon: Crosshair },
    { key: 'shop', label: 'Shop', icon: Store },
    { key: 'customer', label: 'Customer', icon: Home },
    { key: 'rider', label: 'Rider', icon: Bike },
];

const TONES = {
    slate: 'border-slate-200 bg-white',
    blue: 'border-blue-200 bg-blue-50/60',
    emerald: 'border-emerald-200 bg-emerald-50/60',
    amber: 'border-amber-200 bg-amber-50/60',
};

// Returns the rider state from the time of the last update.
function riderStatus(at) {
    if (!at) return { state: 'none', ageS: null, usable: false };
    const ageMs = Math.max(0, Date.now() - at);
    const ageS = Math.round(ageMs / 1000);
    if (ageMs <= LIVE_MS) return { state: 'live', ageS, usable: true };
    if (ageMs <= USABLE_MS) return { state: 'stale', ageS, usable: true };
    return { state: 'offline', ageS, usable: false };
}

const agoLabel = (s) => {
    if (s < 60) return `${s}s ago`;
    if (s < 3600) return `${Math.floor(s / 60)} min ago`;
    return `${Math.floor(s / 3600)} h ago`;
};

function Stat({ label, value, sub, tone = 'slate' }) {
    return (
        <div className={`min-w-0 rounded-xl border p-3 ${TONES[tone]}`}>
            <p className="truncate text-[10px] font-semibold uppercase tracking-wide text-slate-500">{label}</p>
            <p className="mt-1 truncate text-sm font-bold text-slate-900 sm:text-base">{value}</p>
            <p className="mt-0.5 truncate text-[11px] text-slate-500">{sub}</p>
        </div>
    );
}

// Road route, throttled. Recalculates when the target changes, or when the rider moved 40 m and 15 s have passed.
export function useSmartRoute(from, to, vehicle, enabled = true) {
    const [route, setRoute] = useState(null);
    const [routing, setRouting] = useState(false);
    const seq = useRef(0);
    const last = useRef({ at: 0, from: null, to: null });

    useEffect(() => {
        const a = toPoint(from);
        const b = toPoint(to);

        if (!enabled || !a || !b) {
            last.current = { at: 0, from: null, to: null };
            setRoute(null);
            setRouting(false);
            return;
        }

        const now = Date.now();
        const prev = last.current;
        const sameTarget = !!prev.to && prev.to.lat === b.lat && prev.to.lng === b.lng;
        const movedM = prev.from ? (haversineKm(prev.from, a) ?? 0) * 1000 : Infinity;
        if (sameTarget && movedM < REROUTE_METERS && now - prev.at < REROUTE_MS) return;

        last.current = { at: now, from: a, to: b };
        const id = ++seq.current;
        setRouting(true);
        fetchSmartRoute(a, b, vehicle).then((r) => {
            if (id !== seq.current) return;
            setRoute(r);
            setRouting(false);
        });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [enabled, vehicle, from?.lat, from?.lng, to?.lat, to?.lng]);

    return { route, routing };
}

export default function TrackingMap({
    shop,
    customer,
    courier,
    orderId,
    vehicle = 'motorcycle',
    leg = 'customer',
    fitKey = 'map',
    variant = 'card',
    admin = false,
}) {
    const shopP = toPoint(shop);
    const custP = toPoint(customer);

    // With an orderId, the rider position comes live from the socket. Without it, the passed courier is used.
    const live = useLiveRider(orderId, { admin, enabled: Boolean(orderId) });
    const riderRaw = live.rider || courier || null;
    const riderAt = riderRaw?.at ?? (riderRaw?.updatedAt ? new Date(riderRaw.updatedAt).getTime() : null);
    const rs = riderStatus(riderAt);
    const riderPt = rs.usable && riderRaw?.lat != null ? toPoint(riderRaw) : null;
    const riderVehicle = live.rider?.vehicle || vehicle;

    // Re-check the rider's age every 5 seconds, so "Live" turns into "Last seen" on time.
    const [, setTick] = useState(0);
    useEffect(() => {
        const t = setInterval(() => setTick((n) => n + 1), 5000);
        return () => clearInterval(t);
    }, []);

    const from = riderPt || shopP;
    const target = leg === 'shop' ? shopP : custP;
    // The rider-to-shop leg cannot be shown without a usable rider position.
    const legNeedsRider = leg === 'shop' && !riderPt;

    const { route: legRoute, routing } = useSmartRoute(from, target, riderVehicle, !legNeedsRider);
    const { route: tripRoute } = useSmartRoute(shopP, custP, riderVehicle);

    const straight = haversineKm(from, target);
    const legKm = legRoute?.distanceKm ?? straight;
    const legMin = legRoute?.durationMin ?? (straight == null ? null : estimateMinutes(straight));
    const tripKm = tripRoute?.distanceKm ?? haversineKm(shopP, custP);
    const tripMin = tripRoute?.durationMin ?? (tripKm == null ? null : estimateMinutes(tripKm));

    const legKmText = legNeedsRider || legKm == null ? '—' : fmtKm(legKm);
    const legMinText = legNeedsRider || legMin == null ? '—' : fmtMin(legMin);
    const tripKmText = tripKm == null ? '—' : fmtKm(tripKm);
    const tripMinText = tripMin == null ? '' : ` · ${fmtMin(tripMin)}`;

    const [full, setFull] = useState(false);
    const [focus, setFocus] = useState(null);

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
    const available = { fit: true, shop: !!shopP, customer: !!custP, rider: !!riderPt };

    const heightCls =
        variant === 'page' ? 'h-[400px] sm:h-[480px] lg:h-[520px]' : 'h-[320px] sm:h-[400px]';

    const sourceNote = legRoute?.source === 'google' ? 'Traffic aware' : legRoute ? 'Road route' : 'Estimated';

    const riderInfo = {
        live: { value: 'Live', sub: `Updated ${agoLabel(rs.ageS)}`, tone: 'emerald' },
        stale: { value: 'Last seen', sub: agoLabel(rs.ageS), tone: 'amber' },
        offline: { value: 'Offline', sub: rs.ageS != null ? `Last seen ${agoLabel(rs.ageS)}` : 'No GPS signal', tone: 'slate' },
        none: { value: 'Waiting', sub: 'Waiting for GPS', tone: 'amber' },
    }[rs.state];

    const mapBox = (
        <div
            style={{ contain: 'paint' }}
            className={`relative isolate w-full min-w-0 max-w-full overflow-hidden bg-slate-50 ${full ? 'min-h-0 flex-1' : `${heightCls} rounded-xl border border-slate-200`
                }`}
        >
            <MapInner
                origin={shopP}
                destination={custP}
                courier={riderPt}
                vehicle={riderVehicle}
                routeCoords={legRoute?.coords}
                tripCoords={tripRoute?.coords}
                fitKey={`${fitKey}-${leg}-${full ? 'full' : 'card'}`}
                labels={{ origin: 'Shop', destination: 'Customer' }}
                focus={focus}
            />

            {/* Top left: focus buttons. They scroll sideways on small screens instead of overflowing. */}
            <div className="no-scrollbar absolute left-3 top-3 z-[500] flex max-w-[calc(100%-5.5rem)] gap-1.5 overflow-x-auto pb-0.5">
                {FOCUS_BUTTONS.map(({ key, label, icon: Icon }) => (
                    <button
                        key={key}
                        type="button"
                        onClick={() => focusTo(key)}
                        disabled={!available[key]}
                        className="inline-flex shrink-0 items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-medium text-slate-700 shadow-sm transition-colors hover:bg-slate-50 disabled:opacity-40"
                    >
                        <Icon size={12} />
                        <span>{label}</span>
                    </button>
                ))}
            </div>

            {/* Top right: routing badge and full screen toggle */}
            <div className="absolute right-3 top-3 z-[500] flex items-center gap-1.5">
                {routing && (
                    <span className="rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-600 shadow-sm">
                        Routing…
                    </span>
                )}
                <button
                    type="button"
                    onClick={() => setFull((v) => !v)}
                    aria-label={full ? 'Exit full screen' : 'Open full screen'}
                    className="grid h-8 w-8 place-items-center rounded-md border border-slate-200 bg-white text-slate-700 shadow-sm transition-colors hover:bg-slate-50"
                >
                    {full ? <Minimize2 size={15} /> : <Maximize2 size={15} />}
                </button>
            </div>
        </div>
    );

    const stats = (
        <div className="grid grid-cols-3 gap-2">
            <Stat
                tone="blue"
                label={leg === 'shop' ? 'To shop' : 'To customer'}
                value={legKmText}
                sub={
                    legNeedsRider
                        ? 'Rider location needed'
                        : routing
                            ? 'Calculating…'
                            : `${legMinText} · ${sourceNote}`
                }
            />
            <Stat label="Trip total" value={tripKmText} sub={`Shop → customer${tripMinText}`} />
            <Stat tone={riderInfo.tone} label="Rider" value={riderInfo.value} sub={riderInfo.sub} />
        </div>
    );

    if (full) {
        return (
            <div className="fixed inset-0 z-[90] flex flex-col bg-white">
                <div className="flex shrink-0 items-center justify-between gap-3 border-b border-slate-200 px-4 py-3">
                    <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-slate-900">
                            Live map · {leg === 'shop' ? 'Heading to shop' : 'Heading to customer'}
                        </p>
                        <p className="text-[11px] text-slate-500">
                            {legKmText} · ETA {legMinText}
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={() => setFull(false)}
                        aria-label="Close full screen"
                        className="grid h-9 w-9 shrink-0 place-items-center rounded-md text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900"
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
        <div className="isolate min-w-0 max-w-full space-y-3">
            {mapBox}
            {stats}
        </div>
    );
}