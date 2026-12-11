const Order = require('../models/Order');
const User = require('../models/User');
const Payout = require('../models/Payout');
const { asyncHandler, httpError } = require('../middleware/error');
const { haversineKm } = require('../utils/distance');
const { WAREHOUSE } = require('../config/shop');
const { BASE_PAY_PER_ORDER, FREE_KM, RATE_PER_EXTRA_KM, DAILY_BONUS_TIERS } = require('../config/delivery');
const { getPartnerEarnings } = require('../utils/partnerEarnings');

const pushHistory = (order, status, note) => {
    order.deliveryHistory.push({ status, note });
};

const ownOrder = async (req) => {
    const order = await Order.findOne({ _id: req.params.id, deliveryBoy: req.user._id });
    if (!order) throw httpError(404, 'Order not found, or it is not assigned to you');
    return order;
};

// Turns a delivered order into a plain row for the earnings screen.
const toDeliveryItem = (o) => {
    const addr = o.shippingAddress || {};
    const earning = o.deliveryEarning || 0;
    return {
        _id: String(o._id),
        orderId: String(o._id),
        at: o.deliveredAt,
        earning,
        basePay: BASE_PAY_PER_ORDER,
        extraPay: Math.max(0, earning - BASE_PAY_PER_ORDER),
        distanceKm: o.deliveryDistanceKm || 0,
        customer: addr.name || 'Customer',
        area: [addr.city, addr.pincode].filter(Boolean).join(' - '),
        destination: addr.lat ? { lat: addr.lat, lng: addr.lng } : null,
        itemCount: (o.items || []).reduce((s, i) => s + (i.qty || 1), 0),
    };
};

// Orders assigned to this partner, split into the three dashboard tabs.
exports.myOrders = asyncHandler(async (req, res) => {
    const orders = await Order.find({ deliveryBoy: req.user._id })
        .sort({ assignedAt: -1 })
        .populate('user', 'name phone');

    res.json({
        warehouse: WAREHOUSE,
        new: orders.filter((o) => o.deliveryStatus === 'assigned'),
        active: orders.filter((o) => ['accepted', 'picked_up', 'out_for_delivery'].includes(o.deliveryStatus)),
        completed: orders.filter((o) => ['delivered', 'rejected'].includes(o.deliveryStatus)).slice(0, 30),
    });
});

exports.summary = asyncHandler(async (req, res) => {
    const pending = await Order.countDocuments({ deliveryBoy: req.user._id, deliveryStatus: 'assigned' });
    res.json({ pending });
});

exports.accept = asyncHandler(async (req, res) => {
    const order = await ownOrder(req);
    if (order.deliveryStatus !== 'assigned') throw httpError(400, 'This order has already been responded to');
    order.deliveryStatus = 'accepted';
    order.acceptedAt = new Date();
    pushHistory(order, 'accepted', `Accepted by ${req.user.name}`);
    await order.save();
    res.json({ message: 'Order accepted', order });
});

exports.reject = asyncHandler(async (req, res) => {
    const order = await ownOrder(req);
    if (order.deliveryStatus !== 'assigned') throw httpError(400, 'This order has already been responded to');
    order.deliveryStatus = 'rejected';
    order.rejectedAt = new Date();
    order.rejectionReason = String(req.body.reason || '').slice(0, 200);
    order.deliveryBoy = null; // frees the order so the admin can reassign it
    pushHistory(order, 'rejected', order.rejectionReason || `Rejected by ${req.user.name}`);
    await order.save();
    res.json({ message: 'Order rejected. The admin will reassign it.', order });
});

exports.markPickedUp = asyncHandler(async (req, res) => {
    const order = await ownOrder(req);
    if (order.deliveryStatus !== 'accepted') throw httpError(400, 'Accept the order before marking it picked up');
    order.deliveryStatus = 'picked_up';
    order.pickedUpAt = new Date();
    pushHistory(order, 'picked_up');
    await order.save();
    res.json({ message: 'Marked as picked up', order });
});

exports.markOutForDelivery = asyncHandler(async (req, res) => {
    const order = await ownOrder(req);
    if (order.deliveryStatus !== 'picked_up') throw httpError(400, 'Mark the order picked up first');
    order.deliveryStatus = 'out_for_delivery';
    order.outForDeliveryAt = new Date();
    pushHistory(order, 'out_for_delivery');
    await order.save();
    res.json({ message: 'Marked as out for delivery', order });
});

