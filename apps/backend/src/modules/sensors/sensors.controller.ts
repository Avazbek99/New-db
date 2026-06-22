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
import { SensorsService } from './sensors.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { PaginationDto } from '../../common/dto/pagination.dto';
import { DateRangeDto } from '../../common/dto/date-range.dto';
import { UserRole } from '@dbagro/shared';

@ApiTags('sensors')
@ApiBearerAuth()
@Controller('sensors')
@UseGuards(JwtAuthGuard, RolesGuard)
export class SensorsController {
  constructor(private readonly sensorsService: SensorsService) {}

  @Get()
  @Roles(UserRole.SUPER_ADMIN, UserRole.REGIONAL_ADMIN, UserRole.FARM_OWNER)
  @ApiOperation({ summary: 'List all sensors' })
  @ApiQuery({ name: 'deviceId', required: false })
  @ApiQuery({ name: 'type', required: false })
  async findAll(
    @Query() query: PaginationDto,
    @Query('deviceId') deviceId?: string,
    @Query('type') type?: string,
  ) {
    return this.sensorsService.findAll({ ...query, deviceId, type });
  }

  @Get(':id')
  @Roles(UserRole.SUPER_ADMIN, UserRole.REGIONAL_ADMIN, UserRole.FARM_OWNER)
  @ApiOperation({ summary: 'Get sensor by ID' })
  async findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.sensorsService.findOne(id);
  }

  @Patch(':id')
  @Roles(UserRole.SUPER_ADMIN, UserRole.REGIONAL_ADMIN)
  @ApiOperation({ summary: 'Update sensor configuration' })
  async update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: any) {
    return this.sensorsService.update(id, dto);
  }

  @Get(':id/readings')
  @Roles(UserRole.SUPER_ADMIN, UserRole.REGIONAL_ADMIN, UserRole.FARM_OWNER)
  @ApiOperation({ summary: 'Get sensor readings with date range' })
  async getReadings(
    @Param('id', ParseUUIDPipe) id: string,
    @Query() dateRange: DateRangeDto,
    @Query() pagination: PaginationDto,
  ) {
    return this.sensorsService.getReadings(id, dateRange, pagination);
  }

  @Get(':id/readings/latest')
  @Roles(UserRole.SUPER_ADMIN, UserRole.REGIONAL_ADMIN, UserRole.FARM_OWNER)
  @ApiOperation({ summary: 'Get latest sensor reading' })
  async getLatest(@Param('id', ParseUUIDPipe) id: string) {
    return this.sensorsService.getLatest(id);
  }

  @Get(':id/readings/aggregated')
  @Roles(UserRole.SUPER_ADMIN, UserRole.REGIONAL_ADMIN, UserRole.FARM_OWNER)
  @ApiOperation({ summary: 'Get aggregated sensor readings' })
  @ApiQuery({ name: 'interval', required: false, enum: ['hourly', 'daily', 'weekly', 'monthly'] })
  async getAggregated(
    @Param('id', ParseUUIDPipe) id: string,
    @Query() dateRange: DateRangeDto,
    @Query('interval') interval?: string,
  ) {
    return this.sensorsService.getAggregated(id, dateRange, interval || 'hourly');
  }

  @Post('readings/ingest')
  @Roles(UserRole.SUPER_ADMIN, UserRole.REGIONAL_ADMIN)
  @ApiOperation({ summary: 'Ingest sensor reading (manual or API)' })
  async ingestReading(@Body() dto: any) {
    return this.sensorsService.ingestReading(dto);
  }
}
