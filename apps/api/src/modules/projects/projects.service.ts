import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../../common/prisma/prisma.service';
import { CreateProjectDto } from './dto/create-project.dto';
import { UpdateProjectDto } from './dto/update-project.dto';
import { PaginationDto, paginate } from '../../common/utils/pagination';

@Injectable()
export class ProjectsService {
  constructor(private prisma: PrismaService) {}

  async create(userId: string, dto: CreateProjectDto) {
    const sub = await this.prisma.subscription.findUnique({
      where: { userId },
    });

    if (sub && sub.projectCount >= sub.projectLimit) {
      throw new BadRequestException('Project limit reached. Upgrade your plan.');
    }

    const slug = dto.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');

    const project = await this.prisma.project.create({
      data: {
        name: dto.name,
        slug,
        description: dto.description,
        userId,
        teamId: dto.teamId,
        pages: {
          create: {
            title: 'Home',
            slug: 'index',
            isHomePage: true,
            content: { sections: [] },
          },
        },
      },
      include: { pages: true },
    });

    if (sub) {
      await this.prisma.subscription.update({
        where: { userId },
        data: { projectCount: { increment: 1 } },
      });
    }

    await this.prisma.activity.create({
      data: {
        type: 'project_created',
        description: `Created project "${project.name}"`,
        userId,
        projectId: project.id,
      },
    });

    return project;
  }

  async findAll(userId: string, query: PaginationDto) {
    const page = query.page || 1;
    const limit = query.limit || 20;
    const skip = (page - 1) * limit;

    const where = {
      userId,
      deletedAt: null,
      ...(query.search
        ? { name: { contains: query.search, mode: 'insensitive' as const } }
        : {}),
    };

    const [projects, total] = await Promise.all([
      this.prisma.project.findMany({
        where,
        skip,
        take: limit,
        orderBy: { [query.sortBy || 'updatedAt']: query.sortOrder || 'desc' },
        include: {
          _count: { select: { pages: true, deployments: true } },
          team: { select: { id: true, name: true } },
        },
      }),
      this.prisma.project.count({ where }),
    ]);

    return paginate(projects, total, page, limit);
  }

  async findOne(userId: string, projectId: string) {
    const project = await this.prisma.project.findFirst({
      where: { id: projectId, deletedAt: null },
      include: {
        pages: { where: { deletedAt: null }, orderBy: { sortOrder: 'asc' } },
        team: { select: { id: true, name: true, slug: true } },
        _count: { select: { deployments: true, aiGenerations: true, comments: true } },
      },
    });

    if (!project) throw new NotFoundException('Project not found');

    if (project.userId !== userId && !project.teamId) {
      throw new ForbiddenException('Access denied');
    }

    return project;
  }

  async update(userId: string, projectId: string, dto: UpdateProjectDto) {
    const project = await this.findOne(userId, projectId);

    return this.prisma.project.update({
      where: { id: project.id },
      data: {
        name: dto.name,
        description: dto.description,
        settings: dto.settings,
        customDomain: dto.customDomain,
      },
      include: { pages: { where: { deletedAt: null } } },
    });
  }

  async delete(userId: string, projectId: string) {
    const project = await this.findOne(userId, projectId);

    await this.prisma.project.update({
      where: { id: project.id },
      data: { deletedAt: new Date() },
    });

    await this.prisma.subscription.update({
      where: { userId },
      data: { projectCount: { decrement: 1 } },
    });

    return { message: 'Project deleted' };
  }

  async saveVersion(userId: string, projectId: string) {
    const project = await this.findOne(userId, projectId);
    const pages = await this.prisma.page.findMany({
      where: { projectId: project.id, deletedAt: null },
    });

    const version = await this.prisma.projectVersion.create({
      data: {
        projectId: project.id,
        version: project.currentVersion,
        snapshot: { pages },
      },
    });

    await this.prisma.project.update({
      where: { id: project.id },
      data: { currentVersion: { increment: 1 } },
    });

    return version;
  }

  async getVersions(userId: string, projectId: string) {
    await this.findOne(userId, projectId);
    return this.prisma.projectVersion.findMany({
      where: { projectId },
      orderBy: { version: 'desc' },
      select: { id: true, version: true, changelog: true, createdAt: true },
    });
  }

  async rollback(userId: string, projectId: string, versionId: string) {
    await this.findOne(userId, projectId);

    const version = await this.prisma.projectVersion.findUnique({
      where: { id: versionId },
    });

    if (!version || version.projectId !== projectId) {
      throw new NotFoundException('Version not found');
    }

    const snapshot = version.snapshot as { pages: Array<Record<string, unknown>> };

    await this.prisma.page.deleteMany({ where: { projectId } });

    for (const page of snapshot.pages) {
      await this.prisma.page.create({
        data: {
          projectId,
          title: page.title as string,
          slug: page.slug as string,
          content: page.content as object,
          meta: page.meta as object,
          sortOrder: page.sortOrder as number,
          isHomePage: page.isHomePage as boolean,
        },
      });
    }

    return { message: `Rolled back to version ${version.version}` };
  }

  async updatePage(userId: string, projectId: string, pageId: string, content: object) {
    await this.findOne(userId, projectId);

    return this.prisma.page.update({
      where: { id: pageId },
      data: { content },
    });
  }

  async createPage(userId: string, projectId: string, title: string, slug: string) {
    await this.findOne(userId, projectId);

    return this.prisma.page.create({
      data: { projectId, title, slug, content: { sections: [] } },
    });
  }

  async deletePage(userId: string, projectId: string, pageId: string) {
    await this.findOne(userId, projectId);

    await this.prisma.page.update({
      where: { id: pageId },
      data: { deletedAt: new Date() },
    });

    return { message: 'Page deleted' };
  }
}