// Delivered in one step. The earning is calculated from the straight-line distance from the shop to the customer.
exports.markDelivered = asyncHandler(async (req, res) => {
    const order = await ownOrder(req);
    if (!['picked_up', 'out_for_delivery'].includes(order.deliveryStatus)) {
        throw httpError(400, 'This order is not out for delivery yet');
    }

    if (order.paymentMethod === 'cod' && !order.isPaid) {
        throw httpError(400, 'Collect the payment before marking this order as delivered');
    }

    const addr = order.shippingAddress || {};
    const distanceKm = addr.lat ? Math.round(haversineKm(WAREHOUSE, addr) * 10) / 10 : 0;
    const earning = Math.round(BASE_PAY_PER_ORDER + Math.max(0, distanceKm - FREE_KM) * RATE_PER_EXTRA_KM);

    order.deliveryStatus = 'delivered';
    order.deliveredAt = new Date();
    order.deliveryDistanceKm = distanceKm;
    order.deliveryEarning = earning;
    pushHistory(order, 'delivered', `Delivered by ${req.user.name} · earned ₹${earning}${distanceKm ? ` (${distanceKm} km)` : ''}`);
    if (order.status !== 'Delivered') order.status = 'Delivered';
    await order.save();

    res.json({ message: `Order marked as delivered. You earned ₹${earning} for this delivery.`, order });
});

// Called every ~12 seconds from the delivery partner's phone while they have an active order.
exports.updateLocation = asyncHandler(async (req, res) => {
    const lat = Number(req.body.lat);
    const lng = Number(req.body.lng);
    if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) {
        throw httpError(400, 'Invalid coordinates');
    }
    await User.findByIdAndUpdate(req.user._id, { location: { lat, lng, updatedAt: new Date() } });
    res.json({ message: 'Location updated' });
});

exports.changePassword = asyncHandler(async (req, res) => {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) throw httpError(400, 'Please fill in both fields');
    if (newPassword.length < 6) throw httpError(400, 'New password must be at least 6 characters');

    const user = await User.findById(req.user._id).select('+password');
    // Use the same password-check method your User model uses for login (for example matchPassword or comparePassword).
    const ok = await user.matchPassword(currentPassword);
    if (!ok) throw httpError(400, 'Your current password is incorrect');

    user.password = newPassword; // the model's pre-save hook hashes this
    await user.save();
    res.json({ message: 'Password updated successfully' });
});

// // Everything the earnings screen needs: totals, every delivery list, bonus tiers, salary and payout.
// exports.myEarnings = asyncHandler(async (req, res) => {
//     const startOfToday = new Date();
//     startOfToday.setHours(0, 0, 0, 0);
//     const startOfWeek = new Date(startOfToday);
//     startOfWeek.setDate(startOfWeek.getDate() - startOfWeek.getDay());

//     const [delivered, me, paidAgg] = await Promise.all([
//         Order.find({ deliveryBoy: req.user._id, deliveryStatus: 'delivered' })
//             .sort({ deliveredAt: -1 })
//             .select('deliveryEarning deliveredAt deliveryDistanceKm shippingAddress items'),
//         User.findById(req.user._id).select('monthlySalary'),
//         Payout.aggregate([{ $match: { deliveryBoy: req.user._id } }, { $group: { _id: null, n: { $sum: '$amount' } } }]),
//     ]);

//     const items = delivered.map(toDeliveryItem);
//     const todayItems = items.filter((i) => i.at && new Date(i.at) >= startOfToday);
//     const weekItems = items.filter((i) => i.at && new Date(i.at) >= startOfWeek);
//     const sum = (list) => list.reduce((s, i) => s + (i.earning || 0), 0);

//     // Only the highest unlocked tier is paid for the day. The tiers are not added together.
//     const todayCount = todayItems.length;
//     const tiers = DAILY_BONUS_TIERS.map((t) => ({ ...t, achieved: todayCount >= t.orders }));
//     const unlocked = tiers.filter((t) => t.achieved);
//     const todayBonus = unlocked.length ? unlocked[unlocked.length - 1].bonus : 0;
//     const nextTier = tiers.find((t) => !t.achieved);

