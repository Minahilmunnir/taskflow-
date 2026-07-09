import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database...');

  // ─── Users ───────────────────────────────────────────────────────────────────
  const passwordHash = await bcrypt.hash('Password1', 12);

  const alice = await prisma.user.upsert({
    where: { email: 'alice@taskflow.dev' },
    update: {},
    create: {
      email: 'alice@taskflow.dev',
      username: 'alice',
      displayName: 'Alice Johnson',
      passwordHash,
      isEmailVerified: true,
      bio: 'Product Manager at TaskFlow. Loves building great products.',
    },
  });

  const bob = await prisma.user.upsert({
    where: { email: 'bob@taskflow.dev' },
    update: {},
    create: {
      email: 'bob@taskflow.dev',
      username: 'bob',
      displayName: 'Bob Smith',
      passwordHash,
      isEmailVerified: true,
      bio: 'Full-stack developer. TypeScript enthusiast.',
    },
  });

  const carol = await prisma.user.upsert({
    where: { email: 'carol@taskflow.dev' },
    update: {},
    create: {
      email: 'carol@taskflow.dev',
      username: 'carol',
      displayName: 'Carol Williams',
      passwordHash,
      isEmailVerified: true,
      bio: 'UX Designer. Makes things beautiful and usable.',
    },
  });

  console.log('✅ Users created');

  // ─── Workspace ───────────────────────────────────────────────────────────────
  const workspace = await prisma.workspace.upsert({
    where: { slug: 'acme-corp' },
    update: {},
    create: {
      name: 'Acme Corp',
      slug: 'acme-corp',
      description: 'Main workspace for Acme Corporation projects',
      ownerId: alice.id,
      members: {
        createMany: {
          data: [
            { userId: alice.id, role: 'OWNER' },
            { userId: bob.id, role: 'ADMIN' },
            { userId: carol.id, role: 'MEMBER' },
          ],
          skipDuplicates: true,
        },
      },
    },
  });

  console.log('✅ Workspace created');

  // ─── Projects ────────────────────────────────────────────────────────────────
  const webProject = await prisma.project.create({
    data: {
      name: 'Website Redesign',
      description: 'Complete overhaul of the company website with modern design and improved UX.',
      color: '#6366f1',
      icon: 'globe',
      workspaceId: workspace.id,
      members: {
        createMany: {
          data: [
            { userId: alice.id, role: 'OWNER' },
            { userId: bob.id, role: 'MEMBER' },
            { userId: carol.id, role: 'MEMBER' },
          ],
        },
      },
      labels: {
        createMany: {
          data: [
            { name: 'Bug', color: '#ef4444' },
            { name: 'Feature', color: '#22c55e' },
            { name: 'Design', color: '#a855f7' },
            { name: 'Backend', color: '#3b82f6' },
            { name: 'Frontend', color: '#f59e0b' },
          ],
        },
      },
    },
    include: { labels: true },
  });

  const apiProject = await prisma.project.create({
    data: {
      name: 'API v2.0',
      description: 'Next generation REST API with improved performance and new endpoints.',
      color: '#22c55e',
      icon: 'code',
      workspaceId: workspace.id,
      members: {
        createMany: {
          data: [
            { userId: alice.id, role: 'ADMIN' },
            { userId: bob.id, role: 'OWNER' },
          ],
        },
      },
      labels: {
        createMany: {
          data: [
            { name: 'Bug', color: '#ef4444' },
            { name: 'Enhancement', color: '#3b82f6' },
            { name: 'Breaking Change', color: '#f97316' },
          ],
        },
      },
    },
    include: { labels: true },
  });

  console.log('✅ Projects created');

  // ─── Tasks for Website Redesign ──────────────────────────────────────────────
  const featureLabel = webProject.labels.find((l) => l.name === 'Feature');
  const designLabel = webProject.labels.find((l) => l.name === 'Design');
  const frontendLabel = webProject.labels.find((l) => l.name === 'Frontend');

  const task1 = await prisma.task.create({
    data: {
      title: 'Design new homepage hero section',
      description: 'Create a modern, visually striking hero section that clearly communicates our value proposition. Include animations and mobile-responsive design.',
      status: 'IN_PROGRESS',
      priority: 'HIGH',
      position: 1000,
      projectId: webProject.id,
      creatorId: alice.id,
      assigneeId: carol.id,
      dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      estimatedHours: 8,
      labels: { connect: [{ id: designLabel!.id }] },
    },
  });

  await prisma.task.create({
    data: {
      title: 'Implement dark mode toggle',
      description: 'Add a theme toggle that persists user preference using localStorage.',
      status: 'TODO',
      priority: 'MEDIUM',
      position: 1000,
      projectId: webProject.id,
      creatorId: alice.id,
      assigneeId: bob.id,
      dueDate: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
      labels: { connect: [{ id: frontendLabel!.id }, { id: featureLabel!.id }] },
    },
  });

  await prisma.task.create({
    data: {
      title: 'Optimize page load performance',
      description: 'Target 95+ Lighthouse score. Implement lazy loading, image optimization, and code splitting.',
      status: 'BACKLOG',
      priority: 'HIGH',
      position: 1000,
      projectId: webProject.id,
      creatorId: bob.id,
      assigneeId: bob.id,
    },
  });

  await prisma.task.create({
    data: {
      title: 'Write accessibility audit report',
      description: 'Conduct WCAG 2.1 AA compliance audit and document all issues found.',
      status: 'DONE',
      priority: 'MEDIUM',
      position: 1000,
      projectId: webProject.id,
      creatorId: carol.id,
      assigneeId: carol.id,
      completedAt: new Date(),
    },
  });

  await prisma.task.create({
    data: {
      title: 'Set up CI/CD pipeline',
      description: 'Configure GitHub Actions for automated testing, linting, and deployment to staging.',
      status: 'IN_REVIEW',
      priority: 'HIGH',
      position: 1000,
      projectId: webProject.id,
      creatorId: alice.id,
      assigneeId: bob.id,
    },
  });

  // ─── Tasks for API v2.0 ──────────────────────────────────────────────────────
  await prisma.task.createMany({
    data: [
      {
        title: 'Design OpenAPI 3.0 specification',
        description: 'Document all v2 endpoints with request/response schemas, auth flows, and examples.',
        status: 'DONE',
        priority: 'URGENT',
        position: 1000,
        projectId: apiProject.id,
        creatorId: bob.id,
        assigneeId: bob.id,
        completedAt: new Date(),
      },
      {
        title: 'Implement JWT refresh token rotation',
        status: 'IN_PROGRESS',
        priority: 'HIGH',
        position: 1000,
        projectId: apiProject.id,
        creatorId: bob.id,
        assigneeId: bob.id,
        dueDate: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000),
      },
      {
        title: 'Add rate limiting middleware',
        status: 'TODO',
        priority: 'MEDIUM',
        position: 2000,
        projectId: apiProject.id,
        creatorId: alice.id,
        assigneeId: bob.id,
      },
      {
        title: 'Write integration tests for auth endpoints',
        status: 'BACKLOG',
        priority: 'MEDIUM',
        position: 1000,
        projectId: apiProject.id,
        creatorId: bob.id,
      },
    ],
  });

  // ─── Comments ────────────────────────────────────────────────────────────────
  await prisma.comment.createMany({
    data: [
      {
        content: "I've started on the wireframes. Will have initial concepts by EOD.",
        taskId: task1.id,
        authorId: carol.id,
      },
      {
        content: 'Great! Looking forward to seeing the designs. Make sure to check the brand guidelines doc.',
        taskId: task1.id,
        authorId: alice.id,
      },
      {
        content: 'Should we also consider adding a video background option for the hero?',
        taskId: task1.id,
        authorId: bob.id,
      },
    ],
  });

  // ─── Activity logs ────────────────────────────────────────────────────────────
  await prisma.activityLog.create({
    data: {
      taskId: task1.id,
      userId: alice.id,
      action: 'status_changed',
      oldValue: 'TODO',
      newValue: 'IN_PROGRESS',
    },
  });

  console.log('✅ Tasks, comments, and activity logs created');
  console.log('\n🎉 Seed complete!');
  console.log('\n📋 Demo credentials:');
  console.log('   alice@taskflow.dev / Password1  (Owner)');
  console.log('   bob@taskflow.dev   / Password1  (Admin)');
  console.log('   carol@taskflow.dev / Password1  (Member)');
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
