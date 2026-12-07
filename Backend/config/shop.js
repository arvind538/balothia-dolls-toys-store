// The shop (warehouse) location. Values come from .env so they can change without a code edit.
const num = (v, fallback) => {
    const n = Number(v);
    return Number.isFinite(n) ? n : fallback;
};

module.exports = {
    WAREHOUSE: {
        lat: num(process.env.SHOP_LAT, 26.9124),
        lng: num(process.env.SHOP_LNG, 75.7873),
        label: process.env.SHOP_NAME || 'Balothia Refrigeration',
    },
};