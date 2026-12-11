const mongoose = require('mongoose');
const Order = require('../models/Order');
const Product = require('../models/Product');
const User = require('../models/User');
const Category = require('../models/Category');
const StockLog = require('../models/StockLog');
const { asyncHandler, httpError } = require('../middleware/error');
const { logStock } = require('../utils/stock');
const { uploadBuffer } = require('../utils/cloudinaryUpload');
const { isEmail, isPhone, isName, passwordError } = require('../utils/validate');
const ContactMessage = require('../models/ContactMessage');
const Payout = require('../models/Payout')
const { DAILY_BONUS_TIERS } = require('../config/delivery');
const { WAREHOUSE } = require('../config/shop');
const { computeRoute } = require('../utils/googleRoutes');
const VEHICLE_TYPES = ['cycle', 'motorcycle', 'car'];
const { getPartnerEarnings } = require('../utils/partnerEarnings');



const TZ = 'Asia/Kolkata';
const EXCLUDED = ['Cancelled', 'Pending Payment'];
const STATUSES = ['Placed', 'Processing', 'Shipped', 'Delivered', 'Cancelled'];
const esc = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const istStart = (d = new Date()) => new Date(`${d.toLocaleDateString('en-CA', { timeZone: TZ })}T00:00:00+05:30`);
const dayRange = (d) => { const from = new Date(`${d}T00:00:00+05:30`); return { $gte: from, $lt: new Date(from.getTime() + 86400000) }; };
const monthRange = (m) => {
    const [y, mo] = m.split('-').map(Number);
    const from = new Date(`${m}-01T00:00:00+05:30`);
    const to = new Date(`${mo === 12 ? y + 1 : y}-${String(mo === 12 ? 1 : mo + 1).padStart(2, '0')}-01T00:00:00+05:30`);
    return { $gte: from, $lt: to };
};

/* ---------------- SALES ---------------- */
const salesRows = async (unit) => {
    const n = unit === 'month' ? 12 : 30;
    const fmt = unit === 'month' ? '%Y-%m' : '%Y-%m-%d';
    const since = new Date();
    if (unit === 'month') since.setMonth(since.getMonth() - (n - 1), 1);
    else since.setDate(since.getDate() - (n - 1));
    since.setHours(0, 0, 0, 0);
    const key = { $dateToString: { format: fmt, date: '$createdAt', timezone: TZ } };

    const [orders, restocks] = await Promise.all([
        Order.aggregate([
            { $match: { status: { $nin: EXCLUDED }, createdAt: { $gte: since } } },
            { $group: { _id: key, revenue: { $sum: '$totalPrice' }, orders: { $sum: 1 }, items: { $sum: { $sum: '$items.qty' } } } },
        ]),
        StockLog.aggregate([
            { $match: { reason: 'restock', createdAt: { $gte: since } } },
            { $group: { _id: key, restocked: { $sum: '$change' } } },
        ]),
    ]);

    const o = Object.fromEntries(orders.map((r) => [r._id, r]));
    const s = Object.fromEntries(restocks.map((r) => [r._id, r]));
    const now = new Date();
    const rows = [];
    for (let i = n - 1; i >= 0; i--) {
        const x = new Date(now);
        if (unit === 'month') x.setMonth(now.getMonth() - i, 1);
        else x.setDate(now.getDate() - i);
        const label = x.toLocaleDateString('en-CA', { timeZone: TZ }).slice(0, unit === 'month' ? 7 : 10);
        rows.push({ label, revenue: o[label]?.revenue || 0, orders: o[label]?.orders || 0, items: o[label]?.items || 0, restocked: s[label]?.restocked || 0 });
    }
    return rows;
};

exports.sales = asyncHandler(async (req, res) => {
    const unit = req.query.unit === 'month' ? 'month' : 'day';
    res.json({ unit, rows: await salesRows(unit) });
});

/* ---------------- DASHBOARD ---------------- */
exports.stats = asyncHandler(async (req, res) => {
    const startToday = istStart();
    const [daily, monthly, totals, products, customers, customersToday, pending, lowStockCount, lowStock, recent, top, statusAgg, recentUsers, catList, catAgg] =
        await Promise.all([
            salesRows('day'),
            salesRows('month'),
            Order.aggregate([{ $match: { status: { $nin: EXCLUDED } } }, { $group: { _id: null, revenue: { $sum: '$totalPrice' }, orders: { $sum: 1 } } }]),
            Product.countDocuments(),
            User.countDocuments({ role: 'user' }),
            User.countDocuments({ role: 'user', createdAt: { $gte: startToday } }),
            Order.countDocuments({ status: { $in: ['Placed', 'Processing'] } }),
            Product.countDocuments({ stock: { $lte: 5 } }),
            Product.find({ stock: { $lte: 5 } }).sort({ stock: 1 }).limit(8).select('name stock images'),
            Order.find({ status: { $ne: 'Pending Payment' } }).sort({ createdAt: -1 }).limit(6).populate('user', 'name email'),
            Product.find().sort({ sold: -1 }).limit(5).select('name sold price images'),
            Order.aggregate([{ $group: { _id: '$status', n: { $sum: 1 } } }]),
            User.find({ role: 'user' }).sort({ createdAt: -1 }).limit(5).select('name email phone createdAt lastLoginAt'),
            Category.find().sort({ createdAt: 1 }).select('name icon image'),
            Product.aggregate([
                { $group: { _id: '$category', products: { $sum: 1 }, stock: { $sum: '$stock' }, sold: { $sum: '$sold' }, low: { $sum: { $cond: [{ $lte: ['$stock', 5] }, 1, 0] } } } },
            ]),
        ]);

    const categoryStats = catList.map((c) => {
        const a = catAgg.find((x) => String(x._id) === String(c._id)) || {};
        return { _id: c._id, name: c.name, icon: c.icon, image: c.image, products: a.products || 0, stock: a.stock || 0, sold: a.sold || 0, low: a.low || 0 };
    });

    res.json({
        today: daily[daily.length - 1],
        month: monthly[monthly.length - 1],
        totalRevenue: totals[0]?.revenue || 0,
        totalOrders: totals[0]?.orders || 0,
        statusCounts: Object.fromEntries(statusAgg.map((s) => [s._id, s.n])),
        products, customers, customersToday, pending, lowStockCount, lowStock, recent, top, recentUsers, categoryStats,
    });
});

