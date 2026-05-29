const router = require('express').Router();
const { authenticate, authorize } = require('../middleware/auth');
const { validate, createProjectSchema, updateProjectSchema } = require('../middleware/validate');
const ctrl = require('../controllers/projectController');

router.use(authenticate);

router.get('/', ctrl.listProjects);
router.get('/:id', ctrl.getProject);
router.post('/', authorize('ADMIN', 'MANAGER'), validate(createProjectSchema), ctrl.createProject);
router.put('/:id', authorize('ADMIN', 'MANAGER'), validate(updateProjectSchema), ctrl.updateProject);
router.delete('/:id', authorize('ADMIN'), ctrl.deleteProject);

module.exports = router;
