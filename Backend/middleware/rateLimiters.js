// middleware/rateLimiters.js
const rateLimit = require('express-rate-limit');
const { ipKeyGenerator } = require('express-rate-limit');

const MINUTE = 60 * 1000;

// Safe IP key (handles IPv6 correctly in express-rate-limit v8).
const ipKey = (req) => ipKeyGenerator(req.ip);

// Email from the request body, or the IP address if no email is sent.
const emailKey = (req) => {
    const email = req.body && req.body.email;
    return email ? String(email).toLowerCase().trim() : ipKey(req);
};

// Builds a response with the remaining wait time.
const buildHandler = (action) => (req, res) => {
    const resetTime = req.rateLimit && req.rateLimit.resetTime;
    const minutes = resetTime
        ? Math.max(1, Math.ceil((resetTime - Date.now()) / MINUTE))
        : 15;

    return res.status(429).json({
        message: `Too many ${action} attempts. Please try again in ${minutes} minute(s).`,
    });
};

const createLimiter = ({ limit, minutes, action, keyGenerator, skipSuccessfulRequests = false }) =>
    rateLimit({
        windowMs: minutes * MINUTE,
        limit,
        standardHeaders: true,
        legacyHeaders: false,
        skipSuccessfulRequests,
        keyGenerator,
        handler: buildHandler(action),
    });

// Login: 20 failed attempts per IP and 5 failed attempts per email, every 15 minutes.
// Successful logins are not counted.
const loginIpLimiter = createLimiter({
    limit: 20,
    minutes: 15,
    action: 'login',
    keyGenerator: ipKey,
    skipSuccessfulRequests: true,
});

const loginEmailLimiter = createLimiter({
    limit: 5,
    minutes: 15,
    action: 'login',
    keyGenerator: emailKey,
    skipSuccessfulRequests: true,
});

// Register: 5 accounts per IP per hour.
const registerLimiter = createLimiter({
    limit: 5,
    minutes: 60,
    action: 'registration',
    keyGenerator: ipKey,
});

// Forgot password: 3 requests per email every 15 minutes.
const forgotPasswordLimiter = createLimiter({
    limit: 3,
    minutes: 15,
    action: 'password reset request',
    keyGenerator: emailKey,
});

// OTP verification: 5 attempts per email every 15 minutes (stops OTP guessing).
const verifyOtpLimiter = createLimiter({
    limit: 5,
    minutes: 15,
    action: 'OTP verification',
    keyGenerator: emailKey,
});

// Reset password: 5 attempts per email every 15 minutes.
const resetPasswordLimiter = createLimiter({
    limit: 5,
    minutes: 15,
    action: 'password reset',
    keyGenerator: emailKey,
});

// Change password: 5 attempts per logged-in user every 15 minutes.
// This must run AFTER the protect middleware so that req.user exists.
const changePasswordLimiter = createLimiter({
    limit: 5,
    minutes: 15,
    action: 'password change',
    keyGenerator: (req) => (req.user && req.user._id ? String(req.user._id) : ipKey(req)),
    skipSuccessfulRequests: true,
});

module.exports = {
    loginIpLimiter,
    loginEmailLimiter,
    registerLimiter,
    forgotPasswordLimiter,
    verifyOtpLimiter,
    resetPasswordLimiter,
    changePasswordLimiter,
};