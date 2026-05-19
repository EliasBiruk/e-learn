import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../common/prisma/prisma.service';
import { PaginationDto, paginate } from '../../common/utils/pagination';

@Injectable()
export class AdminService {
  constructor(private prisma: PrismaService) {}

  async getDashboardStats() {
    const [totalUsers, totalProjects, totalDeployments, totalGenerations, activeSubscriptions] =
      await Promise.all([
        this.prisma.user.count({ where: { deletedAt: null } }),
        this.prisma.project.count({ where: { deletedAt: null } }),
        this.prisma.deployment.count(),
        this.prisma.aiGeneration.count(),
        this.prisma.subscription.count({ where: { status: 'ACTIVE', plan: { not: 'FREE' } } }),
      ]);

    const recentSignups = await this.prisma.user.count({
      where: {
        createdAt: { gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) },
      },
    });

    return {
      totalUsers,
      totalProjects,
      totalDeployments,
      totalGenerations,
      activeSubscriptions,
      recentSignups,
    };
  }

  async getUsers(query: PaginationDto) {
    const page = query.page || 1;
    const limit = query.limit || 20;
    const skip = (page - 1) * limit;

    const where = {
      deletedAt: null,
      ...(query.search
        ? {
            OR: [
              { email: { contains: query.search, mode: 'insensitive' as const } },
              { firstName: { contains: query.search, mode: 'insensitive' as const } },
              { lastName: { contains: query.search, mode: 'insensitive' as const } },
            ],
          }
        : {}),
    };

    const [users, total] = await Promise.all([
      this.prisma.user.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          email: true,
          firstName: true,
          lastName: true,
          role: true,
          emailVerified: true,
          isActive: true,
          lastLoginAt: true,
          createdAt: true,
          subscription: { select: { plan: true, status: true } },
          _count: { select: { projects: true } },
        },
      }),
      this.prisma.user.count({ where }),
    ]);

    return paginate(users, total, page, limit);
  }

  async updateUserStatus(userId: string, isActive: boolean) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException('User not found');

    return this.prisma.user.update({
      where: { id: userId },
      data: { isActive },
      select: { id: true, email: true, isActive: true },
    });
  }

  async updateUserRole(userId: string, role: 'USER' | 'ADMIN' | 'SUPER_ADMIN') {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException('User not found');

    return this.prisma.user.update({
      where: { id: userId },
      data: { role },
      select: { id: true, email: true, role: true },
    });
  }

  async getAuditLogs(query: PaginationDto) {
    const page = query.page || 1;
    const limit = query.limit || 50;
    const skip = (page - 1) * limit;

    const [logs, total] = await Promise.all([
      this.prisma.auditLog.findMany({
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          user: { select: { id: true, email: true, firstName: true, lastName: true } },
        },
      }),
      this.prisma.auditLog.count(),
    ]);

    return paginate(logs, total, page, limit);
  }

  async getFeatureFlags() {
    return this.prisma.featureFlag.findMany({ orderBy: { key: 'asc' } });
  }

  async updateFeatureFlag(flagId: string, enabled: boolean) {
    return this.prisma.featureFlag.update({
      where: { id: flagId },
      data: { enabled },
    });
  }

  async createFeatureFlag(key: string, name: string, description?: string) {
    return this.prisma.featureFlag.create({
      data: { key, name, description },
    });
  }

  async getSubscriptionStats() {
    const stats = await this.prisma.subscription.groupBy({
      by: ['plan'],
      _count: true,
    });

    const revenue = await this.prisma.invoice.aggregate({
      _sum: { amount: true },
      where: { status: 'paid' },
    });

    return { planDistribution: stats, totalRevenue: revenue._sum.amount || 0 };
  }
}
