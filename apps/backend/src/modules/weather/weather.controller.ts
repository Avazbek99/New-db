import {
  Controller,
  Get,
  Param,
  Query,
  UseGuards,
  ParseUUIDPipe,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { WeatherService } from './weather.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { DateRangeDto } from '../../common/dto/date-range.dto';
import { UserRole } from '@dbagro/shared';

@ApiTags('weather')
@ApiBearerAuth()
@Controller('weather')
@UseGuards(JwtAuthGuard, RolesGuard)
export class WeatherController {
  constructor(private readonly weatherService: WeatherService) {}

  @Get('current/:districtId')
  @Roles(UserRole.SUPER_ADMIN, UserRole.REGIONAL_ADMIN, UserRole.FARM_OWNER)
  @ApiOperation({ summary: 'Get current weather for a district' })
  async getCurrent(@Param('districtId', ParseUUIDPipe) districtId: string) {
    return this.weatherService.getCurrent(districtId);
  }

  @Get('forecast/:districtId')
  @Roles(UserRole.SUPER_ADMIN, UserRole.REGIONAL_ADMIN, UserRole.FARM_OWNER)
  @ApiOperation({ summary: 'Get weather forecast for a district' })
  @ApiQuery({ name: 'days', required: false, description: 'Number of forecast days (1-14)' })
  async getForecast(
    @Param('districtId', ParseUUIDPipe) districtId: string,
    @Query('days') days?: string,
  ) {
    return this.weatherService.getForecast(districtId, parseInt(days || '7', 10));
  }

  @Get('history/:districtId')
  @Roles(UserRole.SUPER_ADMIN, UserRole.REGIONAL_ADMIN, UserRole.FARM_OWNER)
  @ApiOperation({ summary: 'Get weather history for a district' })
  async getHistory(
    @Param('districtId', ParseUUIDPipe) districtId: string,
    @Query() dateRange: DateRangeDto,
  ) {
    return this.weatherService.getHistory(districtId, dateRange);
  }
}
