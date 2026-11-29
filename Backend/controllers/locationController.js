const { asyncHandler, httpError } = require('../middleware/error');

const USER_AGENT = `BalothiaStore/1.0 (${process.env.SUPPORT_EMAIL || process.env.SMTP_USER || 'support@balothia.com'})`;
const TTL = 24 * 60 * 60 * 1000;
const cache = new Map();

// Remembers a result for 24 hours so we do not call the external services again and again.
const cached = async (key, fn) => {
    const hit = cache.get(key);
    if (hit && Date.now() - hit.at < TTL) return hit.data;
    const data = await fn();
    cache.set(key, { at: Date.now(), data });
    if (cache.size > 2000) cache.delete(cache.keys().next().value); // keep memory small
    return data;
};

const getJson = async (url) => {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 8000);
    try {
        const r = await fetch(url, {
            signal: ctrl.signal,
            headers: { 'User-Agent': USER_AGENT, Accept: 'application/json', 'Accept-Language': 'en' },
        });
        if (!r.ok) throw new Error(`Upstream error ${r.status}`);
        return await r.json();
    } finally {
        clearTimeout(timer);
    }
};

// India Post public API. It returns a list of post offices.
const postal = async (path) => {
    const data = await getJson(`https://api.postalpincode.in/${path}`);
    const first = Array.isArray(data) ? data[0] : null;
    return first?.Status === 'Success' && Array.isArray(first.PostOffice) ? first.PostOffice : [];
};

const fromPincode = async (pin) => {
    const list = await cached(`pin:${pin}`, () => postal(`pincode/${pin}`));
    if (!list.length) return null;
    return { pincode: pin, city: list[0].District, state: list[0].State, areas: [...new Set(list.map((p) => p.Name))] };
};

// GET /api/location/search?q=302017   or   ?q=malviya
exports.search = asyncHandler(async (req, res) => {
    const q = String(req.query.q || '').trim().slice(0, 60);

    try {
        if (/^\d{6}$/.test(q)) {
            const hit = await fromPincode(q);
            return res.json({
                results: hit ? [{ pincode: hit.pincode, area: hit.areas[0], areas: hit.areas, city: hit.city, state: hit.state }] : [],
            });
        }
        if (q.length < 3) throw httpError(400, 'Type at least 3 letters, or a 6-digit PIN code');

        const list = await cached(`name:${q.toLowerCase()}`, () => postal(`postoffice/${encodeURIComponent(q)}`));
        const seen = new Set();
        const results = [];
        for (const p of list) {
            const key = `${p.Pincode}-${p.Name}`;
            if (seen.has(key)) continue;
            seen.add(key);
            results.push({ pincode: p.Pincode, area: p.Name, city: p.District, state: p.State });
            if (results.length >= 8) break;
        }
        res.json({ results });
    } catch (e) {
        if (e.status) throw e;
        throw httpError(502, 'The location service is not available right now. Please try again, or enter your address manually.');
    }
});

// GET /api/location/reverse?lat=26.9&lng=75.8   (turns GPS coordinates into an address)
exports.reverse = asyncHandler(async (req, res) => {
    const lat = Number(req.query.lat);
    const lng = Number(req.query.lng);
    if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) {
        throw httpError(400, 'Invalid coordinates');
    }
    if (lat < 6 || lat > 38 || lng < 68 || lng > 98) {
        throw httpError(400, 'We deliver only within India, and your device location appears to be outside India.');
    }

    try {
        const raw = await cached(`rev:${lat.toFixed(3)},${lng.toFixed(3)}`, () =>
            getJson(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&addressdetails=1&zoom=18&lat=${lat}&lon=${lng}`)
        );
        const a = raw?.address || {};

        let pincode = String(a.postcode || '').replace(/\s/g, '');
        if (!/^[1-9]\d{5}$/.test(pincode)) pincode = '';

        let city = a.city || a.town || a.village || a.county || a.state_district || '';
        let state = a.state || '';
        const area = a.suburb || a.neighbourhood || a.residential || a.road || a.village || '';

        // Cross-check with India Post, so the city and state names match the PIN code.
        if (pincode) {
            const hit = await fromPincode(pincode).catch(() => null);
            if (hit) {
                city = hit.city;
                state = hit.state;
            }
        }
        res.json({ pincode, city, state, area, line: raw?.display_name || '' });
    } catch {
        throw httpError(502, 'We could not read your location right now. Please enter your PIN code.');
    }
});