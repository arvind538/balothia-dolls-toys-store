'use client';
import { api } from '@/lib/api';
import { decodePolyline } from '@/lib/polyline';
import { fetchRoute as osrmRoute } from '@/lib/route';

const MODES = ['cycle', 'motorcycle', 'car'];

// Vehicle type set by the admin on each delivery partner.
export const routeModeFor = (vehicle) => (MODES.includes(vehicle) ? vehicle : 'motorcycle');

// Our backend (Google Routes, traffic aware) first. If it is unavailable, OSRM is used.
export async function fetchSmartRoute(from, to, vehicle) {
    if (!from || !to) return null;
    const mode = routeModeFor(vehicle);

    try {
        const r = await api(`/route?from=${from.lat},${from.lng}&to=${to.lat},${to.lng}&mode=${mode}`);
        return {
            coords: decodePolyline(r.polyline),
            distanceKm: Math.round(r.distanceM / 100) / 10,
            durationMin: Math.max(1, Math.round(r.durationS / 60)),
            source: 'google',
        };
    } catch {
        const o = await osrmRoute(from, to);
        return o ? { ...o, source: 'osrm' } : null;
    }
}