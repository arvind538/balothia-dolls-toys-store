'use client';
import { useEffect, useRef, useState } from 'react';
import { MapContainer, TileLayer, Marker, Polyline, ZoomControl, useMap } from 'react-leaflet';
import L from 'leaflet';
import { toPoint } from '@/lib/geo';
import { useGoogleTileUrl } from '@/lib/googleTiles';

const OSM_URL = process.env.NEXT_PUBLIC_TILE_URL || 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';
const OSM_ATTR = '&copy; OpenStreetMap contributors';
const GOOGLE_ATTR = '&copy; Google';

const VEHICLE_ICON = { cycle: '🚲', motorcycle: '🛵', car: '🚗' };

const MAP_TYPES = [
    { key: 'roadmap', label: 'Map' },
    { key: 'satellite', label: 'Satellite' },
];

// Labelled pin (Shop or Customer), drawn with HTML so no image file is needed.
const pinIcon = (color, label) =>
    L.divIcon({
        className: 'bt-pin',
        iconSize: [0, 0],
        html: `<div style="display:flex;flex-direction:column;align-items:center;transform:translate(-50%,-100%)">
      <div style="background:${color};color:#fff;font:700 11px/1 system-ui,sans-serif;padding:6px 10px;border-radius:9999px;box-shadow:0 6px 14px rgba(15,23,42,.28);white-space:nowrap">${label}</div>
      <div style="width:0;height:0;border-left:6px solid transparent;border-right:6px solid transparent;border-top:8px solid ${color}"></div>
    </div>`,
    });

// Rider marker: a white circle with the vehicle icon and a pulse.
const riderIcon = (vehicle) =>
    L.divIcon({
        className: 'bt-rider',
        iconSize: [44, 44],
        iconAnchor: [22, 22],
        html: `<div style="position:relative;width:44px;height:44px">
      <style>@keyframes btPulse{0%{transform:scale(.6);opacity:.55}100%{transform:scale(2.1);opacity:0}}</style>
      <span style="position:absolute;inset:0;border-radius:9999px;background:#2563eb;opacity:.28;animation:btPulse 1.8s ease-out infinite"></span>
      <span style="position:absolute;inset:5px;border-radius:9999px;background:#fff;box-shadow:0 6px 16px rgba(15,23,42,.3);display:grid;place-items:center;font-size:19px;line-height:1">${VEHICLE_ICON[vehicle] || '🛵'}</span>
    </div>`,
    });

