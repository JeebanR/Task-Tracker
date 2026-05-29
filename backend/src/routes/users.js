const router = require('express').Router();
const { authenticate, authorize } = require('../middleware/auth');
const ctrl = require('../controllers/userController');

router.use(authenticate);

router.get('/', ctrl.listUsers);
router.get('/:id', ctrl.getUser);
router.patch('/:id/role', authorize('ADMIN'), ctrl.updateUserRole);
router.delete('/:id', authorize('ADMIN'), ctrl.deleteUser);

module.exports = router;
