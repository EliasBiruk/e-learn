import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { TeamRole } from '@prisma/client';
import { TeamsService } from './teams.service';
import { CreateTeamDto } from './dto/create-team.dto';
import { InviteMemberDto } from './dto/invite-member.dto';
import { CurrentUser } from '../../common/decorators/current-user.decorator';

@ApiTags('Teams')
@ApiBearerAuth()
@UseGuards(AuthGuard('jwt'))
@Controller('teams')
export class TeamsController {
  constructor(private teamsService: TeamsService) {}

  @Post()
  @ApiOperation({ summary: 'Create a team' })
  async create(@CurrentUser('id') userId: string, @Body() dto: CreateTeamDto) {
    return this.teamsService.create(userId, dto);
  }

  @Get()
  @ApiOperation({ summary: 'List user teams' })
  async findAll(@CurrentUser('id') userId: string) {
    return this.teamsService.findUserTeams(userId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get team details' })
  async findOne(@CurrentUser('id') userId: string, @Param('id') teamId: string) {
    return this.teamsService.findOne(teamId, userId);
  }

  @Post(':id/invite')
  @ApiOperation({ summary: 'Invite a member' })
  async inviteMember(
    @CurrentUser('id') userId: string,
    @Param('id') teamId: string,
    @Body() dto: InviteMemberDto,
  ) {
    return this.teamsService.inviteMember(teamId, userId, dto);
  }

  @Put(':id/members/:memberId/role')
  @ApiOperation({ summary: 'Update member role' })
  async updateMemberRole(
    @CurrentUser('id') userId: string,
    @Param('id') teamId: string,
    @Param('memberId') memberId: string,
    @Body('role') role: TeamRole,
  ) {
    return this.teamsService.updateMemberRole(teamId, userId, memberId, role);
  }

  @Delete(':id/members/:memberId')
  @ApiOperation({ summary: 'Remove member' })
  async removeMember(
    @CurrentUser('id') userId: string,
    @Param('id') teamId: string,
    @Param('memberId') memberId: string,
  ) {
    return this.teamsService.removeMember(teamId, userId, memberId);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete team' })
  async deleteTeam(@CurrentUser('id') userId: string, @Param('id') teamId: string) {
    return this.teamsService.deleteTeam(teamId, userId);
  }
}
