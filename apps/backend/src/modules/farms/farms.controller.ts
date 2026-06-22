import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Param,
  Body,
  Query,
  UseGuards,
  ParseUUIDPipe,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { FarmsService } from './farms.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { PaginationDto } from '../../common/dto/pagination.dto';
import { UserRole } from '@dbagro/shared';

@ApiTags('farms')
@ApiBearerAuth()
@Controller('farms')
@UseGuards(JwtAuthGuard, RolesGuard)
export class FarmsController {
  constructor(private readonly farmsService: FarmsService) {}

  @Get()
  @Roles(UserRole.SUPER_ADMIN, UserRole.REGIONAL_ADMIN, UserRole.FARM_OWNER)
  @ApiOperation({ summary: 'List all farms with filters' })
  @ApiQuery({ name: 'districtId', required: false })
  @ApiQuery({ name: 'ownerId', required: false })
  async findAll(
    @Query() query: PaginationDto,
    @Query('districtId') districtId?: string,
    @Query('ownerId') ownerId?: string,
  ) {
    return this.farmsService.findAll({ ...query, districtId, ownerId });
  }

  @Get(':id')
  @Roles(UserRole.SUPER_ADMIN, UserRole.REGIONAL_ADMIN, UserRole.FARM_OWNER)
  @ApiOperation({ summary: 'Get farm by ID' })
  async findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.farmsService.findOne(id);
  }

  @Post()
  @Roles(UserRole.SUPER_ADMIN, UserRole.REGIONAL_ADMIN)
  @ApiOperation({ summary: 'Create a new farm' })
  async create(@Body() dto: any) {
    return this.farmsService.create(dto);
  }

  @Patch(':id')
  @Roles(UserRole.SUPER_ADMIN, UserRole.REGIONAL_ADMIN, UserRole.FARM_OWNER)
  @ApiOperation({ summary: 'Update a farm' })
  async update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: any) {
    return this.farmsService.update(id, dto);
  }

  @Delete(':id')
  @Roles(UserRole.SUPER_ADMIN, UserRole.REGIONAL_ADMIN)
  @ApiOperation({ summary: 'Soft delete a farm' })
  async remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.farmsService.softDelete(id);
  }

  @Get(':id/devices')
  @Roles(UserRole.SUPER_ADMIN, UserRole.REGIONAL_ADMIN, UserRole.FARM_OWNER)
  @ApiOperation({ summary: 'Get devices for a farm' })
  async getDevices(
    @Param('id', ParseUUIDPipe) id: string,
    @Query() query: PaginationDto,
  ) {
    return this.farmsService.getDevices(id, query);
  }

  @Get(':id/fields')
  @Roles(UserRole.SUPER_ADMIN, UserRole.REGIONAL_ADMIN, UserRole.FARM_OWNER)
  @ApiOperation({ summary: 'Get fields for a farm' })
  async getFields(@Param('id', ParseUUIDPipe) id: string) {
    return this.farmsService.getFields(id);
  }

  @Get(':id/statistics')
  @Roles(UserRole.SUPER_ADMIN, UserRole.REGIONAL_ADMIN, UserRole.FARM_OWNER)
  @ApiOperation({ summary: 'Get farm statistics' })
  async getStatistics(@Param('id', ParseUUIDPipe) id: string) {
    return this.farmsService.getStatistics(id);
  }
}