exports.notifications = asyncHandler(async (req, res) => {
    const [orders, users, lowStock, messages, unreadMessages, deliveryEvents] = await Promise.all([
        Order.find({ status: { $ne: 'Pending Payment' } }).sort({ createdAt: -1 }).limit(10).populate('user', 'name').select('user totalPrice status createdAt paidAt'),
        User.find({ role: 'user' }).sort({ createdAt: -1 }).limit(10).select('name email createdAt'),
        Product.countDocuments({ stock: { $lte: 5 }, isActive: true }),
        ContactMessage.find().sort({ lastActivityAt: -1, createdAt: -1 }).limit(10).select('name topic status lastReplyBy lastActivityAt createdAt'),
        ContactMessage.countDocuments({ status: 'new' }),
        // Orders a delivery partner has recently accepted, rejected, or delivered.
        Order.find({ deliveryStatus: { $in: ['accepted', 'rejected', 'delivered'] } })
            .sort({ updatedAt: -1 })
            .limit(10)
            .populate('deliveryBoy', 'name')
            .select('deliveryBoy deliveryStatus updatedAt rejectionReason'),
    ]);

    res.json({ orders, users, lowStock, messages, unreadMessages, deliveryEvents, now: new Date().toISOString() });
});

// exports.notifications = asyncHandler(async (req, res) => {
//     const [orders, users, lowStock, messages, unreadMessages] = await Promise.all([
//         Order.find({ status: { $ne: 'Pending Payment' } }).sort({ createdAt: -1 }).limit(10).populate('user', 'name').select('user totalPrice status createdAt paidAt'),
//         User.find({ role: 'user' }).sort({ createdAt: -1 }).limit(10).select('name email createdAt'),
//         Product.countDocuments({ stock: { $lte: 5 }, isActive: true }),
//         ContactMessage.find().sort({ lastActivityAt: -1, createdAt: -1 }).limit(10).select('name topic status lastReplyBy lastActivityAt createdAt'),
//         ContactMessage.countDocuments({ status: 'new' }),
//     ]);
//     res.json({ orders, users, lowStock, messages, unreadMessages, now: new Date().toISOString() });
// });

/* ---------------- PRODUCTS / STOCK ---------------- */
// exports.listProducts = asyncHandler(async (req, res) => {
//     const { search, category, stock, page = 1, limit = 20 } = req.query;
//     const q = {};
//     if (search) q.name = { $regex: esc(search), $options: 'i' };
//     if (category && mongoose.isValidObjectId(category)) q.category = category;
//     if (stock === 'low') q.stock = { $lte: 5 };
//     if (stock === 'out') q.stock = 0;
//     const [items, total] = await Promise.all([
//         Product.find(q).populate('category', 'name').sort({ createdAt: -1 }).skip((page - 1) * limit).limit(+limit),
//         Product.countDocuments(q),
//     ]);
//     res.json({ items, total, pages: Math.ceil(total / limit) });
// });


exports.listProducts = asyncHandler(async (req, res) => {
    const { search, category, stock, status, sort = 'newest', page = 1, limit = 20 } = req.query;
    const q = {};

    if (search && search.trim()) {
        const rx = { $regex: esc(search.trim()), $options: 'i' };
        q.$or = [{ name: rx }, { tags: rx }];
    }
    if (category && mongoose.isValidObjectId(category)) q.category = category;
    if (stock === 'low') q.stock = { $lte: 5 };
    if (stock === 'out') q.stock = 0;
    if (status === 'active') q.isActive = true;
    if (status === 'hidden') q.isActive = false;

    const sorts = {
        newest: { createdAt: -1 },
        sold: { sold: -1, createdAt: -1 },
        'stock-asc': { stock: 1 },
        'price-asc': { price: 1 },
        'price-desc': { price: -1 },
        rating: { rating: -1 },
        name: { name: 1 },
    };
    const lim = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));
    const pg = Math.max(1, parseInt(page, 10) || 1);

    const [items, total] = await Promise.all([
        Product.find(q).populate('category', 'name').sort(sorts[sort] || sorts.newest).skip((pg - 1) * lim).limit(lim),
        Product.countDocuments(q),
    ]);
    res.json({ items, total, pages: Math.ceil(total / lim) });
});

exports.updateStock = asyncHandler(async (req, res) => {
    const p = await Product.findById(req.params.id);
    if (!p) throw httpError(404, 'Product not found');
    const next = req.body.add !== undefined ? p.stock + Number(req.body.add) : Number(req.body.stock);
    if (!Number.isFinite(next) || next < 0) throw httpError(400, 'Invalid stock value');
    const diff = next - p.stock;
    p.stock = next;
    await p.save();
    if (diff !== 0) await logStock(p._id, diff, diff > 0 ? 'restock' : 'adjust', req.user._id, req.body.note);
    res.json(p);
});

exports.uploadImages = asyncHandler(async (req, res) => {
    if (!req.files?.length) throw httpError(400, 'Koi image select nahi ki');
    const results = await Promise.all(req.files.map((f) => uploadBuffer(f.buffer)));
    res.json({ urls: results.map((r) => r.secure_url) });
});


// exports.listOrders = asyncHandler(async (req, res) => {
//     const { status, date, month, q, page = 1, limit = 15 } = req.query;
//     const f = {};
//     if (req.query.deliveryBoy) f.deliveryBoy = req.query.deliveryBoy;
//     if (status === 'pending') f.status = { $in: ['Placed', 'Processing'] };
//     else if (status === 'counted') f.status = { $nin: EXCLUDED };
//     else if (status) f.status = status;

