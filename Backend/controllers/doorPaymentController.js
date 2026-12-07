const Order = require('../models/Order');
const { asyncHandler, httpError } = require('../middleware/error');
const razorpay = require('../config/razorpay');

const COLLECTABLE = ['picked_up', 'out_for_delivery'];
const QR_VALID_MINUTES = 30;
const shortId = (id) => String(id).slice(-6).toUpperCase();

const pushHistory = (order, status, note) => {
    order.deliveryHistory.push({ status, note });
};

// Only the delivery partner who holds this order may act on it.
const ownOrder = async (req) => {
    const order = await Order.findOne({ _id: req.params.id, deliveryBoy: req.user._id });
    if (!order) throw httpError(404, 'Order not found, or it is not assigned to you');
    return order;
};

const assertCollectable = (order) => {
    if (order.paymentMethod !== 'cod') throw httpError(400, 'This order was paid online. No collection needed.');
    if (order.isPaid) throw httpError(400, 'Payment is already collected for this order');
    if (!COLLECTABLE.includes(order.deliveryStatus)) {
        throw httpError(400, 'Collect the payment after picking up the order');
    }
};

// Marks the order as paid. It is safe to call more than once, because it checks isPaid first.
const markPaid = async (order, { method, paymentId = '', by = null }) => {
    if (order.isPaid) return false;

    order.isPaid = true;
    order.paidAt = new Date();
    order.doorPayment.method = method;
    order.doorPayment.status = 'paid';
    order.doorPayment.paidAt = new Date();
    order.doorPayment.paymentId = paymentId;
    order.doorPayment.collectedBy = by;

    const label = method === 'upi' ? 'UPI QR' : 'cash';
    pushHistory(order, 'payment_collected', `Payment collected via ${label} · ₹${order.totalPrice}`);
    await order.save();
    return true;
};

// Creates (or reuses) a Razorpay UPI QR with the exact order amount.
exports.createDoorQr = asyncHandler(async (req, res) => {
    const order = await ownOrder(req);
    assertCollectable(order);

    const dp = order.doorPayment;

    // Reuse the QR while it is still open at Razorpay, so the customer never gets two codes for one bill.
    if (dp?.status === 'pending' && dp.qrId) {
        const existing = await razorpay.qrCode.fetch(dp.qrId).catch(() => null);
        if (existing && existing.status === 'active') {
            return res.json({ qrImageUrl: dp.qrImageUrl, amount: dp.amount, expiresAt: dp.expiresAt });
        }
    }

    const amount = Number(order.totalPrice) || 0;
    if (amount <= 0) throw httpError(400, 'Order amount is invalid');

    const closeBy = Math.floor(Date.now() / 1000) + QR_VALID_MINUTES * 60;

    const qr = await razorpay.qrCode.create({
        type: 'upi_qr',
        name: 'Balothia Refrigeration',
        usage: 'single_use',
        fixed_amount: true,
        payment_amount: Math.round(amount * 100), // Razorpay expects paise
        description: `Order #${shortId(order._id)}`,
        close_by: closeBy,
        notes: { orderId: String(order._id) }, // the webhook uses this to find the order
    });

    order.doorPayment.method = 'upi';
    order.doorPayment.status = 'pending';
    order.doorPayment.qrId = qr.id;
    order.doorPayment.qrImageUrl = qr.image_url;
    order.doorPayment.amount = amount;
    order.doorPayment.expiresAt = new Date(closeBy * 1000);
    await order.save();

    res.json({ qrImageUrl: qr.image_url, amount, expiresAt: order.doorPayment.expiresAt });
});

// Polled by the rider's screen every 3 seconds. It is the fallback if the webhook is slow.
exports.doorPaymentStatus = asyncHandler(async (req, res) => {
    const order = await ownOrder(req);
    if (order.isPaid) {
        return res.json({ paid: true, method: order.doorPayment?.method || 'cash' });
    }

    if (order.doorPayment?.status === 'pending' && order.doorPayment.qrId) {
        const qr = await razorpay.qrCode.fetch(order.doorPayment.qrId).catch(() => null);
        if (qr && Number(qr.payments_count_received) > 0) {
            await markPaid(order, { method: 'upi' });
            return res.json({ paid: true, method: 'upi' });
        }
    }

    res.json({ paid: false });
});

// The rider confirms that cash was received.
exports.cashCollected = asyncHandler(async (req, res) => {
    const order = await ownOrder(req);
    assertCollectable(order);

    await markPaid(order, { method: 'cash', by: req.user._id });
    res.json({ message: `₹${order.totalPrice} cash recorded`, order });
});

// Called from your existing Razorpay webhook handler when the event is "qr_code.credited".
exports.onQrCredited = async (payload) => {
    const orderId = payload?.qr_code?.entity?.notes?.orderId;
    if (!orderId) return;

    const order = await Order.findById(orderId);
    if (!order) return;

    await markPaid(order, {
        method: 'upi',
        paymentId: payload?.payment?.entity?.id || '',
    });
};