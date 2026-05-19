import {
  Controller,
  Get,
  Post,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { DeploymentsService } from './deployments.service';
import { CurrentUser } from '../../common/decorators/current-user.decorator';

@ApiTags('Deployments')
@ApiBearerAuth()
@UseGuards(AuthGuard('jwt'))
@Controller('deployments')
export class DeploymentsController {
  constructor(private deploymentsService: DeploymentsService) {}

  @Post('projects/:projectId/deploy')
  @ApiOperation({ summary: 'Deploy a project' })
  async deploy(
    @CurrentUser('id') userId: string,
    @Param('projectId') projectId: string,
  ) {
    return this.deploymentsService.deploy(userId, projectId);
  }

  @Get('projects/:projectId')
  @ApiOperation({ summary: 'List deployments for a project' })
  async getDeployments(
    @CurrentUser('id') userId: string,
    @Param('projectId') projectId: string,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
  ) {
    return this.deploymentsService.getDeployments(userId, projectId, page, limit);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get deployment details' })
  async getDeployment(
    @CurrentUser('id') userId: string,
    @Param('id') deploymentId: string,
  ) {
    return this.deploymentsService.getDeployment(userId, deploymentId);
  }

  @Post(':id/rollback')
  @ApiOperation({ summary: 'Rollback a deployment' })
  async rollback(
    @CurrentUser('id') userId: string,
    @Param('id') deploymentId: string,
  ) {
    return this.deploymentsService.rollback(userId, deploymentId);
  }

  @Get('projects/:projectId/env')
  @ApiOperation({ summary: 'Get environment variables' })
  async getEnvVars(
    @CurrentUser('id') userId: string,
    @Param('projectId') projectId: string,
  ) {
    return this.deploymentsService.getEnvVars(userId, projectId);
  }

  @Post('projects/:projectId/env')
  @ApiOperation({ summary: 'Set environment variable' })
  async setEnvVar(
    @CurrentUser('id') userId: string,
    @Param('projectId') projectId: string,
    @Body('key') key: string,
    @Body('value') value: string,
    @Body('isSecret') isSecret?: boolean,
  ) {
    return this.deploymentsService.setEnvVar(userId, projectId, key, value, isSecret);
  }

  @Delete('projects/:projectId/env/:envVarId')
  @ApiOperation({ summary: 'Delete environment variable' })
  async deleteEnvVar(
    @CurrentUser('id') userId: string,
    @Param('projectId') projectId: string,
    @Param('envVarId') envVarId: string,
  ) {
    return this.deploymentsService.deleteEnvVar(userId, projectId, envVarId);
  }
}