//     if (date && /^\d{4}-\d{2}-\d{2}$/.test(date)) { f.createdAt = dayRange(date); if (!status) f.status = { $nin: EXCLUDED }; }
//     else if (month && /^\d{4}-\d{2}$/.test(month)) { f.createdAt = monthRange(month); if (!status) f.status = { $nin: EXCLUDED }; }

//     if (q && q.trim()) {
//         const rx = esc(q.trim());
//         const users = await User.find({ $or: [{ name: { $regex: rx, $options: 'i' } }, { email: { $regex: rx, $options: 'i' } }] }).select('_id').limit(50);
//         f.$or = [
//             { user: { $in: users.map((u) => u._id) } },
//             { $expr: { $regexMatch: { input: { $toString: '$_id' }, regex: rx, options: 'i' } } },
//         ];
//     }

//     const [items, total] = await Promise.all([
//         Order.find(f).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(+limit).populate('user', 'name email'),
//         Order.countDocuments(f),
//     ]);
//     res.json({ items, total, pages: Math.ceil(total / limit) });
// });


exports.listOrders = asyncHandler(async (req, res) => {
    const { status, date, month, q, page = 1, limit = 15 } = req.query;
    const lim = Math.min(100, Math.max(1, parseInt(limit, 10) || 15));
    const pg = Math.max(1, parseInt(page, 10) || 1);

    const f = {};
    if (req.query.deliveryBoy) f.deliveryBoy = req.query.deliveryBoy;
    if (status === 'pending') f.status = { $in: ['Placed', 'Processing'] };
    else if (status === 'counted') f.status = { $nin: EXCLUDED };
    else if (status) f.status = status;

    if (date && /^\d{4}-\d{2}-\d{2}$/.test(date)) {
        f.createdAt = dayRange(date);
        if (!status) f.status = { $nin: EXCLUDED };
    } else if (month && /^\d{4}-\d{2}$/.test(month)) {
        f.createdAt = monthRange(month);
        if (!status) f.status = { $nin: EXCLUDED };
    }

    if (q && q.trim()) {
        const rx = esc(q.trim());
        const users = await User.find({
            $or: [
                { name: { $regex: rx, $options: 'i' } },
                { email: { $regex: rx, $options: 'i' } },
                { phone: { $regex: rx } },
            ],
        })
            .select('_id')
            .limit(50);
        f.$or = [
            { user: { $in: users.map((u) => u._id) } },
            { $expr: { $regexMatch: { input: { $toString: '$_id' }, regex: rx, options: 'i' } } },
        ];
    }

    const [items, total, statusAgg] = await Promise.all([
        Order.find(f)
            .sort({ createdAt: -1 })
            .skip((pg - 1) * lim)
            .limit(lim)
            .populate('user', 'name email')
            .populate('deliveryBoy', 'name phone vehicleNumber vehicleType location'),
        Order.countDocuments(f),
        // Counts for every status across the whole store, so the tabs are always correct.
        Order.aggregate([{ $group: { _id: '$status', n: { $sum: 1 } } }]),
    ]);

    res.json({
        items,
        total,
        pages: Math.max(1, Math.ceil(total / lim)),
        statusCounts: Object.fromEntries(statusAgg.map((s) => [s._id, s.n])),
        warehouse: WAREHOUSE,
    });
});

// exports.getOrder = asyncHandler(async (req, res) => {
//     const o = await Order.findById(req.params.id)
//         .populate('user', 'name email phone role')
//         .populate('deliveryBoy', 'name phone vehicleNumber vehicleType location');
//     if (!o) throw httpError(404, 'Order not found');
//     res.json(o);
// });


exports.getOrder = asyncHandler(async (req, res) => {
    const o = await Order.findById(req.params.id)
        .populate('user', 'name email phone role')
        .populate('deliveryBoy', 'name phone vehicleNumber vehicleType location');
    if (!o) throw httpError(404, 'Order not found');
    res.json({ ...o.toObject(), warehouse: WAREHOUSE });
});




// exports.getOrder = asyncHandler(async (req, res) => {
//     const o = await Order.findById(req.params.id).populate('user', 'name email phone role');
//     if (!o) throw httpError(404, 'Order not found');
//     res.json(o);
// });

// exports.getOrder = asyncHandler(async (req, res) => {
//     const o = await Order.findById(req.params.id).populate('user', 'name email phone role');
//     if (req.query.deliveryBoy) filter.deliveryBoy = req.query.deliveryBoy;
//     if (!o) throw httpError(404, 'Order not found');
//     res.json(o);
// });

exports.updateOrderStatus = asyncHandler(async (req, res) => {
    const order = await Order.findById(req.params.id);
    if (!order) throw httpError(404, 'Order not found');
    const { status } = req.body;
    if (!STATUSES.includes(status)) throw httpError(400, 'Invalid status');
    if (order.status === 'Cancelled') throw httpError(400, 'Cancelled order cannot be changed');
    if (order.status === 'Pending Payment') throw httpError(400, 'Payment is still pending');

    if (status === 'Cancelled' && order.stockDeducted) {
        await Product.bulkWrite(order.items.map((i) => ({ updateOne: { filter: { _id: i.product }, update: { $inc: { stock: i.qty, sold: -i.qty } } } })));
        await StockLog.insertMany(order.items.map((i) => ({ product: i.product, change: i.qty, reason: 'cancel', note: order._id.toString(), by: req.user._id })));
        order.stockDeducted = false; // Razorpay refund dashboard se manually
    }
    if (status === 'Delivered' && order.paymentMethod === 'cod' && !order.isPaid) {
        order.isPaid = true;
        order.paidAt = new Date();
    }
    order.status = status;
    await order.save();
    res.json(order);
});

