import {
  Controller,
  Get,
  Put,
  Query,
  Body,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { NotificationsService } from './notifications.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { PaginationDto } from '../../common/dto/pagination.dto';

@ApiTags('notifications')
@ApiBearerAuth()
@Controller('notifications')
@UseGuards(JwtAuthGuard, RolesGuard)
export class NotificationsController {
  constructor(private readonly notificationsService: NotificationsService) {}

  @Get('preferences')
  @ApiOperation({ summary: 'Get notification preferences for current user' })
  async getPreferences(@CurrentUser() user: any) {
    return this.notificationsService.getPreferences(user.id);
  }

  @Put('preferences')
  @ApiOperation({ summary: 'Update notification preferences' })
  async updatePreferences(@CurrentUser() user: any, @Body() dto: any) {
    return this.notificationsService.updatePreferences(user.id, dto);
  }

  @Get('history')
  @ApiOperation({ summary: 'Get notification history for current user' })
  @ApiQuery({ name: 'channel', required: false, enum: ['EMAIL', 'TELEGRAM', 'SMS', 'PUSH'] })
  @ApiQuery({ name: 'read', required: false })
  async getHistory(
    @CurrentUser() user: any,
    @Query() query: PaginationDto,
    @Query('channel') channel?: string,
    @Query('read') read?: string,
  ) {
    return this.notificationsService.getHistory(user.id, {
      ...query,
      channel,
      read: read === 'true' ? true : read === 'false' ? false : undefined,
    });
  }
}
