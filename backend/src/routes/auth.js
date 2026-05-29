const router = require('express').Router();
const { authenticate } = require('../middleware/auth');
const { validate, registerSchema, loginSchema, refreshSchema } = require('../middleware/validate');
const ctrl = require('../controllers/authController');

router.post('/register', validate(registerSchema), ctrl.register);
router.post('/login', validate(loginSchema), ctrl.login);
router.post('/refresh', validate(refreshSchema), ctrl.refresh);
router.post('/logout', ctrl.logout);
router.get('/me', authenticate, ctrl.me);

module.exports = router;
