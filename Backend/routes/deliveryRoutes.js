const router = require('express').Router();
const { protect, deliveryOnly } = require('../middleware/auth');
const c = require('../controllers/deliveryController');
const door = require('../controllers/doorPaymentController');

// Every route below needs a logged-in delivery partner. This line applies both checks once.
router.use(protect, deliveryOnly);

router.get('/orders', c.myOrders);
router.get('/summary', c.summary);
router.post('/orders/:id/accept', c.accept);
router.post('/orders/:id/reject', c.reject);
router.post('/orders/:id/picked-up', c.markPickedUp);
router.post('/orders/:id/out-for-delivery', c.markOutForDelivery);
router.post('/orders/:id/delivered', c.markDelivered);
router.patch('/location', c.updateLocation);
router.post('/change-password', c.changePassword);
router.get('/earnings', c.myEarnings);

// COD payment at the door (UPI QR and cash)
router.post('/orders/:id/door-qr', door.createDoorQr);
router.get('/orders/:id/door-payment', door.doorPaymentStatus);
router.post('/orders/:id/cash-collected', door.cashCollected);

module.exports = router;