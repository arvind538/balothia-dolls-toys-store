// Road routing through the Google Routes API (computeRoutes).
// Failures are logged on the server, so the exact reason shows in the backend terminal.

const ENDPOINT = 'https://routes.googleapis.com/directions/v2:computeRoutes';
const FIELD_MASK = 'routes.distanceMeters,routes.duration,routes.polyline.encodedPolyline';
const TTL_MS = (Number(process.env.ROUTE_CACHE_SECONDS) || 60) * 1000;
const cache = new Map();

const TRAVEL_MODE = {
    cycle: 'BICYCLE',
    motorcycle: 'TWO_WHEELER',
    car: 'DRIVE',
};

const keyOf = (o, d, mode) =>
    [o.lat, o.lng, d.lat, d.lng].map((v) => Number(v).toFixed(4)).join('|') + `|${mode}`;

// Google returns duration as a string such as "845s".
const parseSeconds = (s) => Math.round(Number(String(s || '0').replace('s', '')) || 0);

async function callGoogle(apiKey, origin, destination, travelMode, traffic) {
    const body = {
        origin: { location: { latLng: { latitude: origin.lat, longitude: origin.lng } } },
        destination: { location: { latLng: { latitude: destination.lat, longitude: destination.lng } } },
        travelMode,
        ...(traffic ? { routingPreference: 'TRAFFIC_AWARE' } : {}),
        languageCode: 'en-IN',
        units: 'METRIC',
    };

    try {
        const res = await fetch(ENDPOINT, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'X-Goog-Api-Key': apiKey,
                'X-Goog-FieldMask': FIELD_MASK,
            },
            body: JSON.stringify(body),
            signal: AbortSignal.timeout(8000),
        });

        if (!res.ok) {
            const text = await res.text().catch(() => '');
            console.error(`[googleRoutes] ${travelMode} traffic=${traffic} -> HTTP ${res.status}: ${text.slice(0, 300)}`);
            return null;
        }

        const data = await res.json();
        const route = data.routes?.[0] || null;
        if (!route) console.warn(`[googleRoutes] ${travelMode} traffic=${traffic} -> no route returned`);
        return route;
    } catch (err) {
        console.error(`[googleRoutes] ${travelMode} request failed: ${err.message}`);
        return null;
    }
}

async function computeRoute({ origin, destination, mode = 'motorcycle' }) {
    const apiKey = process.env.GOOGLE_MAPS_SERVER_KEY;
    if (!apiKey) {
        console.warn('[googleRoutes] GOOGLE_MAPS_SERVER_KEY is missing in .env');
        return null;
    }

    const wanted = TRAVEL_MODE[mode] || TRAVEL_MODE.motorcycle;
    const key = keyOf(origin, destination, wanted);
    const hit = cache.get(key);
    if (hit && Date.now() - hit.at < TTL_MS) return hit.value;

    // Attempts: requested mode with traffic, same mode without traffic, then a DRIVE route.
    const tries = [
        { travelMode: wanted, traffic: wanted !== 'BICYCLE' },
        { travelMode: wanted, traffic: false },
        { travelMode: 'DRIVE', traffic: true },
    ].filter((t, i, arr) => arr.findIndex((x) => x.travelMode === t.travelMode && x.traffic === t.traffic) === i);

    for (const t of tries) {
        const r = await callGoogle(apiKey, origin, destination, t.travelMode, t.traffic);
        if (!r) continue;

        const value = {
            mode,
            travelUsed: t.travelMode,
            fallback: t.travelMode !== wanted,
            distanceM: r.distanceMeters || 0,
            durationS: parseSeconds(r.duration),
            polyline: r.polyline?.encodedPolyline || '',
        };
        cache.set(key, { at: Date.now(), value });
        return value;
    }

    return null;
}

module.exports = { computeRoute };

