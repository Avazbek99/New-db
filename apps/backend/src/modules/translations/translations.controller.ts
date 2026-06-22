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
import { TranslationsService } from './translations.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { Public } from '../../common/decorators/public.decorator';
import { UserRole } from '@dbagro/shared';

@ApiTags('translations')
@Controller('translations')
export class TranslationsController {
  constructor(private readonly translationsService: TranslationsService) {}

  @Get(':namespace')
  @Public()
  @ApiOperation({ summary: 'Get translations by namespace' })
  @ApiQuery({ name: 'locale', required: false, enum: ['uz', 'ru', 'en'] })
  async getByNamespace(
    @Param('namespace') namespace: string,
    @Query('locale') locale?: string,
  ) {
    return this.translationsService.getByNamespace(namespace, locale || 'uz');
  }

  @Post('bulk')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.SUPER_ADMIN)
  @ApiOperation({ summary: 'Bulk upsert translations' })
  async bulkUpsert(@Body() dto: any) {
    return this.translationsService.bulkUpsert(dto);
  }

  @Patch(':id')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.SUPER_ADMIN)
  @ApiOperation({ summary: 'Update a single translation' })
  async update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: any) {
    return this.translationsService.update(id, dto);
  }

  @Get('export/:locale')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.SUPER_ADMIN)
  @ApiOperation({ summary: 'Export all translations for a locale' })
  async exportLocale(@Param('locale') locale: string) {
    return this.translationsService.exportLocale(locale);
  }
}
