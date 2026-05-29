const router = require('express').Router();
const { authenticate, authorize } = require('../middleware/auth');
const { getAnalytics } = require('../controllers/analyticsController');

router.use(authenticate);
router.get('/', authorize('ADMIN', 'MANAGER'), getAnalytics);

module.exports = router;
