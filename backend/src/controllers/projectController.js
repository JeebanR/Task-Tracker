const { asyncHandler, AppError } = require('../middleware/errorHandler');
const prisma = require('../config/database');

const listProjects = asyncHandler(async (req, res) => {
  const projects = await prisma.project.findMany({
    where: { organizationId: req.user.organizationId },
    include: { _count: { select: { tasks: true } } },
    orderBy: { createdAt: 'desc' },
  });
  res.json({ status: 200, data: { projects } });
});

const getProject = asyncHandler(async (req, res) => {
  const project = await prisma.project.findFirst({
    where: { id: req.params.id, organizationId: req.user.organizationId },
    include: { _count: { select: { tasks: true } } },
  });
  if (!project) throw new AppError('Project not found', 404, 'NOT_FOUND');
  res.json({ status: 200, data: { project } });
});

const createProject = asyncHandler(async (req, res) => {
  const project = await prisma.project.create({
    data: { ...req.body, organizationId: req.user.organizationId },
  });
  res.status(201).json({ status: 201, data: { project } });
});

const updateProject = asyncHandler(async (req, res) => {
  const existing = await prisma.project.findFirst({
    where: { id: req.params.id, organizationId: req.user.organizationId },
  });
  if (!existing) throw new AppError('Project not found', 404, 'NOT_FOUND');

  const project = await prisma.project.update({
    where: { id: req.params.id },
    data: req.body,
  });
  res.json({ status: 200, data: { project } });
});

const deleteProject = asyncHandler(async (req, res) => {
  const existing = await prisma.project.findFirst({
    where: { id: req.params.id, organizationId: req.user.organizationId },
  });
  if (!existing) throw new AppError('Project not found', 404, 'NOT_FOUND');

  await prisma.project.delete({ where: { id: req.params.id } });
  res.json({ status: 200, message: 'Project deleted successfully' });
});

module.exports = { listProjects, getProject, createProject, updateProject, deleteProject };
