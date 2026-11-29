const router = require('express').Router();
const { protect, adminOnly } = require('../middleware/auth');
const c = require('../controllers/productController');

// Browsing the catalogue is open to everyone, like any normal store.
router.get('/', c.getProducts);
router.get('/:id', c.getProduct);

router.post('/', protect, adminOnly, c.createProduct);
router.put('/:id', protect, adminOnly, c.updateProduct);
router.delete('/:id', protect, adminOnly, c.deleteProduct);

module.exports = router;










// const router = require('express').Router();
// const { protect, adminOnly } = require('../middleware/auth');
// const c = require('../controllers/productController');

// router.get('/', c.getProducts);
// router.get('/:id', c.getProduct);
// router.post('/', protect, adminOnly, c.createProduct);
// router.put('/:id', protect, adminOnly, c.updateProduct);
// router.delete('/:id', protect, adminOnly, c.deleteProduct);

// module.exports = router;