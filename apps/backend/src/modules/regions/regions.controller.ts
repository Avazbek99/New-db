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
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { RegionsService } from './regions.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { PaginationDto } from '../../common/dto/pagination.dto';
import { UserRole } from '@dbagro/shared';

@ApiTags('regions')
@ApiBearerAuth()
@Controller('regions')
@UseGuards(JwtAuthGuard, RolesGuard)
export class RegionsController {
  constructor(private readonly regionsService: RegionsService) {}

  @Get()
  @ApiOperation({ summary: 'List all regions' })
  async findAll(@Query() query: PaginationDto) {
    return this.regionsService.findAll(query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get region by ID' })
  async findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.regionsService.findOne(id);
  }

  @Post()
  @Roles(UserRole.SUPER_ADMIN)
  @ApiOperation({ summary: 'Create a new region' })
  async create(@Body() dto: any) {
    return this.regionsService.create(dto);
  }

  @Patch(':id')
  @Roles(UserRole.SUPER_ADMIN)
  @ApiOperation({ summary: 'Update a region' })
  async update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: any) {
    return this.regionsService.update(id, dto);
  }

  @Delete(':id')
  @Roles(UserRole.SUPER_ADMIN)
  @ApiOperation({ summary: 'Delete a region' })
  async remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.regionsService.remove(id);
  }

  @Get(':id/statistics')
  @ApiOperation({ summary: 'Get region statistics' })
  async getStatistics(@Param('id', ParseUUIDPipe) id: string) {
    return this.regionsService.getStatistics(id);
  }

  @Get(':id/districts')
  @ApiOperation({ summary: 'Get districts for a region' })
  async findDistricts(
    @Param('id', ParseUUIDPipe) id: string,
    @Query() query: PaginationDto,
  ) {
    return this.regionsService.findDistricts(id, query);
  }
}