exports.listUsers = asyncHandler(async (req, res) => {
    const { search = '', role = '', page = 1, limit = 20 } = req.query;
    const lim = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));
    const pg = Math.max(1, parseInt(page, 10) || 1);

    const q = {};
    if (['user', 'admin', 'delivery'].includes(role)) q.role = role;
    if (search.trim()) {
        const rx = { $regex: esc(search.trim()), $options: 'i' };
        q.$or = [{ name: rx }, { email: rx }, { phone: rx }];
    }

    const [users, total, roleAgg] = await Promise.all([
        User.find(q)
            .select('name email phone role createdAt lastLoginAt loginCount wishlist')
            .sort({ createdAt: -1 })
            .skip((pg - 1) * lim)
            .limit(lim)
            .lean(),
        User.countDocuments(q),
        User.aggregate([{ $group: { _id: '$role', n: { $sum: 1 } } }]),
    ]);

    const ids = users.map((u) => u._id);

    const [customerAgg, pendingAgg, deliveryAgg] = await Promise.all([
        // Counted orders: everything except cancelled and unpaid online orders.
        Order.aggregate([
            { $match: { user: { $in: ids }, status: { $nin: EXCLUDED } } },
            {
                $group: {
                    _id: '$user',
                    orders: { $sum: 1 },
                    spent: { $sum: '$totalPrice' },
                    lastOrderAt: { $max: '$createdAt' },
                },
            },
        ]),
        // Online orders still waiting for payment, so the admin can see them too.
        Order.aggregate([
            { $match: { user: { $in: ids }, status: 'Pending Payment' } },
            { $group: { _id: '$user', n: { $sum: 1 } } },
        ]),
        // Completed deliveries for delivery partner accounts.
        Order.aggregate([
            { $match: { deliveryBoy: { $in: ids }, deliveryStatus: 'delivered' } },
            { $group: { _id: '$deliveryBoy', n: { $sum: 1 } } },
        ]),
    ]);

    const cMap = Object.fromEntries(customerAgg.map((a) => [String(a._id), a]));
    const pMap = Object.fromEntries(pendingAgg.map((a) => [String(a._id), a.n]));
    const dMap = Object.fromEntries(deliveryAgg.map((a) => [String(a._id), a.n]));

    const items = users.map(({ wishlist, ...u }) => {
        const k = String(u._id);
        return {
            ...u,
            wishlistCount: wishlist?.length || 0,
            orders: cMap[k]?.orders || 0,
            spent: cMap[k]?.spent || 0,
            lastOrderAt: cMap[k]?.lastOrderAt || null,
            pendingOrders: pMap[k] || 0,
            deliveries: dMap[k] || 0,
        };
    });

    const counts = Object.fromEntries(roleAgg.map((r) => [r._id, r.n]));
    res.json({ items, total, pages: Math.ceil(total / lim), counts });
});

exports.getUser = asyncHandler(async (req, res) => {
    const user = await User.findById(req.params.id)
        .select('name email phone role wishlist createdAt lastLoginAt loginCount')
        .populate({ path: 'wishlist', select: 'name images price', options: { limit: 8 } });
    if (!user) throw httpError(404, 'User not found');
    const [orders, agg] = await Promise.all([
        Order.find({ user: user._id, status: { $ne: 'Pending Payment' } }).sort({ createdAt: -1 }).limit(50),
        Order.aggregate([{ $match: { user: user._id, status: { $nin: EXCLUDED } } }, { $group: { _id: null, spent: { $sum: '$totalPrice' }, orders: { $sum: 1 } } }]),
    ]);
    res.json({ user, orders, stats: { orders: agg[0]?.orders || 0, spent: agg[0]?.spent || 0 } });
});

exports.createUser = asyncHandler(async (req, res) => {
    const { name, phone, password, role = 'user' } = req.body;
    const email = String(req.body.email || '').trim().toLowerCase();
    if (!isName(name)) throw httpError(400, 'Valid naam daalo');
    if (!isEmail(email)) throw httpError(400, 'Valid email daalo');
    if (!isPhone(phone)) throw httpError(400, '10 digit ka valid mobile number daalo');
    const pErr = passwordError(password);
    if (pErr) throw httpError(400, pErr);
    if (!['user', 'admin'].includes(role)) throw httpError(400, 'Role sirf "user" ya "admin" ho sakta hai');
    if (await User.exists({ email })) throw httpError(409, 'Ye email pehle se registered hai');

    const u = await User.create({ name: name.trim(), email, phone, password, role });
    res.status(201).json({ user: { _id: u._id, name: u.name, email: u.email, phone: u.phone, role: u.role } });
});

exports.updateUserRole = asyncHandler(async (req, res) => {
    const { role } = req.body;
    if (!['user', 'admin'].includes(role)) throw httpError(400, 'Role sirf "user" ya "admin" ho sakta hai');
    if (req.params.id === req.user._id.toString()) throw httpError(400, 'Apna role khud nahi badal sakte');
    const user = await User.findByIdAndUpdate(req.params.id, { role }, { new: true }).select('name email role');
    if (!user) throw httpError(404, 'User not found');
    res.json({ user });
});

exports.deleteUser = asyncHandler(async (req, res) => {
    const id = req.params.id;
    if (id === req.user._id.toString()) throw httpError(400, 'Apna account yahan se delete nahi kar sakte');
    const user = await User.findById(id);
    if (!user) throw httpError(404, 'User not found');
    if (user.role === 'admin' && (await User.countDocuments({ role: 'admin' })) <= 1) throw httpError(400, 'Last admin delete nahi ho sakta');
    if (await Order.exists({ user: id })) throw httpError(400, 'Is user ke orders hain. Delete ki jagah role "user" rakho.');
    await user.deleteOne();
    res.json({ message: 'User delete ho gaya' });
});




// --- Delivery partner management ---

// exports.listDeliveryBoys = asyncHandler(async (req, res) => {
//     const boys = await User.find({ role: 'delivery' }).select('-password').sort({ createdAt: -1 });

