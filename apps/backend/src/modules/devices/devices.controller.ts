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
import { DevicesService } from './devices.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { PaginationDto } from '../../common/dto/pagination.dto';
import { UserRole } from '@dbagro/shared';

@ApiTags('devices')
@ApiBearerAuth()
@Controller('devices')
@UseGuards(JwtAuthGuard, RolesGuard)
export class DevicesController {
  constructor(private readonly devicesService: DevicesService) {}

  @Get()
  @Roles(UserRole.SUPER_ADMIN, UserRole.REGIONAL_ADMIN, UserRole.FARM_OWNER)
  @ApiOperation({ summary: 'List all devices with filters' })
  @ApiQuery({ name: 'farmId', required: false })
  @ApiQuery({ name: 'status', required: false })
  @ApiQuery({ name: 'protocol', required: false })
  async findAll(
    @Query() query: PaginationDto,
    @Query('farmId') farmId?: string,
    @Query('status') status?: string,
    @Query('protocol') protocol?: string,
  ) {
    return this.devicesService.findAll({ ...query, farmId, status, protocol });
  }

  @Get('summary')
  @Roles(UserRole.SUPER_ADMIN, UserRole.REGIONAL_ADMIN, UserRole.FARM_OWNER)
  @ApiOperation({ summary: 'Get devices summary statistics' })
  async getSummary() {
    return this.devicesService.getSummary();
  }

  @Get(':id')
  @Roles(UserRole.SUPER_ADMIN, UserRole.REGIONAL_ADMIN, UserRole.FARM_OWNER)
  @ApiOperation({ summary: 'Get device by ID' })
  async findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.devicesService.findOne(id);
  }

  @Post()
  @Roles(UserRole.SUPER_ADMIN, UserRole.REGIONAL_ADMIN)
  @ApiOperation({ summary: 'Register a new device' })
  async create(@Body() dto: any) {
    return this.devicesService.create(dto);
  }

  @Patch(':id')
  @Roles(UserRole.SUPER_ADMIN, UserRole.REGIONAL_ADMIN, UserRole.FARM_OWNER)
  @ApiOperation({ summary: 'Update a device' })
  async update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: any) {
    return this.devicesService.update(id, dto);
  }

  @Delete(':id')
  @Roles(UserRole.SUPER_ADMIN, UserRole.REGIONAL_ADMIN)
  @ApiOperation({ summary: 'Decommission a device' })
  async remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.devicesService.remove(id);
  }

  @Post(':id/activate')
  @Roles(UserRole.SUPER_ADMIN, UserRole.REGIONAL_ADMIN)
  @ApiOperation({ summary: 'Activate a device' })
  async activate(@Param('id', ParseUUIDPipe) id: string) {
    return this.devicesService.activate(id);
  }

  @Get(':id/sensors')
  @Roles(UserRole.SUPER_ADMIN, UserRole.REGIONAL_ADMIN, UserRole.FARM_OWNER)
  @ApiOperation({ summary: 'Get sensors for a device' })
  async getSensors(@Param('id', ParseUUIDPipe) id: string) {
    return this.devicesService.getSensors(id);
  }

  @Get(':id/status')
  @Roles(UserRole.SUPER_ADMIN, UserRole.REGIONAL_ADMIN, UserRole.FARM_OWNER)
  @ApiOperation({ summary: 'Get device status' })
  async getStatus(@Param('id', ParseUUIDPipe) id: string) {
    return this.devicesService.getStatus(id);
  }
}
