const { asyncHandler } = require('../middleware/errorHandler');
const taskService = require('../services/taskService');

const listTasks = asyncHandler(async (req, res) => {
  const result = await taskService.listTasks(req.user, req.query);
  res.json({ status: 200, data: result });
});

const getTask = asyncHandler(async (req, res) => {
  const task = await taskService.getTask(req.user, req.params.id);
  res.json({ status: 200, data: { task } });
});

const createTask = asyncHandler(async (req, res) => {
  const task = await taskService.createTask(req.user, req.body);
  res.status(201).json({ status: 201, data: { task } });
});

const updateTask = asyncHandler(async (req, res) => {
  const task = await taskService.updateTask(req.user, req.params.id, req.body);
  res.json({ status: 200, data: { task } });
});

const updateTaskStatus = asyncHandler(async (req, res) => {
  const task = await taskService.updateTaskStatus(req.user, req.params.id, req.body.status);
  res.json({ status: 200, data: { task } });
});

const deleteTask = asyncHandler(async (req, res) => {
  await taskService.deleteTask(req.user, req.params.id);
  res.json({ status: 200, message: 'Task deleted successfully' });
});

module.exports = { listTasks, getTask, createTask, updateTask, updateTaskStatus, deleteTask };