// Moves the rider marker smoothly to each new position (updates arrive every 3 seconds).
function SmoothRider({ point, vehicle }) {
    const map = useMap();
    const markerRef = useRef(null);
    const vehicleRef = useRef(null);

    useEffect(() => {
        return () => {
            markerRef.current?.remove();
            markerRef.current = null;
        };
    }, []);

    useEffect(() => {
        if (!point) return undefined;

        if (!markerRef.current) {
            markerRef.current = L.marker([point.lat, point.lng], {
                icon: riderIcon(vehicle),
                zIndexOffset: 1000,
                interactive: false,
            }).addTo(map);
            vehicleRef.current = vehicle;
            return undefined;
        }

        if (vehicleRef.current !== vehicle) {
            markerRef.current.setIcon(riderIcon(vehicle));
            vehicleRef.current = vehicle;
        }

        const from = markerRef.current.getLatLng();
        const start = performance.now();
        const duration = 2600;
        let frame;

        const step = (now) => {
            const t = Math.min(1, (now - start) / duration);
            const e = 1 - Math.pow(1 - t, 2);
            markerRef.current?.setLatLng([
                from.lat + (point.lat - from.lat) * e,
                from.lng + (point.lng - from.lng) * e,
            ]);
            if (t < 1) frame = requestAnimationFrame(step);
        };
        frame = requestAnimationFrame(step);
        return () => cancelAnimationFrame(frame);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [point?.lat, point?.lng, vehicle, map]);

    return null;
}

// Fits the view, handles focus buttons, and sizes the map correctly.
function MapBehavior({ points, fitKey, focus, targets, active }) {
    const map = useMap();
    const pointsRef = useRef(points);
    pointsRef.current = points;
    const fittedFor = useRef(null);

    const fit = (animate) => {
        const pts = pointsRef.current;
        if (!pts.length) return;
        if (pts.length > 1) {
            const opts = { padding: [56, 56], maxZoom: 16 };
            if (animate) map.flyToBounds(pts, { ...opts, duration: 0.8 });
            else map.fitBounds(pts, opts);
        } else {
            map.setView(pts[0], 15, { animate: !!animate });
        }
    };

    useEffect(() => {
        const el = map.getContainer();
        const ro = new ResizeObserver(() => {
            map.invalidateSize();
            const ready = el.clientWidth > 0 && el.clientHeight > 0;
            if (ready && fittedFor.current !== fitKey) {
                fittedFor.current = fitKey;
                fit(false);
            }
        });
        ro.observe(el);
        return () => ro.disconnect();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [map, fitKey]);

    useEffect(() => {
        if (!focus) return;
        if (focus.target === 'fit') {
            fit(true);
            return;
        }
        const p = targets[focus.target];
        if (p) map.flyTo([p.lat, p.lng], 16, { duration: 0.8 });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [focus?.nonce]);

    // Drag and wheel zoom work only after the user taps the map.
    useEffect(() => {
        [map.scrollWheelZoom, map.dragging, map.touchZoom, map.doubleClickZoom, map.boxZoom].forEach((h) =>
            active ? h.enable() : h.disable()
        );
    }, [active, map]);

    return null;
}

export default function MapInner({
    origin,
    destination,
    courier,
    vehicle,
    routeCoords,
    tripCoords,
    fitKey,
    labels = {},
    focus = null,
}) {
    const [active, setActive] = useState(false);
    const [mapType, setMapType] = useState('roadmap');
    const wrapRef = useRef(null);
    const google = useGoogleTileUrl(mapType);

    const o = toPoint(origin);
    const d = toPoint(destination);
    const c = toPoint(courier);
    const points = [o, d, c].filter(Boolean).map((p) => [p.lat, p.lng]);
    const key = fitKey ?? JSON.stringify([o, d]);

    useEffect(() => {
        const onDown = (e) => {
            if (wrapRef.current && !wrapRef.current.contains(e.target)) setActive(false);
        };
        document.addEventListener('pointerdown', onDown);
        return () => document.removeEventListener('pointerdown', onDown);
    }, []);

    if (!points.length) {
        return (
            <div className="grid h-full w-full place-items-center bg-slate-50 text-xs font-medium text-slate-400">
                Location not available yet
            </div>
        );
    }

    const useGoogle = Boolean(google.url);

    return (
        <div
            ref={wrapRef}
            className="isolate relative h-full w-full overflow-hidden"
            onPointerDown={() => setActive(true)}
        >
            <MapContainer
                center={points[0]}
                zoom={13}
                zoomControl={false}
                scrollWheelZoom={false}
                style={{ height: '100%', width: '100%' }}
            >
                {useGoogle ? (
                    <TileLayer key={`google-${google.kind}`} url={google.url} attribution={GOOGLE_ATTR} maxZoom={20} />
                ) : (
                    <TileLayer key="osm" url={OSM_URL} attribution={OSM_ATTR} maxZoom={19} />
                )}

                <ZoomControl position="bottomright" />

                <MapBehavior
                    points={points}
                    fitKey={key}
                    focus={focus}
                    targets={{ shop: o, customer: d, rider: c }}
                    active={active}
                />

                {o && <Marker position={[o.lat, o.lng]} icon={pinIcon('#ea580c', labels.origin || 'Shop')} />}
                {d && <Marker position={[d.lat, d.lng]} icon={pinIcon('#dc2626', labels.destination || 'Customer')} />}
                <SmoothRider point={c} vehicle={vehicle || 'motorcycle'} />

                {/* Shop to customer trip: faint dashed line, always visible for context */}
                {tripCoords?.length > 1 && (
                    <Polyline
                        positions={tripCoords}
                        pathOptions={{ color: '#64748b', weight: 4, opacity: 0.55, dashArray: '2 10', lineCap: 'round' }}
                    />
                )}

                {/* Current leg (rider to shop, or shop to customer): white casing with a Google-style blue core */}
                {routeCoords?.length > 1 ? (
                    <>
                        <Polyline
                            positions={routeCoords}
                            pathOptions={{ color: '#ffffff', weight: 10, opacity: 0.9, lineCap: 'round', lineJoin: 'round' }}
                        />
                        <Polyline
                            positions={routeCoords}
                            pathOptions={{ color: '#1a73e8', weight: 6, opacity: 1, lineCap: 'round', lineJoin: 'round' }}
                        />
                    </>
                ) : (
                    c &&
                    d && (
                        <Polyline
                            positions={[[c.lat, c.lng], [d.lat, d.lng]]}
                            pathOptions={{ color: '#64748b', weight: 3, dashArray: '6 8' }}
                        />
                    )
                )}
            </MapContainer>

            {/* Map / Satellite toggle */}
            <div className="absolute bottom-3 left-3 z-[500] flex overflow-hidden rounded-full bg-white/95 p-0.5 text-[11px] font-bold shadow ring-1 ring-slate-200">
                {MAP_TYPES.map((t) => (
                    <button
                        key={t.key}
                        type="button"
                        onClick={() => setMapType(t.key)}
                        aria-pressed={mapType === t.key}
                        className={`rounded-full px-3 py-1.5 transition ${mapType === t.key ? 'bg-[#0b2a5b] text-white' : 'text-slate-600 hover:bg-slate-100'
                            }`}
                    >
                        {t.label}
                    </button>
                ))}
            </div>

            {google.error && !google.url && (
                <div className="absolute bottom-14 left-3 z-[500] rounded-full bg-amber-50 px-3 py-1 text-[11px] font-semibold text-amber-800 ring-1 ring-amber-200">
                    Google map unavailable · showing OpenStreetMap
                </div>
            )}

            {!active && (
                <div className="pointer-events-none absolute bottom-3 left-1/2 z-[500] -translate-x-1/2 whitespace-nowrap rounded-full bg-slate-900/80 px-3 py-1 text-[11px] font-semibold text-white shadow">
                    Tap map to move around · use + / − to zoom
                </div>
            )}
        </div>
    );
}




// 'use client';
// import { useEffect, useRef, useState } from 'react';
// import { MapContainer, TileLayer, Marker, Polyline, ZoomControl, useMap } from 'react-leaflet';
// import L from 'leaflet';
// import { toPoint } from '@/lib/geo';

// const TILE_URL = process.env.NEXT_PUBLIC_TILE_URL || 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';
// const TILE_ATTR = process.env.NEXT_PUBLIC_TILE_ATTRIBUTION || '&copy; OpenStreetMap contributors';
// const VEHICLE_ICON = { cycle: '🚲', motorcycle: '🛵', car: '🚗' };

// // Labelled pin (Shop or Customer), drawn with HTML so no image file is needed.
// const pinIcon = (color, label) =>
//     L.divIcon({
//         className: 'bt-pin',
//         iconSize: [0, 0],
//         html: `<div style="display:flex;flex-direction:column;align-items:center;transform:translate(-50%,-100%)">
//       <div style="background:${color};color:#fff;font:700 11px/1 system-ui,sans-serif;padding:6px 10px;border-radius:9999px;box-shadow:0 6px 14px rgba(15,23,42,.28);white-space:nowrap">${label}</div>
//       <div style="width:0;height:0;border-left:6px solid transparent;border-right:6px solid transparent;border-top:8px solid ${color}"></div>
//     </div>`,
//     });

// // Rider marker: a white circle with the vehicle icon and a pulse.
// const riderIcon = (vehicle) =>
//     L.divIcon({
//         className: 'bt-rider',
//         iconSize: [44, 44],
//         iconAnchor: [22, 22],
//         html: `<div style="position:relative;width:44px;height:44px">
//       <style>@keyframes btPulse{0%{transform:scale(.6);opacity:.55}100%{transform:scale(2.1);opacity:0}}</style>
//       <span style="position:absolute;inset:0;border-radius:9999px;background:#2563eb;opacity:.28;animation:btPulse 1.8s ease-out infinite"></span>
//       <span style="position:absolute;inset:5px;border-radius:9999px;background:#fff;box-shadow:0 6px 16px rgba(15,23,42,.3);display:grid;place-items:center;font-size:19px;line-height:1">${VEHICLE_ICON[vehicle] || '🛵'}</span>
//     </div>`,
//     });

// // Moves the rider marker smoothly to each new position (the updates arrive every 3 seconds).
// function SmoothRider({ point, vehicle }) {
//     const map = useMap();
//     const markerRef = useRef(null);
//     const vehicleRef = useRef(null);

//     useEffect(() => {
//         return () => {
//             markerRef.current?.remove();
//             markerRef.current = null;
//         };
//     }, []);

//     useEffect(() => {
//         if (!point) return undefined;

//         if (!markerRef.current) {
//             markerRef.current = L.marker([point.lat, point.lng], {
//                 icon: riderIcon(vehicle),
//                 zIndexOffset: 1000,
//                 interactive: false,
//             }).addTo(map);
//             vehicleRef.current = vehicle;
//             return undefined;
//         }

//         if (vehicleRef.current !== vehicle) {
//             markerRef.current.setIcon(riderIcon(vehicle));
//             vehicleRef.current = vehicle;
//         }

//         const from = markerRef.current.getLatLng();
//         const start = performance.now();
//         const duration = 2600; // slightly longer than the 3-second update, so motion stays continuous
//         let frame;

//         const step = (now) => {
//             const t = Math.min(1, (now - start) / duration);
//             const e = 1 - Math.pow(1 - t, 2);
//             markerRef.current?.setLatLng([
//                 from.lat + (point.lat - from.lat) * e,
//                 from.lng + (point.lng - from.lng) * e,
//             ]);
//             if (t < 1) frame = requestAnimationFrame(step);
//         };
//         frame = requestAnimationFrame(step);
//         return () => cancelAnimationFrame(frame);
//         // eslint-disable-next-line react-hooks/exhaustive-deps
//     }, [point?.lat, point?.lng, vehicle, map]);

//     return null;
// }

// // Fits the view, handles focus buttons, and sizes the map correctly.
// function MapBehavior({ points, fitKey, focus, targets, active }) {
//     const map = useMap();
//     const pointsRef = useRef(points);
//     pointsRef.current = points;
//     const fittedFor = useRef(null);

//     const fit = (animate) => {
//         const pts = pointsRef.current;
//         if (!pts.length) return;
//         if (pts.length > 1) {
//             const opts = { padding: [56, 56], maxZoom: 16 };
//             if (animate) map.flyToBounds(pts, { ...opts, duration: 0.8 });
//             else map.fitBounds(pts, opts);
//         } else {
//             map.setView(pts[0], 15, { animate: !!animate });
//         }
//     };

//     // Size sync. The first fit runs only when the container has a real size.
//     useEffect(() => {
//         const el = map.getContainer();
//         const ro = new ResizeObserver(() => {
//             map.invalidateSize();
//             const ready = el.clientWidth > 0 && el.clientHeight > 0;
//             if (ready && fittedFor.current !== fitKey) {
//                 fittedFor.current = fitKey;
//                 fit(false);
//             }
//         });
//         ro.observe(el);
//         return () => ro.disconnect();
//         // eslint-disable-next-line react-hooks/exhaustive-deps
//     }, [map, fitKey]);

//     // Focus buttons: Fit all, Shop, Customer, Rider.
//     useEffect(() => {
//         if (!focus) return;
//         if (focus.target === 'fit') {
//             fit(true);
//             return;
//         }
//         const p = targets[focus.target];
//         if (p) map.flyTo([p.lat, p.lng], 16, { duration: 0.8 });
//         // eslint-disable-next-line react-hooks/exhaustive-deps
//     }, [focus?.nonce]);

//     // Drag and wheel zoom work only after the user taps the map.
//     useEffect(() => {
//         [map.scrollWheelZoom, map.dragging, map.touchZoom, map.doubleClickZoom, map.boxZoom].forEach((h) =>
//             active ? h.enable() : h.disable()
//         );
//     }, [active, map]);

//     return null;
// }

// export default function MapInner({ origin, destination, courier, vehicle, routeCoords, fitKey, labels = {}, focus = null }) {
//     const [active, setActive] = useState(false);
//     const wrapRef = useRef(null);

//     const o = toPoint(origin);
//     const d = toPoint(destination);
//     const c = toPoint(courier);
//     const points = [o, d, c].filter(Boolean).map((p) => [p.lat, p.lng]);
//     const key = fitKey ?? JSON.stringify([o, d]);

//     useEffect(() => {
//         const onDown = (e) => {
//             if (wrapRef.current && !wrapRef.current.contains(e.target)) setActive(false);
//         };
//         document.addEventListener('pointerdown', onDown);
//         return () => document.removeEventListener('pointerdown', onDown);
//     }, []);

//     if (!points.length) {
//         return (
//             <div className="grid h-full w-full place-items-center bg-slate-50 text-xs font-medium text-slate-400">
//                 Location not available yet
//             </div>
//         );
//     }

//     return (
//         <div
//             ref={wrapRef}
//             className="isolate relative h-full w-full overflow-hidden"
//             onPointerDown={() => setActive(true)}
//         >
//             <MapContainer center={points[0]} zoom={13} zoomControl={false} scrollWheelZoom={false} style={{ height: '100%', width: '100%' }}>
//                 <TileLayer attribution={TILE_ATTR} url={TILE_URL} />
//                 <ZoomControl position="bottomright" />
//                 <MapBehavior
//                     points={points}
//                     fitKey={key}
//                     focus={focus}
//                     targets={{ shop: o, customer: d, rider: c }}
//                     active={active}
//                 />

//                 {o && <Marker position={[o.lat, o.lng]} icon={pinIcon('#ea580c', labels.origin || 'Shop')} />}
//                 {d && <Marker position={[d.lat, d.lng]} icon={pinIcon('#dc2626', labels.destination || 'Customer')} />}
//                 <SmoothRider point={c} vehicle={vehicle || 'motorcycle'} />

//                 {routeCoords?.length > 1 ? (
//                     <Polyline positions={routeCoords} pathOptions={{ color: '#2563eb', weight: 5, opacity: 0.85 }} />
//                 ) : (
//                     c &&
//                     d && (
//                         <Polyline
//                             positions={[[c.lat, c.lng], [d.lat, d.lng]]}
//                             pathOptions={{ color: '#64748b', weight: 3, dashArray: '6 8' }}
//                         />
//                     )
//                 )}
//             </MapContainer>

//             {!active && (
//                 <div className="pointer-events-none absolute bottom-3 left-1/2 z-[500] -translate-x-1/2 whitespace-nowrap rounded-full bg-slate-900/80 px-3 py-1 text-[11px] font-semibold text-white shadow">
//                     Tap map to move around · use + / − to zoom
//                 </div>
//             )}
//         </div>
//     );
// }



// 'use client';
// import { useEffect, useRef, useState } from 'react';
// import { MapContainer, TileLayer, Marker, Polyline, ZoomControl, useMap } from 'react-leaflet';
// import L from 'leaflet';
// import { toPoint } from '@/lib/geo';

// const TILE_URL = process.env.NEXT_PUBLIC_TILE_URL || 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';
// const TILE_ATTR = process.env.NEXT_PUBLIC_TILE_ATTRIBUTION || '&copy; OpenStreetMap contributors';

// // A labelled pin (for example "Shop" or "Customer"), drawn with HTML so no image file is needed.
// const pinIcon = (color, label) =>
//     L.divIcon({
//         className: 'bt-pin',
//         iconSize: [0, 0],
//         html: `<div style="display:flex;flex-direction:column;align-items:center;transform:translate(-50%,-100%)">
//       <div style="background:${color};color:#fff;font:700 11px/1 system-ui,sans-serif;padding:6px 10px;border-radius:9999px;box-shadow:0 6px 14px rgba(15,23,42,.28);white-space:nowrap">${label}</div>
//       <div style="width:0;height:0;border-left:6px solid transparent;border-right:6px solid transparent;border-top:8px solid ${color}"></div>
//     </div>`,
//     });

// // The delivery partner's live position: a pulsing blue dot.
// const courierIcon = L.divIcon({
//     className: 'bt-courier',
//     iconSize: [26, 26],
//     html: `<div style="position:relative;width:26px;height:26px;transform:translate(-50%,-50%)">
//     <style>@keyframes btPulse{0%{transform:scale(.55);opacity:.6}100%{transform:scale(2.4);opacity:0}}</style>
//     <span style="position:absolute;inset:0;border-radius:9999px;background:#2563eb;opacity:.35;animation:btPulse 1.6s ease-out infinite"></span>
//     <span style="position:absolute;top:7px;left:7px;width:12px;height:12px;border-radius:9999px;background:#2563eb;border:2px solid #fff;box-shadow:0 0 6px rgba(37,99,235,.8)"></span>
//   </div>`,
// });

// // Moves the rider marker smoothly from its old position to the new one, like Blinkit's rider glide.
// function SmoothRider({ point }) {
//     const map = useMap();
//     const markerRef = useRef(null);

//     useEffect(() => {
//         return () => {
//             markerRef.current?.remove();
//             markerRef.current = null;
//         };
//     }, []);

//     useEffect(() => {
//         if (!point) return undefined;
//         if (!markerRef.current) {
//             markerRef.current = L.marker([point.lat, point.lng], {
//                 icon: courierIcon,
//                 zIndexOffset: 1000,
//                 interactive: false,
//             }).addTo(map);
//             return undefined;
//         }
//         const from = markerRef.current.getLatLng();
//         const start = performance.now();
//         const duration = 1200;
//         let frame;
//         const step = (now) => {
//             const t = Math.min(1, (now - start) / duration);
//             const e = 1 - Math.pow(1 - t, 3); // ease-out
//             markerRef.current?.setLatLng([
//                 from.lat + (point.lat - from.lat) * e,
//                 from.lng + (point.lng - from.lng) * e,
//             ]);
//             if (t < 1) frame = requestAnimationFrame(step);
//         };
//         frame = requestAnimationFrame(step);
//         return () => cancelAnimationFrame(frame);
//         // eslint-disable-next-line react-hooks/exhaustive-deps
//     }, [point?.lat, point?.lng, map]);

//     return null;
// }

// // Handles sizing, first fit, focus buttons and the interaction gate.
// function MapBehavior({ points, fitKey, focus, targets, active }) {
//     const map = useMap();
//     const pointsRef = useRef(points);
//     pointsRef.current = points;
//     const fittedFor = useRef(null);

//     const fit = (animate) => {
//         const pts = pointsRef.current;
//         if (!pts.length) return;
//         if (pts.length > 1) {
//             const opts = { padding: [56, 56], maxZoom: 16 };
//             if (animate) map.flyToBounds(pts, { ...opts, duration: 0.8 });
//             else map.fitBounds(pts, opts);
//         } else {
//             map.setView(pts[0], 15, { animate: !!animate });
//         }
//     };

//     // Keeps Leaflet's size in sync with the real container. The first fit runs only once the container has a real size.
//     useEffect(() => {
//         const el = map.getContainer();
//         const ro = new ResizeObserver(() => {
//             map.invalidateSize();
//             const ready = el.clientWidth > 0 && el.clientHeight > 0;
//             if (ready && fittedFor.current !== fitKey) {
//                 fittedFor.current = fitKey;
//                 fit(false);
//             }
//         });
//         ro.observe(el);
//         return () => ro.disconnect();
//         // eslint-disable-next-line react-hooks/exhaustive-deps
//     }, [map, fitKey]);

//     // Focus buttons: Fit all, Shop, Customer, Rider.
//     useEffect(() => {
//         if (!focus) return;
//         if (focus.target === 'fit') {
//             fit(true);
//             return;
//         }
//         const p = targets[focus.target];
//         if (p) map.flyTo([p.lat, p.lng], 16, { duration: 0.8 });
//         // eslint-disable-next-line react-hooks/exhaustive-deps
//     }, [focus?.nonce]);

//     // Interaction gate: drag and wheel zoom work only after the user taps the map.
//     // The + / - zoom control always works.
//     useEffect(() => {
//         const handlers = [map.scrollWheelZoom, map.dragging, map.touchZoom, map.doubleClickZoom, map.boxZoom];
//         handlers.forEach((h) => (active ? h.enable() : h.disable()));
//     }, [active, map]);

//     return null;
// }

// export default function MapInner({ origin, destination, courier, routeCoords, fitKey, labels = {}, focus = null }) {
//     const [active, setActive] = useState(false);
//     const wrapRef = useRef(null);

//     const o = toPoint(origin);
//     const d = toPoint(destination);
//     const c = toPoint(courier);
//     const points = [o, d, c].filter(Boolean).map((p) => [p.lat, p.lng]);
//     const key = fitKey ?? JSON.stringify([o, d]);

//     // Tapping anywhere outside the map turns the interaction gate off again.
//     useEffect(() => {
//         const onDown = (e) => {
//             if (wrapRef.current && !wrapRef.current.contains(e.target)) setActive(false);
//         };
//         document.addEventListener('pointerdown', onDown);
//         return () => document.removeEventListener('pointerdown', onDown);
//     }, []);

//     if (!points.length) {
//         return (
//             <div className="grid h-full w-full place-items-center bg-slate-50 text-xs font-medium text-slate-400">
//                 Location not available yet
//             </div>
//         );
//     }

//     return (
//         // "isolate" keeps Leaflet's internal z-index values inside this box, so the map never covers the page header or sidebar.
//         <div
//             ref={wrapRef}
//             className="isolate relative h-full w-full overflow-hidden"
//             onPointerDown={() => setActive(true)}
//         >
//             <MapContainer
//                 center={points[0]}
//                 zoom={13}
//                 zoomControl={false}
//                 scrollWheelZoom={false}
//                 style={{ height: '100%', width: '100%' }}
//             >
//                 <TileLayer attribution={TILE_ATTR} url={TILE_URL} />
//                 <ZoomControl position="bottomright" />
//                 <MapBehavior
//                     points={points}
//                     fitKey={key}
//                     focus={focus}
//                     targets={{ shop: o, customer: d, rider: c }}
//                     active={active}
//                 />

//                 {o && <Marker position={[o.lat, o.lng]} icon={pinIcon('#ea580c', labels.origin || 'Shop')} />}
//                 {d && <Marker position={[d.lat, d.lng]} icon={pinIcon('#dc2626', labels.destination || 'Customer')} />}
//                 <SmoothRider point={c} />

//                 {routeCoords?.length > 1 ? (
//                     <Polyline positions={routeCoords} pathOptions={{ color: '#2563eb', weight: 5, opacity: 0.85 }} />
//                 ) : (
//                     c &&
//                     d && (
//                         <Polyline
//                             positions={[[c.lat, c.lng], [d.lat, d.lng]]}
//                             pathOptions={{ color: '#64748b', weight: 3, dashArray: '6 8' }}
//                         />
//                     )
//                 )}
//             </MapContainer>

//             {!active && (
//                 <div className="pointer-events-none absolute bottom-3 left-1/2 z-[500] -translate-x-1/2 whitespace-nowrap rounded-full bg-slate-900/80 px-3 py-1 text-[11px] font-semibold text-white shadow">
//                     Tap map to move around · use + / − to zoom
//                 </div>
//             )}
//         </div>
//     );
// }












// 'use client';
// import { useEffect } from 'react';
// import { MapContainer, TileLayer, Marker, Polyline, useMap } from 'react-leaflet';
// import L from 'leaflet';
// import { toPoint } from '@/lib/geo';

// const TILE_URL = process.env.NEXT_PUBLIC_TILE_URL || 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';
// const TILE_ATTR = process.env.NEXT_PUBLIC_TILE_ATTRIBUTION || '&copy; OpenStreetMap contributors';

// // A labelled pin (for example "Shop" or "Customer"), drawn with HTML, so no image file is needed.
// const pinIcon = (color, label) =>
//     L.divIcon({
//         className: 'bt-pin',
//         iconSize: [0, 0],
//         html: `<div style="display:flex;flex-direction:column;align-items:center;transform:translate(-50%,-100%)">
//       <div style="background:${color};color:#fff;font:700 11px/1 system-ui,sans-serif;padding:6px 10px;border-radius:9999px;box-shadow:0 6px 14px rgba(15,23,42,.28);white-space:nowrap">${label}</div>
//       <div style="width:0;height:0;border-left:6px solid transparent;border-right:6px solid transparent;border-top:8px solid ${color}"></div>
//     </div>`,
//     });

// // The delivery partner's live position: a pulsing blue dot.
// const courierIcon = L.divIcon({
//     className: 'bt-courier',
//     iconSize: [26, 26],
//     html: `<div style="position:relative;width:26px;height:26px;transform:translate(-50%,-50%)">
//     <span style="position:absolute;inset:0;border-radius:9999px;background:#2563eb;opacity:.35;animation:btPulse 1.6s ease-out infinite"></span>
//     <span style="position:absolute;top:7px;left:7px;width:12px;height:12px;border-radius:9999px;background:#2563eb;border:2px solid #fff;box-shadow:0 0 6px rgba(37,99,235,.8)"></span>
//   </div>`,
// });

// // Keeps Leaflet's tile grid in sync with the real container size. This is the fix for blank or partial maps.
// function KeepSized() {
//     const map = useMap();
//     useEffect(() => {
//         const el = map.getContainer();
//         const ro = new ResizeObserver(() => map.invalidateSize());
//         ro.observe(el);
//         const timers = [60, 250, 600].map((ms) => setTimeout(() => map.invalidateSize(), ms));
//         return () => {
//             ro.disconnect();
//             timers.forEach(clearTimeout);
//         };
//     }, [map]);
//     return null;
// }

// // Fits the view to the visible points. It runs only when `fitKey` changes, so live GPS updates do not make the map jump.
// function FitBounds({ points, fitKey }) {
//     const map = useMap();
//     useEffect(() => {
//         if (!points.length) return;
//         if (points.length > 1) map.fitBounds(points, { padding: [48, 48], maxZoom: 16 });
//         else map.setView(points[0], 15);
//         // eslint-disable-next-line react-hooks/exhaustive-deps
//     }, [fitKey]);
//     return null;
// }

// export default function MapInner({ origin, destination, courier, routeCoords, fitKey, labels = {} }) {
//     const o = toPoint(origin);
//     const d = toPoint(destination);
//     const c = toPoint(courier);
//     const points = [o, d, c].filter(Boolean).map((p) => [p.lat, p.lng]);
//     const key = fitKey ?? JSON.stringify([o, d]);

//     if (!points.length) {
//         return (
//             <div className="grid h-full w-full place-items-center bg-slate-50 text-xs font-medium text-slate-400">
//                 Location not available yet
//             </div>
//         );
//     }

//     return (
//         <MapContainer
//             center={points[0]}
//             zoom={13}
//             scrollWheelZoom
//             zoomControl={false}
//             style={{ height: '100%', width: '100%' }}
//         >
//             <TileLayer attribution={TILE_ATTR} url={TILE_URL} />
//             <KeepSized />
//             <FitBounds points={points} fitKey={key} />

//             {o && <Marker position={[o.lat, o.lng]} icon={pinIcon('#ea580c', labels.origin || 'Shop')} />}
//             {d && <Marker position={[d.lat, d.lng]} icon={pinIcon('#dc2626', labels.destination || 'Customer')} />}
//             {c && <Marker position={[c.lat, c.lng]} icon={courierIcon} />}

//             {routeCoords?.length > 1 ? (
//                 <Polyline positions={routeCoords} pathOptions={{ color: '#2563eb', weight: 5, opacity: 0.85 }} />
//             ) : (
//                 c && d && (
//                     <Polyline positions={[[c.lat, c.lng], [d.lat, d.lng]]} pathOptions={{ color: '#64748b', weight: 3, dashArray: '6 8' }} />
//                 )
//             )}
//         </MapContainer>
//     );
// }