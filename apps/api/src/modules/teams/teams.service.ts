import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  ConflictException,
} from '@nestjs/common';
import { PrismaService } from '../../common/prisma/prisma.service';
import { CreateTeamDto } from './dto/create-team.dto';
import { InviteMemberDto } from './dto/invite-member.dto';
import { TeamRole } from '@prisma/client';

@Injectable()
export class TeamsService {
  constructor(private prisma: PrismaService) {}

  async create(userId: string, dto: CreateTeamDto) {
    const slug = dto.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');

    const existing = await this.prisma.team.findUnique({ where: { slug } });
    if (existing) throw new ConflictException('Team slug already taken');

    return this.prisma.team.create({
      data: {
        name: dto.name,
        slug,
        description: dto.description,
        ownerId: userId,
        members: {
          create: { userId, role: 'OWNER' },
        },
      },
      include: { members: { include: { user: { select: { id: true, email: true, firstName: true, lastName: true } } } } },
    });
  }

  async findUserTeams(userId: string) {
    return this.prisma.team.findMany({
      where: {
        deletedAt: null,
        members: { some: { userId } },
      },
      include: {
        _count: { select: { members: true, projects: true } },
        members: {
          where: { userId },
          select: { role: true },
        },
      },
    });
  }

  async findOne(teamId: string, userId: string) {
    const team = await this.prisma.team.findFirst({
      where: { id: teamId, deletedAt: null },
      include: {
        members: {
          include: {
            user: {
              select: { id: true, email: true, firstName: true, lastName: true, avatarUrl: true },
            },
          },
        },
        projects: {
          where: { deletedAt: null },
          select: { id: true, name: true, slug: true, status: true, updatedAt: true },
        },
      },
    });

    if (!team) throw new NotFoundException('Team not found');

    const isMember = team.members.some((m) => m.userId === userId);
    if (!isMember) throw new ForbiddenException('Not a team member');

    return team;
  }

  async inviteMember(teamId: string, userId: string, dto: InviteMemberDto) {
    const team = await this.findOne(teamId, userId);
    const member = team.members.find((m) => m.userId === userId);
    if (!member || !['OWNER', 'ADMIN'].includes(member.role)) {
      throw new ForbiddenException('Only owners and admins can invite members');
    }

    const invitee = await this.prisma.user.findUnique({
      where: { email: dto.email },
    });
    if (!invitee) throw new NotFoundException('User not found');

    const existingMember = await this.prisma.teamMember.findUnique({
      where: { userId_teamId: { userId: invitee.id, teamId } },
    });
    if (existingMember) throw new ConflictException('User is already a member');

    return this.prisma.teamMember.create({
      data: {
        userId: invitee.id,
        teamId,
        role: dto.role || 'VIEWER',
        invitedBy: userId,
      },
      include: {
        user: { select: { id: true, email: true, firstName: true, lastName: true } },
      },
    });
  }

  async updateMemberRole(teamId: string, userId: string, memberId: string, role: TeamRole) {
    const team = await this.findOne(teamId, userId);
    const currentMember = team.members.find((m) => m.userId === userId);
    if (!currentMember || currentMember.role !== 'OWNER') {
      throw new ForbiddenException('Only owners can change roles');
    }

    return this.prisma.teamMember.update({
      where: { id: memberId },
      data: { role },
    });
  }

  async removeMember(teamId: string, userId: string, memberId: string) {
    const team = await this.findOne(teamId, userId);
    const currentMember = team.members.find((m) => m.userId === userId);
    if (!currentMember || !['OWNER', 'ADMIN'].includes(currentMember.role)) {
      throw new ForbiddenException('Insufficient permissions');
    }

    const target = team.members.find((m) => m.id === memberId);
    if (target?.role === 'OWNER') {
      throw new ForbiddenException('Cannot remove the owner');
    }

    await this.prisma.teamMember.delete({ where: { id: memberId } });
    return { message: 'Member removed' };
  }

  async deleteTeam(teamId: string, userId: string) {
    const team = await this.findOne(teamId, userId);
    if (team.ownerId !== userId) throw new ForbiddenException('Only the owner can delete the team');

    await this.prisma.team.update({
      where: { id: teamId },
      data: { deletedAt: new Date() },
    });

    return { message: 'Team deleted' };
  }
}
