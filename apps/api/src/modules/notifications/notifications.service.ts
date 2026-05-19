import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../common/prisma/prisma.service';
import { NotificationType, Prisma } from '@prisma/client';
import { NotificationsGateway } from './notifications.gateway';

@Injectable()
export class NotificationsService {
  constructor(
    private prisma: PrismaService,
    private gateway: NotificationsGateway,
  ) {}

  async create(
    userId: string,
    type: NotificationType,
    title: string,
    message: string,
    metadata?: Prisma.InputJsonValue,
  ) {
    const notification = await this.prisma.notification.create({
      data: { userId, type, title, message, metadata },
    });

    this.gateway.sendToUser(userId, 'notification', notification);

    return notification;
  }

  async sendProjectUpdate(projectId: string, message: string) {
    const project = await this.prisma.project.findUnique({
      where: { id: projectId },
      include: {
        team: { include: { members: true } },
      },
    });

    if (!project) return;

    const userIds = project.team
      ? project.team.members.map((m) => m.userId)
      : [project.userId];

    for (const userId of userIds) {
      await this.create(userId, 'SYSTEM', 'Project Update', message, {
        projectId,
      });
    }
  }
}
