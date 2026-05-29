const router = require('express').Router();
const { authenticate, authorize } = require('../middleware/auth');
const {
  validate, createTaskSchema, updateTaskSchema, taskStatusSchema, taskQuerySchema,
} = require('../middleware/validate');
const ctrl = require('../controllers/taskController');

router.use(authenticate);

router.get('/', validate(taskQuerySchema, 'query'), ctrl.listTasks);
router.get('/:id', ctrl.getTask);
router.post('/', authorize('ADMIN', 'MANAGER'), validate(createTaskSchema), ctrl.createTask);
router.put('/:id', authorize('ADMIN', 'MANAGER'), validate(updateTaskSchema), ctrl.updateTask);
router.patch('/:id/status', validate(taskStatusSchema), ctrl.updateTaskStatus);
router.delete('/:id', authorize('ADMIN', 'MANAGER'), ctrl.deleteTask);

module.exports = router;
