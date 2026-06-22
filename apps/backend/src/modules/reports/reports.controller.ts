import {
  Controller,
  Get,
  Post,
  Delete,
  Param,
  Body,
  Query,
  UseGuards,
  ParseUUIDPipe,
  Res,
  StreamableFile,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { Response } from 'express';
import { ReportsService } from './reports.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { PaginationDto } from '../../common/dto/pagination.dto';
import { UserRole } from '@dbagro/shared';

@ApiTags('reports')
@ApiBearerAuth()
@Controller('reports')
@UseGuards(JwtAuthGuard, RolesGuard)
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  @Get()
  @Roles(UserRole.SUPER_ADMIN, UserRole.REGIONAL_ADMIN, UserRole.FARM_OWNER)
  @ApiOperation({ summary: 'List all reports' })
  @ApiQuery({ name: 'type', required: false })
  @ApiQuery({ name: 'status', required: false })
  async findAll(
    @Query() query: PaginationDto,
    @Query('type') type?: string,
    @Query('status') status?: string,
  ) {
    return this.reportsService.findAll({ ...query, type, status });
  }

  @Post()
  @Roles(UserRole.SUPER_ADMIN, UserRole.REGIONAL_ADMIN, UserRole.FARM_OWNER)
  @ApiOperation({ summary: 'Create and queue a report generation' })
  async create(@Body() dto: any, @CurrentUser() user: any) {
    return this.reportsService.create(dto, user.id);
  }

  @Get(':id')
  @Roles(UserRole.SUPER_ADMIN, UserRole.REGIONAL_ADMIN, UserRole.FARM_OWNER)
  @ApiOperation({ summary: 'Get report by ID' })
  async findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.reportsService.findOne(id);
  }

  @Get(':id/download')
  @Roles(UserRole.SUPER_ADMIN, UserRole.REGIONAL_ADMIN, UserRole.FARM_OWNER)
  @ApiOperation({ summary: 'Download report file' })
  async download(
    @Param('id', ParseUUIDPipe) id: string,
    @Res({ passthrough: true }) res: Response,
  ) {
    return this.reportsService.download(id, res);
  }

  @Delete(':id')
  @Roles(UserRole.SUPER_ADMIN, UserRole.REGIONAL_ADMIN)
  @ApiOperation({ summary: 'Delete a report' })
  async remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.reportsService.delete(id);
  }
}
