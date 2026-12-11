const mongoose = require('mongoose');

const orderSchema = new mongoose.Schema(
    {
        user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
        items: [
            {
                product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
                name: String,
                image: String,
                price: Number,
                qty: Number,
            },
        ],
        shippingAddress: {
            name: { type: String, required: true },
            phone: { type: String, required: true },
            address: { type: String, required: true },
            city: { type: String, required: true },
            state: { type: String, required: true },
            pincode: { type: String, required: true },
            lat: { type: Number, default: null },
            lng: { type: Number, default: null },
            landmark: String,
            addressType: { type: String, enum: ['Home', 'Work', 'Other'], default: 'Home' },
        },
        paymentMethod: { type: String, enum: ['razorpay', 'cod'], required: true },
        razorpayOrderId: String,
        razorpayPaymentId: String,
        itemsPrice: Number,
        shippingPrice: Number,
        gstIncluded: Number,
        totalPrice: Number,
        isPaid: { type: Boolean, default: false },
        paidAt: Date,
        // Payment collected at the door for COD orders (UPI QR or cash)
        doorPayment: {
            method: { type: String, enum: ['upi', 'cash'], default: null },
            status: { type: String, enum: ['none', 'pending', 'paid'], default: 'none' },
            qrId: { type: String, default: '' },
            qrImageUrl: { type: String, default: '' },
            amount: { type: Number, default: 0 },
            expiresAt: { type: Date, default: null },
            paymentId: { type: String, default: '' },
            paidAt: { type: Date, default: null },
            collectedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
        },
        stockDeducted: { type: Boolean, default: false },
        status: {
            type: String,
            enum: ['Pending Payment', 'Placed', 'Processing', 'Shipped', 'Delivered', 'Cancelled'],
            default: 'Placed',
        },

        // Shop to customer road route, calculated once when the order is assigned
        routeInfo: {
            mode: { type: String, default: '' },
            distanceM: { type: Number, default: 0 },
            durationS: { type: Number, default: 0 },
            updatedAt: { type: Date, default: null },
        },


        // Delivery assignment and tracking.
        deliveryBoy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
        deliveryStatus: {
            type: String,
            enum: ['unassigned', 'assigned', 'accepted', 'rejected', 'picked_up', 'out_for_delivery', 'delivered'],
            default: 'unassigned',
        },
        deliveryOtp: { type: String, default: null }, // sent to the customer, entered by the delivery partner to confirm delivery
        deliveryHistory: [
            {
                status: String,
                at: { type: Date, default: Date.now },
                note: String,
            },
        ],
        assignedAt: Date,
        acceptedAt: Date,
        pickedUpAt: Date,
        outForDeliveryAt: Date,
        deliveredAt: Date,
        rejectedAt: Date,
        rejectionReason: String,

        deliveryEarning: { type: Number, default: 0 }, // what the delivery partner earned for this order
        deliveryDistanceKm: { type: Number, default: 0 },
        earningPaidOut: { type: Boolean, default: false }, // whether this amount has been included in a recorded payout


    },
    { timestamps: true }
);

module.exports = mongoose.model('Order', orderSchema);