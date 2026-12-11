const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema(
    {
        name: { type: String, required: true, trim: true },
        email: { type: String, required: true, unique: true, lowercase: true, trim: true },
        password: { type: String, required: true, minlength: 6, select: false },
        phone: String,
        role: { type: String, enum: ['user', 'admin', 'delivery'], default: 'user' },
        wishlist: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Product' }],
        lastLoginAt: Date,
        loginCount: { type: Number, default: 0 },
        // Only meaningful for delivery partner accounts.
        isAvailable: { type: Boolean, default: true }, // whether the delivery partner can currently receive new orders
        vehicleNumber: { type: String, default: '' },
        vehicleType: { type: String, enum: ['cycle', 'motorcycle', 'car'], default: 'motorcycle' },

        monthlySalary: { type: Number, default: 0 }, // fixed monthly pay, if the admin gives one (0 = no fixed salary, per-delivery pay only)

        // Live GPS location, updated every ~12 seconds while an order is active.
        location: {
            lat: { type: Number, default: null },
            lng: { type: Number, default: null },
            updatedAt: { type: Date, default: null },
        },

        resetOtpHash: { type: String, select: false },
        resetOtpExpires: { type: Date, select: false },
        resetOtpSentAt: { type: Date, select: false },
        resetOtpAttempts: { type: Number, default: 0, select: false },
        resetTokenHash: { type: String, select: false },
        resetTokenExpires: { type: Date, select: false },
    },
    { timestamps: true }
);

userSchema.pre('save', async function () {
    if (!this.isModified('password')) return;
    this.password = await bcrypt.hash(this.password, 10);
});

userSchema.methods.matchPassword = function (plain) {
    return bcrypt.compare(plain, this.password);
};

module.exports = mongoose.model('User', userSchema);