//     // For each delivery partner, how many orders are currently with them (useful for the admin to balance the load).
//     const counts = await Order.aggregate([
//         { $match: { deliveryBoy: { $ne: null }, deliveryStatus: { $in: ['assigned', 'accepted', 'picked_up', 'out_for_delivery'] } } },
//         { $group: { _id: '$deliveryBoy', n: { $sum: 1 } } },
//     ]);
//     const countMap = Object.fromEntries(counts.map((c) => [String(c._id), c.n]));

//     res.json(boys.map((b) => ({ ...b.toObject(), activeOrders: countMap[String(b._id)] || 0 })));
// });

exports.listDeliveryBoys = asyncHandler(async (req, res) => {
    const boys = await User.find({ role: 'delivery' }).select('-password').sort({ createdAt: -1 });

    // Orders currently with each partner (used for load balancing).
    const counts = await Order.aggregate([
        {
            $match: {
                deliveryBoy: { $ne: null },
                deliveryStatus: { $in: ['assigned', 'accepted', 'picked_up', 'out_for_delivery'] },
            },
        },
        { $group: { _id: '$deliveryBoy', n: { $sum: 1 } } },
    ]);
    const countMap = Object.fromEntries(counts.map((c) => [String(c._id), c.n]));

    // Earnings, bonus and payouts from the shared calculation.
    const earnings = await getPartnerEarnings(boys);

    res.json(
        boys.map((b) => {
            const id = String(b._id);
            return {
                ...b.toObject(),
                activeOrders: countMap[id] || 0,
                ...earnings[id],
            };
        })
    );
});

// Same data as listDeliveryBoys. Kept as an alias so older routes keep working.
exports.listDeliveryBoysWithEarnings = exports.listDeliveryBoys;



exports.createDeliveryBoy = asyncHandler(async (req, res) => {
    const { name, email, phone, password, vehicleNumber, monthlySalary, vehicleType } = req.body;
    if (!name || !email || !phone || !password) throw httpError(400, 'Name, email, phone and password are required');
    if (password.length < 6) throw httpError(400, 'Password must be at least 6 characters');

    const cleanEmail = email.toLowerCase().trim();
    if (await User.findOne({ email: cleanEmail })) throw httpError(400, 'A user with this email already exists');

    const boy = await User.create({
        name: name.trim(),
        email: cleanEmail,
        phone: String(phone).trim(),
        password,
        role: 'delivery',
        vehicleNumber: vehicleNumber || '',
        vehicleType: VEHICLE_TYPES.includes(vehicleType) ? vehicleType : 'motorcycle',
        monthlySalary: Math.max(0, Number(monthlySalary) || 0),
    });

    res.status(201).json({ ...boy.toObject(), password: undefined });
});



exports.updateDeliveryBoy = asyncHandler(async (req, res) => {
    const boy = await User.findOne({ _id: req.params.id, role: 'delivery' });
    if (!boy) throw httpError(404, 'Delivery partner not found');

    const { name, phone, vehicleNumber, isAvailable, password, monthlySalary, vehicleType } = req.body;
    if (name) boy.name = name.trim();
    if (phone) boy.phone = String(phone).trim();
    if (vehicleNumber !== undefined) boy.vehicleNumber = vehicleNumber;
    if (isAvailable !== undefined) boy.isAvailable = !!isAvailable;
    if (monthlySalary !== undefined) boy.monthlySalary = Math.max(0, Number(monthlySalary) || 0);
    if (VEHICLE_TYPES.includes(vehicleType)) boy.vehicleType = vehicleType;
    if (password) {
        if (password.length < 6) throw httpError(400, 'Password must be at least 6 characters');
        boy.password = password; // the User model's pre-save hook hashes this
    }

    await boy.save();
    res.json({ ...boy.toObject(), password: undefined });
});

exports.removeDeliveryBoy = asyncHandler(async (req, res) => {
    const active = await Order.countDocuments({
        deliveryBoy: req.params.id,
        deliveryStatus: { $in: ['assigned', 'accepted', 'picked_up', 'out_for_delivery'] },
    });
    if (active > 0) throw httpError(400, 'This delivery partner has active orders. Reassign them first.');

    await User.findOneAndDelete({ _id: req.params.id, role: 'delivery' });
    res.json({ message: 'Delivery partner removed' });
});

// --- Assigning an order to a delivery partner ---

// exports.assignDelivery = asyncHandler(async (req, res) => {
//     const { deliveryBoyId } = req.body;
//     const order = await Order.findById(req.params.id);
//     if (!order) throw httpError(404, 'Order not found');

//     const boy = await User.findOne({ _id: deliveryBoyId, role: 'delivery' });
//     if (!boy) throw httpError(404, 'Delivery partner not found');

//     order.deliveryBoy = boy._id;
//     order.deliveryStatus = 'assigned';
//     order.assignedAt = new Date();
//     order.deliveryHistory.push({ status: 'assigned', note: `Assigned to ${boy.name}` });
//     await order.save();

//     res.json({ message: `Order assigned to ${boy.name}`, order });
// });


exports.assignDelivery = asyncHandler(async (req, res) => {
    const { deliveryBoyId } = req.body;
    const order = await Order.findById(req.params.id);
    if (!order) throw httpError(404, 'Order not found');

    const boy = await User.findOne({ _id: deliveryBoyId, role: 'delivery' });
    if (!boy) throw httpError(404, 'Delivery partner not found');

    order.deliveryBoy = boy._id;
    order.deliveryStatus = 'assigned';
    order.assignedAt = new Date();
    order.deliveryHistory.push({ status: 'assigned', note: `Assigned to ${boy.name}` });

    // Road route from the shop to the customer, for this rider's vehicle type.
    // If Google is unavailable, routeInfo stays as it was and the screens use the straight-line fallback.
    const addr = order.shippingAddress || {};
    const lat = Number(addr.lat);
    const lng = Number(addr.lng);
    const hasCoords =
        addr.lat != null && addr.lng != null && Number.isFinite(lat) && Number.isFinite(lng) && !(lat === 0 && lng === 0);

    if (hasCoords) {
        const route = await computeRoute({
            origin: WAREHOUSE,
            destination: { lat, lng },
            mode: boy.vehicleType || 'motorcycle',
        });
        if (route) {
            order.routeInfo = {
                mode: route.mode,
                distanceM: route.distanceM,
                durationS: route.durationS,
                updatedAt: new Date(),
            };
        }
    }

    await order.save();
    res.json({ message: `Order assigned to ${boy.name}`, order });
});



