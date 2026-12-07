// Pay rules for delivery partners. Set these in .env to change them without redeploying.
const num = (v, fallback) => {
    const n = Number(v);
    return Number.isFinite(n) ? n : fallback;
};

module.exports = {
    BASE_PAY_PER_ORDER: num(process.env.DELIVERY_BASE_PAY, 30),
    FREE_KM: num(process.env.DELIVERY_FREE_KM, 3),
    RATE_PER_EXTRA_KM: num(process.env.DELIVERY_RATE_PER_EXTRA_KM, 5),
    DAILY_BONUS_TIERS: [
        { orders: 4, bonus: 50 },
        { orders: 8, bonus: 100 },
        { orders: 12, bonus: 200 },
    ],
};