//     // Fixed salary is prorated to the days completed in the current month.
//     const now = new Date();
//     const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
//     const daysElapsed = now.getDate();
//     const monthlySalary = me?.monthlySalary || 0;
//     const salaryEarnedThisMonth = Math.round(monthlySalary * (daysElapsed / daysInMonth));

//     const deliveryEarnings = sum(items);
//     const totalPaid = paidAgg[0]?.n || 0;
//     const totalEarned = deliveryEarnings + salaryEarnedThisMonth; // same formula as the admin's pending payout

//     res.json({
//         warehouse: WAREHOUSE,
//         rates: { basePay: BASE_PAY_PER_ORDER, freeKm: FREE_KM, perExtraKm: RATE_PER_EXTRA_KM },
//         today: {
//             orders: todayCount,
//             deliveryEarning: sum(todayItems),
//             bonus: todayBonus,
//             total: sum(todayItems) + todayBonus,
//         },
//         week: { orders: weekItems.length, earning: sum(weekItems) },
//         allTime: { orders: items.length, earning: deliveryEarnings },
//         monthlySalary,
//         salaryEarnedThisMonth,
//         daysInMonth,
//         daysElapsed,
//         deliveryEarnings,
//         totalPaid,
//         pendingPayout: Math.max(0, totalEarned - totalPaid),
//         nextBonus: nextTier ? { ordersNeeded: nextTier.orders - todayCount, bonus: nextTier.bonus } : null,
//         tiers,
//         todayDeliveries: todayItems,
//         weekDeliveries: weekItems,
//         deliveries: items.slice(0, 50),
//         recentDeliveries: items.slice(0, 15),
//     });
// });


exports.myEarnings = asyncHandler(async (req, res) => {
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    const startOfWeek = new Date(startOfToday);
    startOfWeek.setDate(startOfWeek.getDate() - startOfWeek.getDay());

    const [delivered, me] = await Promise.all([
        Order.find({ deliveryBoy: req.user._id, deliveryStatus: 'delivered' })
            .sort({ deliveredAt: -1 })
            .select('deliveryEarning deliveredAt deliveryDistanceKm shippingAddress items'),
        User.findById(req.user._id).select('monthlySalary'),
    ]);

    const items = delivered.map(toDeliveryItem);
    const todayItems = items.filter((i) => i.at && new Date(i.at) >= startOfToday);
    const weekItems = items.filter((i) => i.at && new Date(i.at) >= startOfWeek);
    const sum = (list) => list.reduce((s, i) => s + (i.earning || 0), 0);

    // Same calculation the admin page uses, so both screens always show the same numbers.
    const e = (me && (await getPartnerEarnings([me]))[String(req.user._id)]) || {};
    const todayCount = e.todayDeliveries || 0;
    const todayBonus = e.todayBonus || 0;

    const tiers = DAILY_BONUS_TIERS.map((t) => ({ ...t, achieved: todayCount >= t.orders }));
    const nextTier = tiers.find((t) => !t.achieved);

    const now = new Date();
    const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
    const daysElapsed = now.getDate();

    res.json({
        warehouse: WAREHOUSE,
        rates: { basePay: BASE_PAY_PER_ORDER, freeKm: FREE_KM, perExtraKm: RATE_PER_EXTRA_KM },
        today: {
            orders: todayCount,
            deliveryEarning: sum(todayItems),
            bonus: todayBonus,
            total: sum(todayItems) + todayBonus,
        },
        week: { orders: weekItems.length, earning: sum(weekItems) },
        allTime: { orders: items.length, earning: sum(items) },
        monthlySalary: e.monthlySalary || 0,
        salaryEarnedThisMonth: e.salaryEarnedThisMonth || 0,
        daysInMonth,
        daysElapsed,
        deliveryEarnings: e.deliveryEarnings || 0,
        bonusEarned: e.bonusEarned || 0,
        totalEarned: e.totalEarned || 0,
        totalPaid: e.totalPaid || 0,
        pendingPayout: e.pendingPayout || 0,
        nextBonus: nextTier ? { ordersNeeded: nextTier.orders - todayCount, bonus: nextTier.bonus } : null,
        tiers,
        todayDeliveries: todayItems,
        weekDeliveries: weekItems,
        deliveries: items.slice(0, 50),
        recentDeliveries: items.slice(0, 15),
    });
});