// Generates a fresh password (the old one is hashed and cannot be read back) and emails it to the delivery partner.
exports.sendDeliveryCredentials = asyncHandler(async (req, res) => {
    const boy = await User.findOne({ _id: req.params.id, role: 'delivery' });
    if (!boy) throw httpError(404, 'Delivery partner not found');

    const tempPassword = Math.random().toString(36).slice(-8) + Math.floor(Math.random() * 10);
    boy.password = tempPassword;
    await boy.save();

    const { sendDeliveryCredentialsMail } = require('../utils/mailer');
    let emailed = false;
    try {
        const r = await sendDeliveryCredentialsMail({ to: boy.email, name: boy.name, email: boy.email, password: tempPassword });
        emailed = r.sent;
    } catch (e) {
        console.error('Delivery credentials mail error:', e.message);
    }

    res.json({
        message: emailed ? `Login details emailed to ${boy.email}` : 'Could not send the email. Share the password below manually.',
        emailed,
        tempPassword: emailed ? undefined : tempPassword, // shown on screen only if the email could not be sent
    });
});

// exports.trackOrderAdmin = asyncHandler(async (req, res) => {
//     const order = await Order.findById(req.params.id).populate('deliveryBoy', 'name phone vehicleNumber location');
//     if (!order) throw httpError(404, 'Order not found');
//     res.json({
//         status: order.status,
//         deliveryStatus: order.deliveryStatus,
//         deliveryHistory: order.deliveryHistory,
//         shippingAddress: order.shippingAddress,
//         deliveryBoy: order.deliveryBoy
//             ? { name: order.deliveryBoy.name, phone: order.deliveryBoy.phone, vehicleNumber: order.deliveryBoy.vehicleNumber, location: order.deliveryBoy.location }
//             : null,
//         warehouse: require('../config/shop').WAREHOUSE,
//     });
// });

exports.trackOrderAdmin = asyncHandler(async (req, res) => {
    const order = await Order.findById(req.params.id).populate(
        'deliveryBoy',
        'name phone vehicleNumber vehicleType location'
    );
    if (!order) throw httpError(404, 'Order not found');

    const b = order.deliveryBoy;

    res.json({
        status: order.status,
        deliveryStatus: order.deliveryStatus,
        deliveryHistory: order.deliveryHistory,
        shippingAddress: order.shippingAddress,
        routeInfo: order.routeInfo || null,
        payment: {
            method: order.paymentMethod,
            isPaid: !!order.isPaid,
            totalPrice: order.totalPrice || 0,
        },
        deliveryBoy: b
            ? {
                _id: String(b._id),
                name: b.name,
                phone: b.phone,
                vehicleNumber: b.vehicleNumber,
                vehicleType: b.vehicleType || 'motorcycle',
                location: b.location || null,
            }
            : null,
        warehouse: WAREHOUSE,
    });
});


exports.listDeliveryBoysWithEarnings = asyncHandler(async (req, res) => {
    const boys = await User.find({ role: 'delivery' }).select('-password').sort({ createdAt: -1 });

    const earnings = await Order.aggregate([
        { $match: { deliveryBoy: { $ne: null }, deliveryStatus: 'delivered' } },
        { $group: { _id: '$deliveryBoy', total: { $sum: '$deliveryEarning' }, orders: { $sum: 1 } } },
    ]);
    const paid = await Payout.aggregate([{ $group: { _id: '$deliveryBoy', total: { $sum: '$amount' } } }]);
    const activeCounts = await Order.aggregate([
        { $match: { deliveryBoy: { $ne: null }, deliveryStatus: { $in: ['assigned', 'accepted', 'picked_up', 'out_for_delivery'] } } },
        { $group: { _id: '$deliveryBoy', n: { $sum: 1 } } },
    ]);

    // This calendar month's delivered orders, for a prorated view of the fixed salary earned so far.
    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
    const daysSoFar = now.getDate();

    const earnMap = Object.fromEntries(earnings.map((e) => [String(e._id), e]));
    const paidMap = Object.fromEntries(paid.map((p) => [String(p._id), p.total]));
    const activeMap = Object.fromEntries(activeCounts.map((a) => [String(a._id), a.n]));

    res.json(
        boys.map((b) => {
            const id = String(b._id);
            const deliveryEarnings = earnMap[id]?.total || 0;
            const salaryEarnedThisMonth = Math.round((b.monthlySalary || 0) * (daysSoFar / daysInMonth));
            const totalEarned = deliveryEarnings + salaryEarnedThisMonth;
            const totalPaid = paidMap[id] || 0;
            return {
                ...b.toObject(),
                activeOrders: activeMap[id] || 0,
                totalDeliveries: earnMap[id]?.orders || 0,
                deliveryEarnings,
                monthlySalary: b.monthlySalary || 0,
                salaryEarnedThisMonth,
                totalEarned,
                pendingPayout: Math.max(0, totalEarned - totalPaid),
            };
        })
    );
});

