import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DatabaseService } from '../../core/database/database.service';
import { PaginationDto, PaginatedResult } from '../../common/dto/pagination.dto';

@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);

  constructor(
    private readonly db: DatabaseService,
    private readonly config: ConfigService,
  ) {}

  async getPreferences(userId: string) {
    let preferences = await this.db.notificationPreference.findUnique({
      where: { userId },
    });

    if (!preferences) {
      // Create default preferences
      preferences = await this.db.notificationPreference.create({
        data: {
          userId,
          emailEnabled: true,
          telegramEnabled: false,
          smsEnabled: false,
          pushEnabled: true,
          alertSeverityFilter: ['HIGH', 'CRITICAL'],
          quietHoursStart: null,
          quietHoursEnd: null,
        },
      });
    }

    return preferences;
  }

  async updatePreferences(userId: string, dto: any) {
    return this.db.notificationPreference.upsert({
      where: { userId },
      update: {
        emailEnabled: dto.emailEnabled,
        telegramEnabled: dto.telegramEnabled,
        smsEnabled: dto.smsEnabled,
        pushEnabled: dto.pushEnabled,
        alertSeverityFilter: dto.alertSeverityFilter,
        quietHoursStart: dto.quietHoursStart,
        quietHoursEnd: dto.quietHoursEnd,
      },
      create: {
        userId,
        emailEnabled: dto.emailEnabled ?? true,
        telegramEnabled: dto.telegramEnabled ?? false,
        smsEnabled: dto.smsEnabled ?? false,
        pushEnabled: dto.pushEnabled ?? true,
        alertSeverityFilter: dto.alertSeverityFilter ?? ['HIGH', 'CRITICAL'],
        quietHoursStart: dto.quietHoursStart,
        quietHoursEnd: dto.quietHoursEnd,
      },
    });
  }

  async getHistory(userId: string, query: PaginationDto & { channel?: string; read?: boolean }) {
    const where: any = { userId };

    if (query.channel) {
      where.channel = query.channel;
    }

    if (query.read !== undefined) {
      where.readAt = query.read ? { not: null } : null;
    }

    const [notifications, total] = await Promise.all([
      this.db.notification.findMany({
        where,
        skip: query.skip,
        take: query.take,
        orderBy: { createdAt: 'desc' },
      }),
      this.db.notification.count({ where }),
    ]);

    return new PaginatedResult(notifications, total, query.page!, query.limit!);
  }

  async sendEmail(userId: string, subject: string, body: string) {
    this.logger.log(`Sending email to user ${userId}: ${subject}`);

    const user = await this.db.user.findUnique({
      where: { id: userId },
      select: { email: true },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    // Record notification
    await this.db.notification.create({
      data: {
        userId,
        channel: 'EMAIL',
        subject,
        body,
        recipient: user.email,
        status: 'SENT',
        sentAt: new Date(),
      },
    });

    // TODO: Integrate with actual email service (SendGrid, SMTP, etc.)
    return { success: true, channel: 'EMAIL' };
  }

  async sendTelegram(userId: string, message: string) {
    this.logger.log(`Sending Telegram to user ${userId}`);

    const user = await this.db.user.findUnique({
      where: { id: userId },
      select: { telegramChatId: true },
    });

    if (!user?.telegramChatId) {
      this.logger.warn(`User ${userId} has no Telegram chat ID configured`);
      return { success: false, reason: 'No Telegram chat ID' };
    }

    // Record notification
    await this.db.notification.create({
      data: {
        userId,
        channel: 'TELEGRAM',
        body: message,
        recipient: user.telegramChatId,
        status: 'SENT',
        sentAt: new Date(),
      },
    });

    // TODO: Integrate with Telegram Bot API
    return { success: true, channel: 'TELEGRAM' };
  }

  async sendSms(userId: string, message: string) {
    this.logger.log(`Sending SMS to user ${userId}`);

    const user = await this.db.user.findUnique({
      where: { id: userId },
      select: { phone: true },
    });

    if (!user?.phone) {
      this.logger.warn(`User ${userId} has no phone number configured`);
      return { success: false, reason: 'No phone number' };
    }

    // Record notification
    await this.db.notification.create({
      data: {
        userId,
        channel: 'SMS',
        body: message,
        recipient: user.phone,
        status: 'SENT',
        sentAt: new Date(),
      },
    });

    // TODO: Integrate with SMS provider (Eskiz, etc.)
    return { success: true, channel: 'SMS' };
  }
}
