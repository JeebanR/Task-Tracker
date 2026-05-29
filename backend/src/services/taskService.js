const prisma = require('../config/database');
const { AppError } = require('../middleware/errorHandler');
const { getRedisClient, CACHE_TTL, cacheKeys } = require('../config/redis');

// Valid status transitions
const STATUS_TRANSITIONS = {
  TODO: ['IN_PROGRESS', 'BLOCKED'],
  IN_PROGRESS: ['IN_REVIEW', 'BLOCKED'],
  IN_REVIEW: ['DONE', 'IN_PROGRESS', 'BLOCKED'],
  DONE: [],
  BLOCKED: ['TODO', 'IN_PROGRESS'],
};

const invalidateTaskCache = async (assigneeId) => {
  try {
    const redis = getRedisClient();
    const pattern = `tasks:assignee:${assigneeId}:*`;
    const keys = await redis.keys(pattern);
    if (keys.length > 0) {
      await redis.del(...keys);
    }
    // Also invalidate "all tasks" cache
    const allKeys = await redis.keys('tasks:assignee:all:*');
    if (allKeys.length > 0) await redis.del(...allKeys);
  } catch (err) {
    console.error('Cache invalidation error:', err.message);
  }
};

const listTasks = async (user, query) => {
  const { page = 1, limit = 20, status, priority, assigneeId, projectId } = query;

  // Determine which assigneeId to use for cache key
  const cacheAssigneeKey = assigneeId || (user.role === 'MEMBER' ? user.id : 'all');
  const cacheKey = cacheKeys.tasksByAssignee(cacheAssigneeKey, query);

  // Try cache
  try {
    const redis = getRedisClient();
    const cached = await redis.get(cacheKey);
    if (cached) return JSON.parse(cached);
  } catch (err) {
    console.error('Redis get error:', err.message);
  }

  // Build where clause
  const where = {
    creator: { organizationId: user.organizationId },
  };

  // MEMBER can only see their own tasks
  if (user.role === 'MEMBER') {
    where.assigneeId = user.id;
  } else if (assigneeId) {
    where.assigneeId = assigneeId;
  }

  if (status) where.status = status;
  if (priority) where.priority = priority;
  if (projectId) where.projectId = projectId;

  const skip = (page - 1) * limit;

  const [tasks, total] = await Promise.all([
    prisma.task.findMany({
      where,
      skip,
      take: limit,
      orderBy: [{ dueDate: 'asc' }, { createdAt: 'desc' }],
      include: {
        assignee: { select: { id: true, name: true, email: true } },
        creator: { select: { id: true, name: true } },
        project: { select: { id: true, name: true } },
      },
    }),
    prisma.task.count({ where }),
  ]);

  const result = {
    tasks,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    },
  };

  // Store in cache
  try {
    const redis = getRedisClient();
    await redis.setex(cacheKey, CACHE_TTL.TASK_LIST, JSON.stringify(result));
  } catch (err) {
    console.error('Redis set error:', err.message);
  }

  return result;
};

const getTask = async (user, taskId) => {
  const task = await prisma.task.findUnique({
    where: { id: taskId },
    include: {
      assignee: { select: { id: true, name: true, email: true } },
      creator: { select: { id: true, name: true } },
      project: { select: { id: true, name: true } },
    },
  });

  if (!task) throw new AppError('Task not found', 404, 'NOT_FOUND');

  // Verify task belongs to user's org
  const creator = await prisma.user.findUnique({ where: { id: task.creatorId } });
  if (creator.organizationId !== user.organizationId) {
    throw new AppError('Task not found', 404, 'NOT_FOUND');
  }

  // MEMBER can only see their own tasks
  if (user.role === 'MEMBER' && task.assigneeId !== user.id) {
    throw new AppError('Access denied', 403, 'FORBIDDEN');
  }

  return task;
};

