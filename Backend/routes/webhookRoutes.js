const crypto = require('crypto');
const express = require('express');
const { onQrCredited } = require('../controllers/doorPaymentController');

const router = express.Router();

// express.raw() keeps the body exactly as Razorpay sent it. The signature is calculated on this exact text,
// so it must NOT be parsed by express.json() before this check.
router.post('/razorpay', express.raw({ type: 'application/json' }), async (req, res) => {
    try {
        const signature = req.headers['x-razorpay-signature'];
        const secret = process.env.RAZORPAY_WEBHOOK_SECRET;

        if (!signature || !secret) {
            return res.status(400).json({ message: 'Missing signature or secret' });
        }

        // Verify that the request really came from Razorpay.
        const expected = crypto.createHmac('sha256', secret).update(req.body).digest('hex');
        const sigBuf = Buffer.from(signature);
        const expBuf = Buffer.from(expected);
        if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
            return res.status(400).json({ message: 'Invalid signature' });
        }

        // The raw body is a Buffer. Convert it to JSON now.
        const body = JSON.parse(req.body.toString('utf8'));

        switch (body.event) {
            case 'payment.captured':
                // Put your existing online payment logic here (mark the order paid, send email, etc.).
                break;

            case 'qr_code.credited':
                await onQrCredited(body.payload);
                break;

            default:
                // Other events are ignored.
                break;
        }

        // Razorpay retries if it does not get 200, so respond only after processing succeeds.
        return res.status(200).json({ received: true });
    } catch (err) {
        console.error('Razorpay webhook error:', err);
        return res.status(500).json({ message: 'Webhook processing failed' });
    }
});

module.exports = router;