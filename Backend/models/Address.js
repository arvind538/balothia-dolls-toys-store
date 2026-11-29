const mongoose = require('mongoose');

const addressSchema = new mongoose.Schema(
    {
        user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
        name: { type: String, required: true, trim: true },
        phone: { type: String, required: true },
        pincode: { type: String, required: true },
        state: { type: String, required: true, trim: true },
        city: { type: String, required: true, trim: true },
        line1: { type: String, required: true, trim: true, maxlength: 120 }, // house number, flat or building
        area: { type: String, trim: true, maxlength: 120, default: '' }, // street or locality
        landmark: { type: String, trim: true, maxlength: 80, default: '' },
        type: { type: String, enum: ['home', 'work', 'other'], default: 'home' },
        isDefault: { type: Boolean, default: false },
    },
    { timestamps: true }
);

module.exports = mongoose.model('Address', addressSchema);