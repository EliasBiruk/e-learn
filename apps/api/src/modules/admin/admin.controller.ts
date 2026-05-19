import {
  Controller,
  Get,
  Put,
  Post,
  Body,
  Param,
  Query,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { Role } from '@prisma/client';
import { AdminService } from './admin.service';
import { Roles } from '../../common/decorators/roles.decorator';
import { RolesGuard } from '../../common/guards/roles.guard';
import { PaginationDto } from '../../common/utils/pagination';

@ApiTags('Admin')
@ApiBearerAuth()
@UseGuards(AuthGuard('jwt'), RolesGuard)
@Roles(Role.ADMIN, Role.SUPER_ADMIN)
@Controller('admin')
export class AdminController {
  constructor(private adminService: AdminService) {}

  @Get('dashboard')
  @ApiOperation({ summary: 'Get admin dashboard stats' })
  async getDashboardStats() {
    return this.adminService.getDashboardStats();
  }

  @Get('users')
  @ApiOperation({ summary: 'List all users' })
  async getUsers(@Query() query: PaginationDto) {
    return this.adminService.getUsers(query);
  }

  @Put('users/:id/status')
  @ApiOperation({ summary: 'Activate/deactivate user' })
  async updateUserStatus(
    @Param('id') userId: string,
    @Body('isActive') isActive: boolean,
  ) {
    return this.adminService.updateUserStatus(userId, isActive);
  }

  @Put('users/:id/role')
  @ApiOperation({ summary: 'Update user role' })
  async updateUserRole(
    @Param('id') userId: string,
    @Body('role') role: Role,
  ) {
    return this.adminService.updateUserRole(userId, role);
  }

  @Get('audit-logs')
  @ApiOperation({ summary: 'Get audit logs' })
  async getAuditLogs(@Query() query: PaginationDto) {
    return this.adminService.getAuditLogs(query);
  }

  @Get('feature-flags')
  @ApiOperation({ summary: 'Get feature flags' })
  async getFeatureFlags() {
    return this.adminService.getFeatureFlags();
  }

  @Put('feature-flags/:id')
  @ApiOperation({ summary: 'Toggle feature flag' })
  async updateFeatureFlag(
    @Param('id') flagId: string,
    @Body('enabled') enabled: boolean,
  ) {
    return this.adminService.updateFeatureFlag(flagId, enabled);
  }

  @Post('feature-flags')
  @ApiOperation({ summary: 'Create feature flag' })
  async createFeatureFlag(
    @Body('key') key: string,
    @Body('name') name: string,
    @Body('description') description?: string,
  ) {
    return this.adminService.createFeatureFlag(key, name, description);
  }

  @Get('subscriptions')
  @ApiOperation({ summary: 'Get subscription stats' })
  async getSubscriptionStats() {
    return this.adminService.getSubscriptionStats();
  }
}
