import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../common/prisma/prisma.service';

@Injectable()
export class DeploymentsService {
  constructor(private prisma: PrismaService) {}

  async deploy(userId: string, projectId: string) {
    const project = await this.prisma.project.findFirst({
      where: { id: projectId, userId, deletedAt: null },
      include: { pages: { where: { deletedAt: null } } },
    });

    if (!project) throw new NotFoundException('Project not found');
    if (project.pages.length === 0) {
      throw new BadRequestException('Project has no pages to deploy');
    }

    const deployment = await this.prisma.deployment.create({
      data: {
        projectId,
        version: project.currentVersion,
        status: 'BUILDING',
      },
    });

    // Simulate async build process
    setTimeout(async () => {
      try {
        const subdomain = project.subdomain || project.slug;
        await this.prisma.deployment.update({
          where: { id: deployment.id },
          data: {
            status: 'DEPLOYED',
            url: `https://${subdomain}.elearn.app`,
            deployedAt: new Date(),
            duration: Math.floor(Math.random() * 30000) + 5000,
          },
        });

        await this.prisma.project.update({
          where: { id: projectId },
          data: { status: 'PUBLISHED', subdomain },
        });

        await this.prisma.activity.create({
          data: {
            type: 'deployment_success',
            description: `Deployed v${project.currentVersion}`,
            userId,
            projectId,
          },
        });
      } catch {
        await this.prisma.deployment.update({
          where: { id: deployment.id },
          data: { status: 'FAILED', error: 'Build failed' },
        });
      }
    }, 3000);

    return deployment;
  }

  async getDeployments(userId: string, projectId: string, page = 1, limit = 20) {
    const project = await this.prisma.project.findFirst({
      where: { id: projectId, userId, deletedAt: null },
    });
    if (!project) throw new NotFoundException('Project not found');

    const skip = (page - 1) * limit;
    const [deployments, total] = await Promise.all([
      this.prisma.deployment.findMany({
        where: { projectId },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.deployment.count({ where: { projectId } }),
    ]);

    return {
      data: deployments,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  async getDeployment(userId: string, deploymentId: string) {
    const deployment = await this.prisma.deployment.findUnique({
      where: { id: deploymentId },
      include: {
        project: { select: { id: true, name: true, userId: true } },
      },
    });

    if (!deployment) throw new NotFoundException('Deployment not found');
    if (deployment.project.userId !== userId) {
      throw new NotFoundException('Deployment not found');
    }

    return deployment;
  }

  async rollback(userId: string, deploymentId: string) {
    const deployment = await this.getDeployment(userId, deploymentId);

    if (deployment.status !== 'DEPLOYED') {
      throw new BadRequestException('Can only rollback deployed versions');
    }

    await this.prisma.deployment.update({
      where: { id: deploymentId },
      data: { status: 'ROLLED_BACK' },
    });

    return { message: 'Deployment rolled back' };
  }

  async getEnvVars(userId: string, projectId: string) {
    const project = await this.prisma.project.findFirst({
      where: { id: projectId, userId, deletedAt: null },
    });
    if (!project) throw new NotFoundException('Project not found');

    return this.prisma.envVar.findMany({
      where: { projectId },
      select: {
        id: true,
        key: true,
        value: true,
        isSecret: true,
        createdAt: true,
      },
    });
  }

  async setEnvVar(userId: string, projectId: string, key: string, value: string, isSecret = false) {
    const project = await this.prisma.project.findFirst({
      where: { id: projectId, userId, deletedAt: null },
    });
    if (!project) throw new NotFoundException('Project not found');

    return this.prisma.envVar.upsert({
      where: { projectId_key: { projectId, key } },
      create: { projectId, key, value, isSecret },
      update: { value, isSecret },
    });
  }

  async deleteEnvVar(userId: string, projectId: string, envVarId: string) {
    const project = await this.prisma.project.findFirst({
      where: { id: projectId, userId, deletedAt: null },
    });
    if (!project) throw new NotFoundException('Project not found');

    await this.prisma.envVar.delete({ where: { id: envVarId } });
    return { message: 'Environment variable deleted' };
  }
}
