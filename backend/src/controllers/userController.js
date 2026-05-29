const { asyncHandler, AppError } = require('../middleware/errorHandler');
const prisma = require('../config/database');

const listUsers = asyncHandler(async (req, res) => {
  const users = await prisma.user.findMany({
    where: { organizationId: req.user.organizationId },
    select: { id: true, name: true, email: true, role: true, createdAt: true },
    orderBy: { name: 'asc' },
  });
  res.json({ status: 200, data: { users } });
});

const getUser = asyncHandler(async (req, res) => {
  const user = await prisma.user.findFirst({
    where: { id: req.params.id, organizationId: req.user.organizationId },
    select: { id: true, name: true, email: true, role: true, createdAt: true },
  });
  if (!user) throw new AppError('User not found', 404, 'NOT_FOUND');
  res.json({ status: 200, data: { user } });
});

const updateUserRole = asyncHandler(async (req, res) => {
  const { role } = req.body;
  if (!['ADMIN', 'MANAGER', 'MEMBER'].includes(role)) {
    throw new AppError('Invalid role', 400, 'VALIDATION_ERROR');
  }

  // Cannot demote self
  if (req.params.id === req.user.id) {
    throw new AppError('Cannot change your own role', 400, 'VALIDATION_ERROR');
  }

  const target = await prisma.user.findFirst({
    where: { id: req.params.id, organizationId: req.user.organizationId },
  });
  if (!target) throw new AppError('User not found', 404, 'NOT_FOUND');

  const updated = await prisma.user.update({
    where: { id: req.params.id },
    data: { role },
    select: { id: true, name: true, email: true, role: true },
  });

  res.json({ status: 200, data: { user: updated } });
});

const deleteUser = asyncHandler(async (req, res) => {
  if (req.params.id === req.user.id) {
    throw new AppError('Cannot delete yourself', 400, 'VALIDATION_ERROR');
  }

  const target = await prisma.user.findFirst({
    where: { id: req.params.id, organizationId: req.user.organizationId },
  });
  if (!target) throw new AppError('User not found', 404, 'NOT_FOUND');

  await prisma.user.delete({ where: { id: req.params.id } });
  res.json({ status: 200, message: 'User deleted successfully' });
});

module.exports = { listUsers, getUser, updateUserRole, deleteUser };