const createTask = async (user, data) => {
  if (user.role === 'MEMBER') {
    throw new AppError('Members cannot create tasks', 403, 'FORBIDDEN');
  }

  // Verify assignee is in org if provided
  if (data.assigneeId) {
    const assignee = await prisma.user.findFirst({
      where: { id: data.assigneeId, organizationId: user.organizationId },
    });
    if (!assignee) throw new AppError('Assignee not found in organization', 400, 'VALIDATION_ERROR');
  }

  const task = await prisma.task.create({
    data: { ...data, creatorId: user.id },
    include: {
      assignee: { select: { id: true, name: true, email: true } },
      creator: { select: { id: true, name: true } },
      project: { select: { id: true, name: true } },
    },
  });

  // Invalidate relevant caches
  if (task.assigneeId) await invalidateTaskCache(task.assigneeId);
  await invalidateTaskCache('all');

  return task;
};

const updateTask = async (user, taskId, data) => {
  const task = await prisma.task.findUnique({ where: { id: taskId } });
  if (!task) throw new AppError('Task not found', 404, 'NOT_FOUND');

  const creator = await prisma.user.findUnique({ where: { id: task.creatorId } });
  if (creator.organizationId !== user.organizationId) {
    throw new AppError('Task not found', 404, 'NOT_FOUND');
  }

  // MEMBER cannot update task metadata
  if (user.role === 'MEMBER') {
    throw new AppError('Members cannot update task details', 403, 'FORBIDDEN');
  }

  if (data.assigneeId) {
    const assignee = await prisma.user.findFirst({
      where: { id: data.assigneeId, organizationId: user.organizationId },
    });
    if (!assignee) throw new AppError('Assignee not found in organization', 400, 'VALIDATION_ERROR');
  }

  const updated = await prisma.task.update({
    where: { id: taskId },
    data,
    include: {
      assignee: { select: { id: true, name: true, email: true } },
      creator: { select: { id: true, name: true } },
      project: { select: { id: true, name: true } },
    },
  });

  // Invalidate old and new assignee caches
  if (task.assigneeId) await invalidateTaskCache(task.assigneeId);
  if (updated.assigneeId && updated.assigneeId !== task.assigneeId) {
    await invalidateTaskCache(updated.assigneeId);
  }
  await invalidateTaskCache('all');

  return updated;
};

const updateTaskStatus = async (user, taskId, newStatus) => {
  const task = await prisma.task.findUnique({ where: { id: taskId } });
  if (!task) throw new AppError('Task not found', 404, 'NOT_FOUND');

  const creator = await prisma.user.findUnique({ where: { id: task.creatorId } });
  if (creator.organizationId !== user.organizationId) {
    throw new AppError('Task not found', 404, 'NOT_FOUND');
  }

  // Only assignee or MANAGER/ADMIN can change status
  if (user.role === 'MEMBER' && task.assigneeId !== user.id) {
    throw new AppError('Only the assignee can update this task status', 403, 'FORBIDDEN');
  }

  // Validate transition
  const allowed = STATUS_TRANSITIONS[task.status];
  if (!allowed.includes(newStatus)) {
    throw new AppError(
      `Invalid status transition from ${task.status} to ${newStatus}. Allowed: ${allowed.join(', ') || 'none'}`,
      400,
      'INVALID_TRANSITION'
    );
  }

  const updateData = { status: newStatus };
  if (newStatus === 'DONE') updateData.completedAt = new Date();

  const updated = await prisma.task.update({
    where: { id: taskId },
    data: updateData,
    include: {
      assignee: { select: { id: true, name: true, email: true } },
      creator: { select: { id: true, name: true } },
      project: { select: { id: true, name: true } },
    },
  });

  if (task.assigneeId) await invalidateTaskCache(task.assigneeId);
  await invalidateTaskCache('all');

  return updated;
};

const deleteTask = async (user, taskId) => {
  const task = await prisma.task.findUnique({ where: { id: taskId } });
  if (!task) throw new AppError('Task not found', 404, 'NOT_FOUND');

  const creator = await prisma.user.findUnique({ where: { id: task.creatorId } });
  if (creator.organizationId !== user.organizationId) {
    throw new AppError('Task not found', 404, 'NOT_FOUND');
  }

  if (user.role === 'MEMBER') {
    throw new AppError('Members cannot delete tasks', 403, 'FORBIDDEN');
  }

  await prisma.task.delete({ where: { id: taskId } });

  if (task.assigneeId) await invalidateTaskCache(task.assigneeId);
  await invalidateTaskCache('all');
};

module.exports = { listTasks, getTask, createTask, updateTask, updateTaskStatus, deleteTask };
