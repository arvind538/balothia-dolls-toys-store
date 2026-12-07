const mongoose = require('mongoose');

// A record of an actual payment made to a delivery partner (cash, UPI, bank transfer — tracked manually by the admin).
const payoutSchema = new mongoose.Schema(
    {
        deliveryBoy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
        amount: { type: Number, required: true, min: 1 },
        note: { type: String, trim: true, maxlength: 200, default: '' },
        paidBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    },
    { timestamps: true }
);

module.exports = mongoose.model('Payout', payoutSchema);