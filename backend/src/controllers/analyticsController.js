const { asyncHandler } = require('../middleware/errorHandler');
const prisma = require('../config/database');

const getAnalytics = asyncHandler(async (req, res) => {
  const orgId = req.user.organizationId;
  const now = new Date();

  // Overdue tasks per user
  const overdueByUser = await prisma.task.groupBy({
    by: ['assigneeId'],
    where: {
      creator: { organizationId: orgId },
      dueDate: { lt: now },
      status: { notIn: ['DONE', 'BLOCKED'] },
      assigneeId: { not: null },
    },
    _count: { id: true },
  });

  // Enrich with user names
  const userIds = overdueByUser.map((r) => r.assigneeId).filter(Boolean);
  const users = await prisma.user.findMany({
    where: { id: { in: userIds } },
    select: { id: true, name: true, email: true },
  });
  const userMap = Object.fromEntries(users.map((u) => [u.id, u]));

  const overdueStats = overdueByUser.map((r) => ({
    user: userMap[r.assigneeId] || { id: r.assigneeId },
    overdueCount: r._count.id,
  }));

  // Avg completion time (from createdAt to completedAt) for DONE tasks
  const doneTasks = await prisma.task.findMany({
    where: {
      creator: { organizationId: orgId },
      status: 'DONE',
      completedAt: { not: null },
    },
    select: { createdAt: true, completedAt: true, assigneeId: true },
  });

  // Group completion times by assignee
  const completionByUser = {};
  for (const t of doneTasks) {
    const hours = (t.completedAt - t.createdAt) / (1000 * 60 * 60);
    if (!completionByUser[t.assigneeId]) completionByUser[t.assigneeId] = [];
    completionByUser[t.assigneeId].push(hours);
  }

  const avgCompletionStats = Object.entries(completionByUser).map(([userId, times]) => ({
    user: userMap[userId] || { id: userId },
    avgCompletionHours: Math.round((times.reduce((a, b) => a + b, 0) / times.length) * 10) / 10,
    completedCount: times.length,
  }));

  // Summary stats
  const [total, byStatus, byPriority] = await Promise.all([
    prisma.task.count({ where: { creator: { organizationId: orgId } } }),
    prisma.task.groupBy({
      by: ['status'],
      where: { creator: { organizationId: orgId } },
      _count: { id: true },
    }),
    prisma.task.groupBy({
      by: ['priority'],
      where: { creator: { organizationId: orgId } },
      _count: { id: true },
    }),
  ]);

  res.json({
    status: 200,
    data: {
      summary: {
        totalTasks: total,
        byStatus: Object.fromEntries(byStatus.map((r) => [r.status, r._count.id])),
        byPriority: Object.fromEntries(byPriority.map((r) => [r.priority, r._count.id])),
      },
      overdueByUser: overdueStats,
      avgCompletionByUser: avgCompletionStats,
    },
  });
});

module.exports = { getAnalytics };
