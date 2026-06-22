import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { Job } from 'bullmq';
import { NotificationsService } from './notifications.service';
import { DatabaseService } from '../../core/database/database.service';

@Processor('notifications')
export class NotificationsProcessor extends WorkerHost {
  private readonly logger = new Logger(NotificationsProcessor.name);

  constructor(
    private readonly notificationsService: NotificationsService,
    private readonly db: DatabaseService,
  ) {
    super();
  }

  async process(job: Job): Promise<any> {
    this.logger.log(`Processing notification job: ${job.name} [${job.id}]`);

    switch (job.name) {
      case 'send-alert-notification':
        return this.handleAlertNotification(job.data);
      case 'send-email':
        return this.handleEmailNotification(job.data);
      case 'send-telegram':
        return this.handleTelegramNotification(job.data);
      case 'send-sms':
        return this.handleSmsNotification(job.data);
      default:
        this.logger.warn(`Unknown job type: ${job.name}`);
    }
  }

  private async handleAlertNotification(data: {
    alertId: string;
    severity: string;
    title: string;
    message: string;
  }) {
    this.logger.log(`Sending alert notification for alert ${data.alertId}`);

    // Find alert and related farm
    const alert = await this.db.alert.findUnique({
      where: { id: data.alertId },
      include: {
        device: {
          include: {
            farm: {
              include: {
                owner: { select: { id: true } },
              },
            },
          },
        },
      },
    });

    if (!alert) {
      this.logger.warn(`Alert ${data.alertId} not found`);
      return;
    }

    // Get users who should be notified (farm owner + admins)
    const usersToNotify: string[] = [];

    if (alert.device?.farm?.owner?.id) {
      usersToNotify.push(alert.device.farm.owner.id);
    }

    // Get regional admins for the farm's region
    if (alert.device?.farm?.districtId) {
      const district = await this.db.district.findUnique({
        where: { id: alert.device.farm.districtId },
        select: { regionId: true },
      });

      if (district) {
        const admins = await this.db.user.findMany({
          where: {
            regionId: district.regionId,
            roles: { some: { role: { name: 'REGIONAL_ADMIN' } } },
            deletedAt: null,
          },
          select: { id: true },
        });
        usersToNotify.push(...admins.map((a) => a.id));
      }
    }

    // Send notifications based on user preferences
    for (const userId of [...new Set(usersToNotify)]) {
      const preferences = await this.notificationsService.getPreferences(userId);

      if (!preferences.alertSeverityFilter?.includes(data.severity)) {
        continue;
      }

      if (preferences.emailEnabled) {
        await this.notificationsService.sendEmail(
          userId,
          `[${data.severity}] ${data.title}`,
          data.message,
        );
      }

      if (preferences.telegramEnabled) {
        await this.notificationsService.sendTelegram(
          userId,
          `⚠️ [${data.severity}] ${data.title}\n${data.message}`,
        );
      }

      if (preferences.smsEnabled && (data.severity === 'CRITICAL' || data.severity === 'HIGH')) {
        await this.notificationsService.sendSms(
          userId,
          `[${data.severity}] ${data.title}: ${data.message}`,
        );
      }
    }
  }

  private async handleEmailNotification(data: { userId: string; subject: string; body: string }) {
    await this.notificationsService.sendEmail(data.userId, data.subject, data.body);
  }

  private async handleTelegramNotification(data: { userId: string; message: string }) {
    await this.notificationsService.sendTelegram(data.userId, data.message);
  }

  private async handleSmsNotification(data: { userId: string; message: string }) {
    await this.notificationsService.sendSms(data.userId, data.message);
  }
}
