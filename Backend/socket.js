const mongoose = require('mongoose');
const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const User = require('./models/User');
const Order = require('./models/Order');

const ACTIVE = ['assigned', 'accepted', 'picked_up', 'out_for_delivery'];
const DB_SAVE_MS = 10000;
const ORDER_CACHE_MS = 15000;

let io = null;
const lastSave = new Map();

function initSocket(server) {
    io = new Server(server, {
        cors: {
            origin: (process.env.FRONTEND_URL || 'http://localhost:3000').split(','),
            credentials: true,
        },
        transports: ['websocket', 'polling'],
    });

    // Every connection must send a valid token. The role comes from the database, never from the client.
    io.use(async (socket, next) => {
        try {
            const token = socket.handshake.auth?.token;
            if (!token) return next(new Error('unauthorized'));

            // If your JWT payload uses another key than "id", change it here.
            const decoded = jwt.verify(token, process.env.JWT_SECRET);
            const user = await User.findById(decoded.id).select('role vehicleType');
            if (!user) return next(new Error('unauthorized'));

            socket.data.user = {
                id: String(user._id),
                role: user.role,
                vehicleType: user.vehicleType || 'motorcycle',
            };
            socket.data.orderIds = [];
            socket.data.orderAt = 0;
            next();
        } catch {
            next(new Error('unauthorized'));
        }
    });

    io.on('connection', (socket) => {
        const { id, role, vehicleType } = socket.data.user;

        // Customer (own order) or admin (any order): start listening to the rider of that order.
        socket.on('order:subscribe', async (orderId, ack) => {
            try {
                if (!mongoose.isValidObjectId(orderId)) return ack?.({ ok: false });

                const order = await Order.findById(orderId)
                    .select('user deliveryBoy deliveryStatus')
                    .populate('deliveryBoy', 'location vehicleType');
                if (!order) return ack?.({ ok: false });

                const isOwner = String(order.user) === id;
                if (!isOwner && role !== 'admin') return ack?.({ ok: false });

                socket.join(`order:${orderId}`);

                const loc = order.deliveryBoy?.location;
                ack?.({
                    ok: true,
                    active: ACTIVE.includes(order.deliveryStatus),
                    rider: loc?.lat
                        ? {
                            lat: loc.lat,
                            lng: loc.lng,
                            at: loc.updatedAt,
                            vehicle: order.deliveryBoy.vehicleType || 'motorcycle',
                        }
                        : null,
                });
            } catch {
                ack?.({ ok: false });
            }
        });

        socket.on('order:unsubscribe', (orderId) => {
            if (mongoose.isValidObjectId(orderId)) socket.leave(`order:${orderId}`);
        });

        // Delivery partner: GPS push. Only riders can send it.
        socket.on('rider:position', async (p) => {
            if (role !== 'delivery') return;

            const lat = Number(p?.lat);
            const lng = Number(p?.lng);
            if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) return;

            const now = Date.now();
            const payload = {
                lat,
                lng,
                accuracy: Number(p.accuracy) || 0,
                heading: Number.isFinite(Number(p.heading)) ? Number(p.heading) : null,
                at: now,
                vehicle: vehicleType,
            };

            // Database write at most once every 10 seconds. Live listeners still get every update.
            if (!lastSave.has(id) || now - lastSave.get(id) >= DB_SAVE_MS) {
                lastSave.set(id, now);
                User.updateOne({ _id: id }, { location: { lat, lng, updatedAt: new Date(now) } }).catch(() => { });
            }

            // Refresh the rider's active order list every 15 seconds, not on every GPS update.
            if (now - socket.data.orderAt > ORDER_CACHE_MS) {
                const orders = await Order.find({ deliveryBoy: id, deliveryStatus: { $in: ACTIVE } }).select('_id');
                socket.data.orderIds = orders.map((o) => String(o._id));
                socket.data.orderAt = now;
            }

            socket.data.orderIds.forEach((orderId) => {
                io.to(`order:${orderId}`).emit('rider:position', { orderId, ...payload });
            });
        });

        socket.on('disconnect', () => {
            if (role === 'delivery') lastSave.delete(id);
        });
    });

    return io;
}

module.exports = { initSocket };