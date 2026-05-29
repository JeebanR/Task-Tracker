const Joi = require('joi');
const { AppError } = require('./errorHandler');

const validate = (schema, property = 'body') => (req, res, next) => {
  const { error, value } = schema.validate(req[property], {
    abortEarly: false,
    stripUnknown: true,
  });

  if (error) {
    const message = error.details.map((d) => d.message).join('; ');
    return next(new AppError(message, 400, 'VALIDATION_ERROR'));
  }

  req[property] = value;
  next();
};

// Auth schemas
const registerSchema = Joi.object({
  name: Joi.string().min(2).max(100).required(),
  email: Joi.string().email().required(),
  password: Joi.string().min(8).required(),
  organizationName: Joi.string().min(2).max(100),
  organizationId: Joi.string().uuid(),
}).xor('organizationName', 'organizationId');

const loginSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().required(),
});

const refreshSchema = Joi.object({
  refreshToken: Joi.string().required(),
});

// Task schemas
const createTaskSchema = Joi.object({
  title: Joi.string().min(1).max(255).required(),
  description: Joi.string().max(2000).allow('', null),
  priority: Joi.string().valid('LOW', 'MEDIUM', 'HIGH').default('MEDIUM'),
  assigneeId: Joi.string().uuid().allow(null),
  projectId: Joi.string().uuid().allow(null),
  dueDate: Joi.date().iso().greater('now').allow(null)
    .messages({ 'date.greater': 'due_date must be a future date' }),
});

const updateTaskSchema = Joi.object({
  title: Joi.string().min(1).max(255),
  description: Joi.string().max(2000).allow('', null),
  priority: Joi.string().valid('LOW', 'MEDIUM', 'HIGH'),
  assigneeId: Joi.string().uuid().allow(null),
  projectId: Joi.string().uuid().allow(null),
  dueDate: Joi.date().iso().allow(null),
}).min(1);

const taskStatusSchema = Joi.object({
  status: Joi.string().valid('TODO', 'IN_PROGRESS', 'IN_REVIEW', 'DONE', 'BLOCKED').required(),
});

const taskQuerySchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(20),
  status: Joi.string().valid('TODO', 'IN_PROGRESS', 'IN_REVIEW', 'DONE', 'BLOCKED'),
  priority: Joi.string().valid('LOW', 'MEDIUM', 'HIGH'),
  assigneeId: Joi.string().uuid(),
  projectId: Joi.string().uuid(),
});

// Project schemas
const createProjectSchema = Joi.object({
  name: Joi.string().min(1).max(255).required(),
  description: Joi.string().max(2000).allow('', null),
});

const updateProjectSchema = Joi.object({
  name: Joi.string().min(1).max(255),
  description: Joi.string().max(2000).allow('', null),
}).min(1);

module.exports = {
  validate,
  registerSchema,
  loginSchema,
  refreshSchema,
  createTaskSchema,
  updateTaskSchema,
  taskStatusSchema,
  taskQuerySchema,
  createProjectSchema,
  updateProjectSchema,
};
