const { asyncHandler, httpError } = require('../middleware/error');
const { computeRoute } = require('../utils/googleRoutes');

const MODES = ['cycle', 'motorcycle', 'car'];

// GET /api/route?from=lat,lng&to=lat,lng&mode=motorcycle
exports.getRoute = asyncHandler(async (req, res) => {
    const [flat, flng] = String(req.query.from || '').split(',').map(Number);
    const [tlat, tlng] = String(req.query.to || '').split(',').map(Number);
    const mode = MODES.includes(req.query.mode) ? req.query.mode : 'motorcycle';

    const valid =
        [flat, flng, tlat, tlng].every(Number.isFinite) &&
        Math.abs(flat) <= 90 && Math.abs(tlat) <= 90 &&
        Math.abs(flng) <= 180 && Math.abs(tlng) <= 180;
    if (!valid) throw httpError(400, 'Invalid coordinates');

    const route = await computeRoute({
        origin: { lat: flat, lng: flng },
        destination: { lat: tlat, lng: tlng },
        mode,
    });

    // 503 tells the frontend to use its OSRM fallback.
    if (!route) return res.status(503).json({ fallback: true, message: 'Route provider unavailable' });
    res.json(route);
});