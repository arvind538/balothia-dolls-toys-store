'use client';
import { useEffect, useRef, useState } from 'react';
import { api } from '@/lib/api';

// While `active` is true:
//  1) watches the device GPS and exposes the latest position to the screen (for the live map and distances),
//  2) sends the position to the server every 12 seconds, so the customer and admin can see it too.
export function useLocationBroadcast(active) {
    const [position, setPosition] = useState(null); // { lat, lng, accuracy, at }
    const [gpsError, setGpsError] = useState('');
    const lastCoords = useRef(null);

    useEffect(() => {
        if (!active || typeof navigator === 'undefined' || !navigator.geolocation) return;

        const watchId = navigator.geolocation.watchPosition(
            (pos) => {
                const next = {
                    lat: pos.coords.latitude,
                    lng: pos.coords.longitude,
                    accuracy: pos.coords.accuracy,
                    at: Date.now(),
                };
                lastCoords.current = next;
                setPosition(next);
                setGpsError('');
            },
            (err) => {
                setGpsError(
                    err.code === 1
                        ? 'Location permission is blocked. Allow it in your browser settings.'
                        : 'Waiting for a GPS signal…'
                );
            },
            { enableHighAccuracy: true, maximumAge: 10000, timeout: 20000 }
        );

        const timer = setInterval(() => {
            if (lastCoords.current) {
                api('/delivery/location', {
                    method: 'PATCH',
                    body: { lat: lastCoords.current.lat, lng: lastCoords.current.lng },
                }).catch(() => { });
            }
        }, 12000);

        return () => {
            navigator.geolocation.clearWatch(watchId);
            clearInterval(timer);
        };
    }, [active]);

    return {
        position: active ? position : null,
        gpsError: active ? gpsError : '',
    };
}