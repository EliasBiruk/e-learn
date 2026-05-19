import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { ProjectsService } from './projects.service';
import { CreateProjectDto } from './dto/create-project.dto';
import { UpdateProjectDto } from './dto/update-project.dto';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { PaginationDto } from '../../common/utils/pagination';

@ApiTags('Projects')
@ApiBearerAuth()
@UseGuards(AuthGuard('jwt'))
@Controller('projects')
export class ProjectsController {
  constructor(private projectsService: ProjectsService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new project' })
  async create(
    @CurrentUser('id') userId: string,
    @Body() dto: CreateProjectDto,
  ) {
    return this.projectsService.create(userId, dto);
  }

  @Get()
  @ApiOperation({ summary: 'List user projects' })
  async findAll(
    @CurrentUser('id') userId: string,
    @Query() query: PaginationDto,
  ) {
    return this.projectsService.findAll(userId, query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get project details' })
  async findOne(
    @CurrentUser('id') userId: string,
    @Param('id') projectId: string,
  ) {
    return this.projectsService.findOne(userId, projectId);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update project' })
  async update(
    @CurrentUser('id') userId: string,
    @Param('id') projectId: string,
    @Body() dto: UpdateProjectDto,
  ) {
    return this.projectsService.update(userId, projectId, dto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete project' })
  async delete(
    @CurrentUser('id') userId: string,
    @Param('id') projectId: string,
  ) {
    return this.projectsService.delete(userId, projectId);
  }

  @Post(':id/versions')
  @ApiOperation({ summary: 'Save project version' })
  async saveVersion(
    @CurrentUser('id') userId: string,
    @Param('id') projectId: string,
  ) {
    return this.projectsService.saveVersion(userId, projectId);
  }

  @Get(':id/versions')
  @ApiOperation({ summary: 'Get project versions' })
  async getVersions(
    @CurrentUser('id') userId: string,
    @Param('id') projectId: string,
  ) {
    return this.projectsService.getVersions(userId, projectId);
  }

  @Post(':id/rollback/:versionId')
  @ApiOperation({ summary: 'Rollback to version' })
  async rollback(
    @CurrentUser('id') userId: string,
    @Param('id') projectId: string,
    @Param('versionId') versionId: string,
  ) {
    return this.projectsService.rollback(userId, projectId, versionId);
  }

  @Put(':id/pages/:pageId')
  @ApiOperation({ summary: 'Update page content' })
  async updatePage(
    @CurrentUser('id') userId: string,
    @Param('id') projectId: string,
    @Param('pageId') pageId: string,
    @Body('content') content: object,
  ) {
    return this.projectsService.updatePage(userId, projectId, pageId, content);
  }

  @Post(':id/pages')
  @ApiOperation({ summary: 'Create page' })
  async createPage(
    @CurrentUser('id') userId: string,
    @Param('id') projectId: string,
    @Body('title') title: string,
    @Body('slug') slug: string,
  ) {
    return this.projectsService.createPage(userId, projectId, title, slug);
  }

  @Delete(':id/pages/:pageId')
  @ApiOperation({ summary: 'Delete page' })
  async deletePage(
    @CurrentUser('id') userId: string,
    @Param('id') projectId: string,
    @Param('pageId') pageId: string,
  ) {
    return this.projectsService.deletePage(userId, projectId, pageId);
  }
}