exports.recordPayout = asyncHandler(async (req, res) => {
    const amt = Math.round(Number(req.body.amount));
    if (!Number.isFinite(amt) || amt <= 0) throw httpError(400, 'Please enter a valid payout amount');

    const note = String(req.body.note || '').trim().slice(0, 200);

    const boy = await User.findOne({ _id: req.params.id, role: 'delivery' });
    if (!boy) throw httpError(404, 'Delivery partner not found');

    // Server-side check: the amount can never be more than what is pending right now.
    const before = (await getPartnerEarnings([boy]))[String(boy._id)];
    const pending = Math.max(0, Math.round(before?.pendingPayout || 0));

    if (pending <= 0) throw httpError(400, 'Nothing is pending for this partner');
    if (amt > pending) throw httpError(400, `Amount cannot be more than the pending ₹${pending}`);

    const payout = await Payout.create({
        deliveryBoy: boy._id,
        amount: amt,
        note,
        paidBy: req.user._id,
    });

    // Safety net: if two payouts were submitted at the same moment, undo this one.
    const after = (await getPartnerEarnings([boy]))[String(boy._id)];
    if ((after?.totalPaid || 0) > (after?.totalEarned || 0)) {
        await Payout.deleteOne({ _id: payout._id });
        throw httpError(409, 'Pending amount changed. Refresh the page and try again.');
    }

    res.status(201).json({
        message: `Payout of ₹${amt} recorded for ${boy.name}`,
        payout,
        remainingPending: pending - amt,
    });
});

exports.deliveryBoyPayoutHistory = asyncHandler(async (req, res) => {
    const payouts = await Payout.find({ deliveryBoy: req.params.id }).sort({ createdAt: -1 });
    res.json(payouts);
});

exports.deliveryBoyOrders = asyncHandler(async (req, res) => {
    const orders = await Order.find({ deliveryBoy: req.params.id })
        .sort({ createdAt: -1 })
        .limit(50)
        .populate('user', 'name email phone');
    res.json(orders);
});


// Full detail for a single delivery partner: profile, earnings breakdown, bonus tiers, recent deliveries, and payout history.
// Used by Admin → Users → "View Details" when the account is a delivery partner.
exports.getDeliveryBoyDetail = asyncHandler(async (req, res) => {
    const boy = await User.findOne({ _id: req.params.id, role: 'delivery' }).select('-password');
    if (!boy) throw httpError(404, 'Delivery partner not found');

    const [delivered, activeOrders, payouts] = await Promise.all([
        Order.find({ deliveryBoy: boy._id, deliveryStatus: 'delivered' }).select('deliveryEarning deliveredAt').sort({ deliveredAt: -1 }),
        Order.countDocuments({ deliveryBoy: boy._id, deliveryStatus: { $in: ['assigned', 'accepted', 'picked_up', 'out_for_delivery'] } }),
        Payout.find({ deliveryBoy: boy._id }).sort({ createdAt: -1 }),
    ]);

    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const startOfWeek = new Date(startOfToday);
    startOfWeek.setDate(startOfWeek.getDate() - startOfWeek.getDay());
    const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();

    const sum = (list) => list.reduce((s, o) => s + (o.deliveryEarning || 0), 0);
    const todayOrders = delivered.filter((o) => o.deliveredAt >= startOfToday);
    const weekOrders = delivered.filter((o) => o.deliveredAt >= startOfWeek);

    const monthlySalary = boy.monthlySalary || 0;
    const salaryEarnedThisMonth = Math.round(monthlySalary * (now.getDate() / daysInMonth));
    const deliveryEarnings = sum(delivered);
    const totalEarned = deliveryEarnings + salaryEarnedThisMonth;
    const totalPaid = payouts.reduce((s, p) => s + p.amount, 0);

    const tiers = DAILY_BONUS_TIERS.map((t) => ({ ...t, achieved: todayOrders.length >= t.orders }));
    const earnedTiers = tiers.filter((t) => t.achieved);
    const todayBonus = earnedTiers.length ? earnedTiers[earnedTiers.length - 1].bonus : 0;

    res.json({
        boy,
        activeOrders,
        monthlySalary,
        salaryEarnedThisMonth,
        deliveryEarnings,
        totalEarned,
        totalPaid,
        pendingPayout: Math.max(0, totalEarned - totalPaid),
        today: { orders: todayOrders.length, earning: sum(todayOrders), bonus: todayBonus },
        week: { orders: weekOrders.length, earning: sum(weekOrders) },
        tiers,
        recentDeliveries: delivered.slice(0, 15).map((o) => ({ orderId: o._id, at: o.deliveredAt, earning: o.deliveryEarning })),
        payouts,
    });
});




/* ---------------- PAYMENTS LEDGER ---------------- */

const PAY_SORTS = {
    newest: { createdAt: -1 },
    oldest: { createdAt: 1 },
    'amount-desc': { totalPrice: -1, createdAt: -1 },
    'amount-asc': { totalPrice: 1, createdAt: -1 },
};

// Shared expression helpers for the summary aggregation.
const IS_COD = { $eq: ['$paymentMethod', 'cod'] };
const IS_PAID = { $eq: ['$isPaid', true] };
const IS_CANCELLED = { $eq: ['$status', 'Cancelled'] };
const IS_PENDING_PAY = { $eq: ['$status', 'Pending Payment'] };
const not = (x) => ({ $not: [x] });
const both = (...xs) => ({ $and: xs });
const countIf = (cond) => ({ $sum: { $cond: [cond, 1, 0] } });
const sumIf = (cond) => ({ $sum: { $cond: [cond, '$totalPrice', 0] } });

const PAID_COND = both(IS_PAID, not(IS_CANCELLED));
const DUE_COND = both(IS_COD, not(IS_PAID), not(IS_CANCELLED), not(IS_PENDING_PAY));
const PENDING_COND = both(not(IS_COD), not(IS_PAID), IS_PENDING_PAY);

