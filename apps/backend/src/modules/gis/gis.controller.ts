import {
  Controller,
  Get,
  Param,
  Query,
  UseGuards,
  ParseUUIDPipe,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { GisService } from './gis.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { UserRole } from '@dbagro/shared';

@ApiTags('gis')
@ApiBearerAuth()
@Controller('gis')
@UseGuards(JwtAuthGuard, RolesGuard)
export class GisController {
  constructor(private readonly gisService: GisService) {}

  @Get('layers')
  @Roles(UserRole.SUPER_ADMIN, UserRole.REGIONAL_ADMIN, UserRole.FARM_OWNER)
  @ApiOperation({ summary: 'Get available GIS layers' })
  async getLayers() {
    return this.gisService.getLayers();
  }

  @Get('devices')
  @Roles(UserRole.SUPER_ADMIN, UserRole.REGIONAL_ADMIN, UserRole.FARM_OWNER)
  @ApiOperation({ summary: 'Get devices as GeoJSON' })
  @ApiQuery({ name: 'farmId', required: false })
  @ApiQuery({ name: 'status', required: false })
  async getDeviceGeoJSON(
    @Query('farmId') farmId?: string,
    @Query('status') status?: string,
  ) {
    return this.gisService.getDeviceGeoJSON(farmId, status);
  }

  @Get('farms')
  @Roles(UserRole.SUPER_ADMIN, UserRole.REGIONAL_ADMIN, UserRole.FARM_OWNER)
  @ApiOperation({ summary: 'Get farm boundaries as GeoJSON' })
  @ApiQuery({ name: 'districtId', required: false })
  @ApiQuery({ name: 'regionId', required: false })
  async getFarmBoundaries(
    @Query('districtId') districtId?: string,
    @Query('regionId') regionId?: string,
  ) {
    return this.gisService.getFarmBoundaries(districtId, regionId);
  }

  @Get('heatmap/soil-moisture')
  @Roles(UserRole.SUPER_ADMIN, UserRole.REGIONAL_ADMIN, UserRole.FARM_OWNER)
  @ApiOperation({ summary: 'Get soil moisture heatmap data' })
  @ApiQuery({ name: 'regionId', required: false })
  @ApiQuery({ name: 'districtId', required: false })
  async getSoilMoistureHeatmap(
    @Query('regionId') regionId?: string,
    @Query('districtId') districtId?: string,
  ) {
    return this.gisService.getSoilMoistureHeatmap(regionId, districtId);
  }

  @Get('heatmap/groundwater')
  @Roles(UserRole.SUPER_ADMIN, UserRole.REGIONAL_ADMIN, UserRole.FARM_OWNER)
  @ApiOperation({ summary: 'Get groundwater level heatmap data' })
  @ApiQuery({ name: 'regionId', required: false })
  @ApiQuery({ name: 'districtId', required: false })
  async getGroundwaterHeatmap(
    @Query('regionId') regionId?: string,
    @Query('districtId') districtId?: string,
  ) {
    return this.gisService.getGroundwaterHeatmap(regionId, districtId);
  }

  @Get('regions')
  @Roles(UserRole.SUPER_ADMIN, UserRole.REGIONAL_ADMIN, UserRole.FARM_OWNER)
  @ApiOperation({ summary: 'Get region boundaries as GeoJSON' })
  async getRegionBoundaries() {
    return this.gisService.getRegionBoundaries();
  }

  @Get('districts/:regionId')
  @Roles(UserRole.SUPER_ADMIN, UserRole.REGIONAL_ADMIN, UserRole.FARM_OWNER)
  @ApiOperation({ summary: 'Get district boundaries for a region' })
  async getDistrictBoundaries(@Param('regionId', ParseUUIDPipe) regionId: string) {
    return this.gisService.getDistrictBoundaries(regionId);
  }
}
