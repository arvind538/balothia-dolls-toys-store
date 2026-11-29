const router = require('express').Router();
const rateLimit = require('express-rate-limit');
const c = require('../controllers/locationController');

const limiter = (limit) =>
    rateLimit({
        windowMs: 60 * 1000,
        limit,
        standardHeaders: true,
        legacyHeaders: false,
        message: { message: 'Too many requests. Please wait a moment and try again.' },
    });

router.get('/search', limiter(60), c.search);
router.get('/reverse', limiter(12), c.reverse);

module.exports = router;