import {
  Controller,
  Get,
  Param,
  UseGuards,
  ParseUUIDPipe,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { DashboardService } from './dashboard.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { UserRole } from '@dbagro/shared';

@ApiTags('dashboard')
@ApiBearerAuth()
@Controller('dashboard')
@UseGuards(JwtAuthGuard, RolesGuard)
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  @Get('overview')
  @Roles(UserRole.SUPER_ADMIN, UserRole.REGIONAL_ADMIN, UserRole.FARM_OWNER)
  @ApiOperation({ summary: 'Get system overview dashboard' })
  async getOverview(@CurrentUser() user: any) {
    return this.dashboardService.getOverview(user);
  }

  @Get('farm/:farmId')
  @Roles(UserRole.SUPER_ADMIN, UserRole.REGIONAL_ADMIN, UserRole.FARM_OWNER)
  @ApiOperation({ summary: 'Get farm-specific dashboard' })
  async getFarmDashboard(@Param('farmId', ParseUUIDPipe) farmId: string) {
    return this.dashboardService.getFarmDashboard(farmId);
  }

  @Get('region/:regionId')
  @Roles(UserRole.SUPER_ADMIN, UserRole.REGIONAL_ADMIN)
  @ApiOperation({ summary: 'Get region-specific dashboard' })
  async getRegionDashboard(@Param('regionId', ParseUUIDPipe) regionId: string) {
    return this.dashboardService.getRegionDashboard(regionId);
  }

  @Get('devices/status')
  @Roles(UserRole.SUPER_ADMIN, UserRole.REGIONAL_ADMIN, UserRole.FARM_OWNER)
  @ApiOperation({ summary: 'Get device status overview' })
  async getDeviceStatus() {
    return this.dashboardService.getDeviceStatus();
  }
}
