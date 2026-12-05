// Road route between two points, from OSRM (free). Falls back to null so the map shows a straight line instead.
const OSRM = process.env.NEXT_PUBLIC_OSRM_URL || 'https://router.project-osrm.org';

export async function fetchRoute(origin, destination) {
    if (!origin || !destination) return null;
    const o = { lat: Number(origin.lat), lng: Number(origin.lng) };
    const d = { lat: Number(destination.lat), lng: Number(destination.lng) };
    if (![o.lat, o.lng, d.lat, d.lng].every(Number.isFinite)) return null;

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    try {
        const url = `${OSRM}/route/v1/driving/${o.lng},${o.lat};${d.lng},${d.lat}?overview=full&geometries=geojson`;
        const res = await fetch(url, { signal: controller.signal });
        if (!res.ok) return null;
        const data = await res.json();
        const route = data?.routes?.[0];
        if (!route?.geometry?.coordinates?.length) return null;
        return {
            coords: route.geometry.coordinates.map(([lng, lat]) => [lat, lng]),
            distanceKm: Math.round((route.distance / 1000) * 10) / 10,
            durationMin: Math.round(route.duration / 60),
        };
    } catch {
        return null;
    } finally {
        clearTimeout(timer);
    }
}