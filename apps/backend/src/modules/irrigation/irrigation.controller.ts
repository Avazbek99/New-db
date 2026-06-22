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
import { IrrigationService } from './irrigation.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { PaginationDto } from '../../common/dto/pagination.dto';
import { UserRole } from '@dbagro/shared';

@ApiTags('irrigation')
@ApiBearerAuth()
@Controller('irrigation-plans')
@UseGuards(JwtAuthGuard, RolesGuard)
export class IrrigationController {
  constructor(private readonly irrigationService: IrrigationService) {}

  @Get()
  @Roles(UserRole.SUPER_ADMIN, UserRole.REGIONAL_ADMIN, UserRole.FARM_OWNER)
  @ApiOperation({ summary: 'List all irrigation plans' })
  @ApiQuery({ name: 'farmId', required: false })
  @ApiQuery({ name: 'status', required: false })
  async findAll(
    @Query() query: PaginationDto,
    @Query('farmId') farmId?: string,
    @Query('status') status?: string,
  ) {
    return this.irrigationService.findAll({ ...query, farmId, status });
  }

  @Get(':id')
  @Roles(UserRole.SUPER_ADMIN, UserRole.REGIONAL_ADMIN, UserRole.FARM_OWNER)
  @ApiOperation({ summary: 'Get irrigation plan by ID' })
  async findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.irrigationService.findOne(id);
  }

  @Post()
  @Roles(UserRole.SUPER_ADMIN, UserRole.REGIONAL_ADMIN, UserRole.FARM_OWNER)
  @ApiOperation({ summary: 'Create an irrigation plan' })
  async create(@Body() dto: any, @CurrentUser() user: any) {
    return this.irrigationService.create(dto, user.id);
  }

  @Patch(':id')
  @Roles(UserRole.SUPER_ADMIN, UserRole.REGIONAL_ADMIN, UserRole.FARM_OWNER)
  @ApiOperation({ summary: 'Update an irrigation plan' })
  async update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: any) {
    return this.irrigationService.update(id, dto);
  }

  @Patch(':id/approve')
  @Roles(UserRole.SUPER_ADMIN, UserRole.REGIONAL_ADMIN)
  @ApiOperation({ summary: 'Approve an irrigation plan' })
  async approve(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: any,
  ) {
    return this.irrigationService.approve(id, user.id);
  }

  @Delete(':id')
  @Roles(UserRole.SUPER_ADMIN, UserRole.REGIONAL_ADMIN)
  @ApiOperation({ summary: 'Delete an irrigation plan' })
  async remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.irrigationService.delete(id);
  }
}
