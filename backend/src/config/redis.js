const Redis = require('ioredis');

let redis;

const getRedisClient = () => {
  if (!redis) {
    redis = new Redis(process.env.REDIS_URL || 'redis://localhost:6379', {
      retryStrategy: (times) => {
        const delay = Math.min(times * 50, 2000);
        return delay;
      },
      maxRetriesPerRequest: 3,
    });

    redis.on('connect', () => console.log('✅ Redis connected'));
    redis.on('error', (err) => console.error('❌ Redis error:', err.message));
  }
  return redis;
};

const CACHE_TTL = {
  TASK_LIST: 300,       // 5 minutes
  TASK_DETAIL: 60,      // 1 minute
  USER_PROFILE: 600,    // 10 minutes
};

const cacheKeys = {
  tasksByAssignee: (assigneeId, query) =>
    `tasks:assignee:${assigneeId}:${JSON.stringify(query)}`,
  taskDetail: (taskId) => `task:${taskId}`,
  userTasks: (userId) => `tasks:user:${userId}:*`,
};

module.exports = { getRedisClient, CACHE_TTL, cacheKeys };
