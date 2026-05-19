import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  const adminPassword = await bcrypt.hash('admin123456', 12);
  const userPassword = await bcrypt.hash('user123456', 12);

  const admin = await prisma.user.upsert({
    where: { email: 'admin@elearn.com' },
    update: {},
    create: {
      email: 'admin@elearn.com',
      passwordHash: adminPassword,
      firstName: 'Admin',
      lastName: 'User',
      role: 'SUPER_ADMIN',
      emailVerified: true,
      subscription: {
        create: {
          plan: 'ENTERPRISE',
          status: 'ACTIVE',
          tokenLimit: 1000000,
          projectLimit: 500,
        },
      },
    },
  });

  const user = await prisma.user.upsert({
    where: { email: 'user@elearn.com' },
    update: {},
    create: {
      email: 'user@elearn.com',
      passwordHash: userPassword,
      firstName: 'Demo',
      lastName: 'User',
      role: 'USER',
      emailVerified: true,
      subscription: {
        create: {
          plan: 'FREE',
          status: 'ACTIVE',
          tokenLimit: 10000,
          projectLimit: 3,
        },
      },
    },
  });

  await prisma.project.upsert({
    where: { id: 'seed-project-1' },
    update: {},
    create: {
      id: 'seed-project-1',
      name: 'My First Website',
      slug: 'my-first-website',
      description: 'A demo website created during seed',
      userId: user.id,
      pages: {
        create: {
          title: 'Home',
          slug: 'index',
          isHomePage: true,
          content: {
            sections: [
              {
                id: 'hero-1',
                type: 'hero',
                content: {
                  heading: 'Welcome to My Website',
                  text: 'Built with E-Learn AI Website Builder',
                },
                styles: {},
              },
            ],
          },
        },
      },
    },
  });

  await prisma.featureFlag.upsert({
    where: { key: 'ai_generation' },
    update: {},
    create: { key: 'ai_generation', name: 'AI Generation', description: 'Enable AI website generation', enabled: true },
  });

  await prisma.featureFlag.upsert({
    where: { key: 'team_collaboration' },
    update: {},
    create: { key: 'team_collaboration', name: 'Team Collaboration', description: 'Enable team features', enabled: true },
  });

  await prisma.prompt.upsert({
    where: { name: 'website_generation' },
    update: {},
    create: {
      name: 'website_generation',
      version: '1.0',
      template: 'Generate a modern website with the following requirements: {{prompt}}',
      description: 'Main website generation prompt',
    },
  });

  console.log('Seed completed:', { admin: admin.email, user: user.email });
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
