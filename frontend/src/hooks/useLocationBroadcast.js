// 'use client';
// import { useEffect, useRef, useState } from 'react';
// import { api } from '@/lib/api';
// import { getSocket } from '@/lib/socket';

// const SOCKET_EVERY_MS = 3000; // live push to customer and admin
// const HTTP_EVERY_MS = 12000; // last known position saved over HTTP

// // While `active` is true: watches GPS, pushes it live every 3 seconds over the socket,
// // and also saves the last known position over HTTP every 12 seconds.
// export function useLocationBroadcast(active) {
//     const [position, setPosition] = useState(null);
//     const [gpsError, setGpsError] = useState('');
//     const latest = useRef(null);
//     const lastPush = useRef(0);

//     useEffect(() => {
//         if (!active || typeof navigator === 'undefined' || !navigator.geolocation) return undefined;

//         const watchId = navigator.geolocation.watchPosition(
//             (pos) => {
//                 const next = {
//                     lat: pos.coords.latitude,
//                     lng: pos.coords.longitude,
//                     accuracy: pos.coords.accuracy,
//                     heading: pos.coords.heading,
//                     at: Date.now(),
//                 };
//                 latest.current = next;
//                 setPosition(next);
//                 setGpsError('');

//                 const now = Date.now();
//                 if (now - lastPush.current >= SOCKET_EVERY_MS) {
//                     lastPush.current = now;
//                     getSocket()?.emit('rider:position', next);
//                 }
//             },
//             (err) =>
//                 setGpsError(
//                     err.code === 1
//                         ? 'Location permission is blocked. Allow it in browser settings.'
//                         : 'Waiting for a GPS signal…'
//                 ),
//             { enableHighAccuracy: true, maximumAge: 2000, timeout: 20000 }
//         );

//         const saver = setInterval(() => {
//             if (latest.current) {
//                 api('/delivery/location', {
//                     method: 'PATCH',
//                     body: { lat: latest.current.lat, lng: latest.current.lng },
//                 }).catch(() => { });
//             }
//         }, HTTP_EVERY_MS);

//         return () => {
//             navigator.geolocation.clearWatch(watchId);
//             clearInterval(saver);
//         };
//     }, [active]);

//     return { position: active ? position : null, gpsError: active ? gpsError : '' };
// }