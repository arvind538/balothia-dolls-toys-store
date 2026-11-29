const router = require('express').Router();
const c = require('../controllers/homeController');

// The home page sections are open to everyone.
router.get('/sections', c.publicSections);

module.exports = router;










// const router = require('express').Router();
// const c = require('../controllers/homeController');

// router.get('/sections', c.publicSections);

// module.exports = router;