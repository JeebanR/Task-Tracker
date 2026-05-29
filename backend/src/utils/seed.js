require('dotenv').config();
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database...');

  // Create org
  const org = await prisma.organization.upsert({
    where: { id: 'seed-org-id' },
    update: {},
    create: { id: 'seed-org-id', name: 'Acme Corp' },
  });

  // Create users
  const password = await bcrypt.hash('password123', 12);

  const admin = await prisma.user.upsert({
    where: { email: 'admin@acme.com' },
    update: {},
    create: { name: 'Alice Admin', email: 'admin@acme.com', password, role: 'ADMIN', organizationId: org.id },
  });

  const manager = await prisma.user.upsert({
    where: { email: 'manager@acme.com' },
    update: {},
    create: { name: 'Bob Manager', email: 'manager@acme.com', password, role: 'MANAGER', organizationId: org.id },
  });

  const member = await prisma.user.upsert({
    where: { email: 'member@acme.com' },
    update: {},
    create: { name: 'Carol Member', email: 'member@acme.com', password, role: 'MEMBER', organizationId: org.id },
  });

  // Create project
  const project = await prisma.project.create({
    data: { name: 'Website Redesign', description: 'Revamp the company website', organizationId: org.id },
  });

  // Create sample tasks
  await prisma.task.createMany({
    data: [
      { title: 'Design homepage mockup', priority: 'HIGH', status: 'IN_PROGRESS', assigneeId: member.id, creatorId: manager.id, projectId: project.id, dueDate: new Date(Date.now() + 3 * 86400000) },
      { title: 'Set up CI/CD pipeline', priority: 'MEDIUM', status: 'TODO', assigneeId: member.id, creatorId: admin.id, projectId: project.id, dueDate: new Date(Date.now() + 7 * 86400000) },
      { title: 'Write API documentation', priority: 'LOW', status: 'TODO', assigneeId: manager.id, creatorId: admin.id, projectId: project.id },
      { title: 'Security audit', priority: 'HIGH', status: 'TODO', creatorId: admin.id, projectId: project.id, dueDate: new Date(Date.now() + 14 * 86400000) },
    ],
  });

  console.log('✅ Seed complete');
  console.log('\n🔑 Demo credentials:');
  console.log('  ADMIN:   admin@acme.com   / password123');
  console.log('  MANAGER: manager@acme.com / password123');
  console.log('  MEMBER:  member@acme.com  / password123');
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