// Builds the Mongo filter from the query string used by the Payments page.
const buildPaymentFilter = async ({ method, pstatus, from, to, q }) => {
    const and = [];

    if (method === 'online') and.push({ paymentMethod: { $ne: 'cod' } });
    if (method === 'cod') and.push({ paymentMethod: 'cod' });
    if (method === 'upi') and.push({ paymentMethod: 'cod' }, { 'doorPayment.method': 'upi' });
    if (method === 'cash') and.push({ paymentMethod: 'cod' }, { 'doorPayment.method': 'cash' });

    // Abandoned online checkouts ("Pending Payment") are hidden from the default list.
    if (pstatus === 'paid') and.push({ isPaid: true, status: { $ne: 'Cancelled' } });
    else if (pstatus === 'due') and.push({ paymentMethod: 'cod', isPaid: false, status: { $nin: ['Cancelled', 'Pending Payment'] } });
    else if (pstatus === 'pending') and.push({ paymentMethod: { $ne: 'cod' }, isPaid: false, status: 'Pending Payment' });
    else if (pstatus === 'cancelled') and.push({ status: 'Cancelled' });
    else and.push({ status: { $ne: 'Pending Payment' } });

    // Dates are interpreted in IST, the same way the rest of the admin panel does.
    const createdAt = {};
    if (from && /^\d{4}-\d{2}-\d{2}$/.test(from)) createdAt.$gte = dayRange(from).$gte;
    if (to && /^\d{4}-\d{2}-\d{2}$/.test(to)) createdAt.$lt = dayRange(to).$lt;
    if (Object.keys(createdAt).length) and.push({ createdAt });

    const term = String(q || '').trim();
    if (term) {
        const rx = esc(term);
        const users = await User.find({
            $or: [
                { name: { $regex: rx, $options: 'i' } },
                { email: { $regex: rx, $options: 'i' } },
                { phone: { $regex: rx } },
            ],
        })
            .select('_id')
            .limit(100);

        and.push({
            $or: [
                { user: { $in: users.map((u) => u._id) } },
                { $expr: { $regexMatch: { input: { $toString: '$_id' }, regex: rx, options: 'i' } } },
                { 'doorPayment.paymentId': { $regex: rx, $options: 'i' } },
                { 'doorPayment.qrId': { $regex: rx, $options: 'i' } },
                { razorpayPaymentId: { $regex: rx, $options: 'i' } },
            ],
        });
    }

    return and.length ? { $and: and } : {};
};

const methodOf = (o) => {
    if (o.paymentMethod !== 'cod') return { key: 'online', label: 'Online (Razorpay)' };
    if (o.doorPayment?.method === 'upi') return { key: 'upi', label: 'COD · UPI QR' };
    if (o.doorPayment?.method === 'cash') return { key: 'cash', label: 'COD · Cash' };
    return { key: 'cod', label: 'Cash on delivery' };
};

const stateOf = (o) => {
    if (o.status === 'Cancelled') return { key: 'cancelled', label: 'Cancelled' };
    if (o.isPaid) return { key: 'paid', label: 'Paid' };
    if (o.paymentMethod === 'cod') return { key: 'due', label: 'Due on delivery' };
    return { key: 'pending', label: 'Awaiting payment' };
};

const toPaymentRow = (o) => ({
    _id: String(o._id),
    code: String(o._id).slice(-6).toUpperCase(),
    createdAt: o.createdAt,
    paidAt: o.paidAt || null,
    totalPrice: o.totalPrice || 0,
    shippingPrice: o.shippingPrice || 0,
    status: o.status,
    isPaid: !!o.isPaid,
    method: methodOf(o),
    state: stateOf(o),
    reference: o.doorPayment?.paymentId || o.razorpayPaymentId || o.doorPayment?.qrId || '',
    customer: {
        name: o.user?.name || o.shippingAddress?.name || 'Customer',
        email: o.user?.email || '',
        phone: o.shippingAddress?.phone || o.user?.phone || '',
    },
    items: (o.items || []).map((i) => ({
        name: i.name,
        qty: i.qty || 1,
        price: i.price || 0,
        image: i.image || '',
    })),
});

exports.listPayments = asyncHandler(async (req, res) => {
    const query = {
        method: String(req.query.method || ''),
        pstatus: String(req.query.pstatus || ''),
        from: String(req.query.from || ''),
        to: String(req.query.to || ''),
        q: String(req.query.q || ''),
    };
    const sort = PAY_SORTS[req.query.sort] ? req.query.sort : 'newest';
    const limit = Math.min(1000, Math.max(1, parseInt(req.query.limit, 10) || 15));
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);

    const filter = await buildPaymentFilter(query);

    const [orders, total, agg] = await Promise.all([
        Order.find(filter)
            .sort(PAY_SORTS[sort])
            .skip((page - 1) * limit)
            .limit(limit)
            .populate('user', 'name email phone'),
        Order.countDocuments(filter),
        Order.aggregate([
            { $match: filter },
            {
                $group: {
                    _id: null,
                    count: { $sum: 1 },
                    collected: sumIf(PAID_COND),
                    due: sumIf(DUE_COND),
                    paidCount: countIf(PAID_COND),
                    dueCount: countIf(DUE_COND),
                    pendingCount: countIf(PENDING_COND),
                    cancelledCount: countIf(IS_CANCELLED),
                    online: countIf(not(IS_COD)),
                    cod: countIf(IS_COD),
                    upi: countIf(both(IS_COD, { $eq: ['$doorPayment.method', 'upi'] })),
                    cash: countIf(both(IS_COD, { $eq: ['$doorPayment.method', 'cash'] })),
                },
            },
        ]),
    ]);

    const s = agg[0] || {};

    res.json({
        items: orders.map(toPaymentRow),
        total,
        pages: Math.max(1, Math.ceil(total / limit)),
        summary: {
            count: s.count || 0,
            collected: s.collected || 0,
            due: s.due || 0,
            byState: {
                paid: s.paidCount || 0,
                due: s.dueCount || 0,
                pending: s.pendingCount || 0,
                cancelled: s.cancelledCount || 0,
            },
            byMethod: {
                online: s.online || 0,
                cod: s.cod || 0,
                upi: s.upi || 0,
                cash: s.cash || 0,
            },
        },
    });
});