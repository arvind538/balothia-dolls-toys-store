const router = require('express').Router();
const { protect } = require('../middleware/auth');
const { getRoute } = require('../controllers/routeController');

router.get('/', protect, getRoute);

module.exports = router;