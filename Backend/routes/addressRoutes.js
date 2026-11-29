const router = require('express').Router();
const { protect } = require('../middleware/auth');
const c = require('../controllers/addressController');

router.use(protect);
router.get('/', c.list);
router.post('/', c.create);
router.put('/:id', c.update);
router.patch('/:id/default', c.setDefault);
router.delete('/:id', c.remove);

module.exports = router;