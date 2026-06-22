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
import { RecommendationsService } from './recommendations.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { PaginationDto } from '../../common/dto/pagination.dto';
import { UserRole } from '@dbagro/shared';

@ApiTags('recommendations')
@ApiBearerAuth()
@Controller()
@UseGuards(JwtAuthGuard, RolesGuard)
export class RecommendationsController {
  constructor(private readonly recommendationsService: RecommendationsService) {}

  // --- Recommendations ---

  @Get('recommendations')
  @Roles(UserRole.SUPER_ADMIN, UserRole.REGIONAL_ADMIN, UserRole.FARM_OWNER)
  @ApiOperation({ summary: 'List all recommendations' })
  @ApiQuery({ name: 'farmId', required: false })
  @ApiQuery({ name: 'type', required: false })
  @ApiQuery({ name: 'status', required: false })
  async findAll(
    @Query() query: PaginationDto,
    @Query('farmId') farmId?: string,
    @Query('type') type?: string,
    @Query('status') status?: string,
  ) {
    return this.recommendationsService.findAll({ ...query, farmId, type, status });
  }

  @Get('recommendations/:id')
  @Roles(UserRole.SUPER_ADMIN, UserRole.REGIONAL_ADMIN, UserRole.FARM_OWNER)
  @ApiOperation({ summary: 'Get recommendation by ID' })
  async findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.recommendationsService.findOne(id);
  }

  @Post('recommendations')
  @Roles(UserRole.SUPER_ADMIN, UserRole.REGIONAL_ADMIN)
  @ApiOperation({ summary: 'Create a recommendation' })
  async create(@Body() dto: any) {
    return this.recommendationsService.create(dto);
  }

  @Patch('recommendations/:id/acknowledge')
  @Roles(UserRole.SUPER_ADMIN, UserRole.REGIONAL_ADMIN, UserRole.FARM_OWNER)
  @ApiOperation({ summary: 'Acknowledge a recommendation' })
  async acknowledge(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: any,
  ) {
    return this.recommendationsService.acknowledge(id, user.id);
  }

  @Patch('recommendations/:id/dismiss')
  @Roles(UserRole.SUPER_ADMIN, UserRole.REGIONAL_ADMIN, UserRole.FARM_OWNER)
  @ApiOperation({ summary: 'Dismiss a recommendation' })
  async dismiss(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: any,
    @Body('reason') reason?: string,
  ) {
    return this.recommendationsService.dismiss(id, user.id, reason);
  }

  // --- Recommendation Rules ---

  @Get('recommendation-rules')
  @Roles(UserRole.SUPER_ADMIN, UserRole.REGIONAL_ADMIN)
  @ApiOperation({ summary: 'List all recommendation rules' })
  async findAllRules(@Query() query: PaginationDto) {
    return this.recommendationsService.findAllRules(query);
  }

  @Get('recommendation-rules/:id')
  @Roles(UserRole.SUPER_ADMIN, UserRole.REGIONAL_ADMIN)
  @ApiOperation({ summary: 'Get recommendation rule by ID' })
  async findOneRule(@Param('id', ParseUUIDPipe) id: string) {
    return this.recommendationsService.findOneRule(id);
  }

  @Post('recommendation-rules')
  @Roles(UserRole.SUPER_ADMIN)
  @ApiOperation({ summary: 'Create a recommendation rule' })
  async createRule(@Body() dto: any) {
    return this.recommendationsService.createRule(dto);
  }

  @Patch('recommendation-rules/:id')
  @Roles(UserRole.SUPER_ADMIN)
  @ApiOperation({ summary: 'Update a recommendation rule' })
  async updateRule(@Param('id', ParseUUIDPipe) id: string, @Body() dto: any) {
    return this.recommendationsService.updateRule(id, dto);
  }

  @Delete('recommendation-rules/:id')
  @Roles(UserRole.SUPER_ADMIN)
  @ApiOperation({ summary: 'Delete a recommendation rule' })
  async deleteRule(@Param('id', ParseUUIDPipe) id: string) {
    return this.recommendationsService.deleteRule(id);
  }
}
