// Geo helpers shared by the dashboard, the live map and the earnings screen.

// Accepts { lat, lng } where either value can be a string. Returns clean numbers, or null for invalid input.
export const toPoint = (p) => {
    if (!p) return null;
    const lat = Number(p.lat);
    const lng = Number(p.lng);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
    if (Math.abs(lat) > 90 || Math.abs(lng) > 180) return null;
    if (lat === 0 && lng === 0) return null;
    return { lat, lng };
};

// Straight-line distance in kilometres. Shown immediately, before the road route loads.
export const haversineKm = (a, b) => {
    const A = toPoint(a);
    const B = toPoint(b);
    if (!A || !B) return null;
    const R = 6371;
    const toRad = (x) => (x * Math.PI) / 180;
    const dLat = toRad(B.lat - A.lat);
    const dLng = toRad(B.lng - A.lng);
    const s =
        Math.sin(dLat / 2) ** 2 +
        Math.cos(toRad(A.lat)) * Math.cos(toRad(B.lat)) * Math.sin(dLng / 2) ** 2;
    return R * 2 * Math.atan2(Math.sqrt(s), Math.sqrt(1 - s));
};

// Rough ETA when no road route is available (an average of 20 km/h on a bike).
export const estimateMinutes = (km) => (km == null ? null : Math.max(1, Math.round((km / 20) * 60)));

export const fmtKm = (km) => {
    if (km == null) return '—';
    if (km < 1) return `${Math.round(km * 1000)} m`;
    return `${km.toFixed(1)} km`;
};

export const fmtMin = (min) => {
    if (min == null) return '—';
    if (min < 60) return `${Math.round(min)} min`;
    return `${Math.floor(min / 60)} hr ${Math.round(min % 60)} min`;
};