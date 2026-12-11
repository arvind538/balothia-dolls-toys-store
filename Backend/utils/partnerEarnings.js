const mongoose = require('mongoose');
const Order = require('../models/Order');
const Payout = require('../models/Payout');
const { DAILY_BONUS_TIERS } = require('../config/delivery');

const TZ = 'Asia/Kolkata';

// Only the highest tier reached on a day is paid, the same rule the rider screen uses.
const bonusFor = (count) => {
    let best = null;
    for (const t of DAILY_BONUS_TIERS) {
        if (count >= t.orders && (!best || t.bonus > best.bonus)) best = t;
    }
    return best ? best.bonus : 0;
};

// users: array of user documents that have _id and monthlySalary.
// Returns { [userId]: earnings } for every user passed in.
async function getPartnerEarnings(users) {
    if (!users?.length) return {};

    const ids = users.map((u) => new mongoose.Types.ObjectId(String(u._id)));

    // Today's date in IST, as YYYY-MM-DD.
    const todayKey = new Date().toLocaleDateString('en-CA', { timeZone: TZ });
    const [year, month] = todayKey.split('-').map(Number);
    const daysSoFar = Number(todayKey.slice(8, 10));
    const daysInMonth = new Date(year, month, 0).getDate();

    const [perDay, paidRows] = await Promise.all([
        // Delivered orders grouped by rider and IST day: count and delivery pay.
        Order.aggregate([
            { $match: { deliveryBoy: { $in: ids }, deliveryStatus: 'delivered' } },
            {
                $group: {
                    _id: {
                        boy: '$deliveryBoy',
                        day: { $dateToString: { format: '%Y-%m-%d', date: '$deliveredAt', timezone: TZ } },
                    },
                    count: { $sum: 1 },
                    earning: { $sum: '$deliveryEarning' },
                },
            },
        ]),
        // Everything already paid out to each rider.
        Payout.aggregate([
            { $match: { deliveryBoy: { $in: ids } } },
            { $group: { _id: '$deliveryBoy', total: { $sum: '$amount' } } },
        ]),
    ]);

    const paidMap = Object.fromEntries(paidRows.map((p) => [String(p._id), p.total]));
    const out = {};

    users.forEach((u) => {
        out[String(u._id)] = {
            deliveries: 0,
            deliveryEarnings: 0,
            bonusEarned: 0,
            todayDeliveries: 0,
            todayBonus: 0,
        };
    });

    perDay.forEach((row) => {
        const e = out[String(row._id.boy)];
        if (!e) return;
        const bonus = bonusFor(row.count);
        e.deliveries += row.count;
        e.deliveryEarnings += row.earning || 0;
        e.bonusEarned += bonus;
        if (row._id.day === todayKey) {
            e.todayDeliveries = row.count;
            e.todayBonus = bonus;
        }
    });

    users.forEach((u) => {
        const id = String(u._id);
        const e = out[id];
        const monthlySalary = u.monthlySalary || 0;

        e.monthlySalary = monthlySalary;
        e.salaryEarnedThisMonth = Math.round((monthlySalary * daysSoFar) / daysInMonth);
        e.totalPaid = paidMap[id] || 0;
        e.totalEarned = e.deliveryEarnings + e.bonusEarned + e.salaryEarnedThisMonth;
        e.pendingPayout = Math.max(0, e.totalEarned - e.totalPaid);
    });

    return out;
}

module.exports = { getPartnerEarnings, bonusFor };