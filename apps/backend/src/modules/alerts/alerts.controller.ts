import {
  Controller,
  Get,
  Post,
  Patch,
  Param,
  Body,
  Query,
  UseGuards,
  ParseUUIDPipe,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { AlertsService } from './alerts.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { PaginationDto } from '../../common/dto/pagination.dto';
import { UserRole } from '@dbagro/shared';

@ApiTags('alerts')
@ApiBearerAuth()
@Controller('alerts')
@UseGuards(JwtAuthGuard, RolesGuard)
export class AlertsController {
  constructor(private readonly alertsService: AlertsService) {}

  @Get()
  @Roles(UserRole.SUPER_ADMIN, UserRole.REGIONAL_ADMIN, UserRole.FARM_OWNER)
  @ApiOperation({ summary: 'List all alerts with filters' })
  @ApiQuery({ name: 'status', required: false, enum: ['ACTIVE', 'ACKNOWLEDGED', 'RESOLVED'] })
  @ApiQuery({ name: 'severity', required: false, enum: ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'] })
  @ApiQuery({ name: 'farmId', required: false })
  @ApiQuery({ name: 'deviceId', required: false })
  async findAll(
    @Query() query: PaginationDto,
    @Query('status') status?: string,
    @Query('severity') severity?: string,
    @Query('farmId') farmId?: string,
    @Query('deviceId') deviceId?: string,
  ) {
    return this.alertsService.findAll({ ...query, status, severity, farmId, deviceId });
  }

  @Get('summary')
  @Roles(UserRole.SUPER_ADMIN, UserRole.REGIONAL_ADMIN, UserRole.FARM_OWNER)
  @ApiOperation({ summary: 'Get alerts summary' })
  async getSummary() {
    return this.alertsService.getSummary();
  }

  @Get(':id')
  @Roles(UserRole.SUPER_ADMIN, UserRole.REGIONAL_ADMIN, UserRole.FARM_OWNER)
  @ApiOperation({ summary: 'Get alert by ID' })
  async findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.alertsService.findOne(id);
  }

  @Patch(':id/acknowledge')
  @Roles(UserRole.SUPER_ADMIN, UserRole.REGIONAL_ADMIN, UserRole.FARM_OWNER)
  @ApiOperation({ summary: 'Acknowledge an alert' })
  async acknowledge(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: any,
  ) {
    return this.alertsService.acknowledge(id, user.id);
  }

  @Patch(':id/resolve')
  @Roles(UserRole.SUPER_ADMIN, UserRole.REGIONAL_ADMIN, UserRole.FARM_OWNER)
  @ApiOperation({ summary: 'Resolve an alert' })
  async resolve(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: any,
    @Body('resolution') resolution?: string,
  ) {
    return this.alertsService.resolve(id, user.id, resolution);
  }

  @Post('manual')
  @Roles(UserRole.SUPER_ADMIN, UserRole.REGIONAL_ADMIN)
  @ApiOperation({ summary: 'Create a manual alert' })
  async createManual(@Body() dto: any, @CurrentUser() user: any) {
    return this.alertsService.createManual(dto, user.id);
  }
}
