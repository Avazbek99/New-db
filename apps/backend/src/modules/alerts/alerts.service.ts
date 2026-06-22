import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { DatabaseService } from '../../core/database/database.service';
import { PaginationDto, PaginatedResult } from '../../common/dto/pagination.dto';

@Injectable()
export class AlertsService {
  constructor(
    private readonly db: DatabaseService,
    @InjectQueue('notifications') private readonly notificationsQueue: Queue,
  ) {}

  async findAll(query: PaginationDto & { status?: string; severity?: string; farmId?: string; deviceId?: string }) {
    const where: any = {};

    if (query.status) {
      where.status = query.status;
    }

    if (query.severity) {
      where.severity = query.severity;
    }

    if (query.farmId) {
      where.device = { farmId: query.farmId };
    }

    if (query.deviceId) {
      where.deviceId = query.deviceId;
    }

    if (query.search) {
      where.OR = [
        { title: { contains: query.search, mode: 'insensitive' } },
        { message: { contains: query.search, mode: 'insensitive' } },
      ];
    }

    const [alerts, total] = await Promise.all([
      this.db.alert.findMany({
        where,
        skip: query.skip,
        take: query.take,
        orderBy: query.orderBy || { createdAt: 'desc' },
        include: {
          device: {
            select: { id: true, serialNumber: true, name: true, farm: { select: { id: true, name: true } } },
          },
          acknowledgedBy: {
            select: { id: true, firstName: true, lastName: true },
          },
          resolvedBy: {
            select: { id: true, firstName: true, lastName: true },
          },
        },
      }),
      this.db.alert.count({ where }),
    ]);

    return new PaginatedResult(alerts, total, query.page!, query.limit!);
  }

  async findOne(id: string) {
    const alert = await this.db.alert.findUnique({
      where: { id },
      include: {
        device: {
          select: {
            id: true,
            serialNumber: true,
            name: true,
            farm: { select: { id: true, name: true } },
          },
        },
        sensor: {
          select: { id: true, name: true, type: true },
        },
        acknowledgedBy: {
          select: { id: true, firstName: true, lastName: true },
        },
        resolvedBy: {
          select: { id: true, firstName: true, lastName: true },
        },
      },
    });

    if (!alert) {
      throw new NotFoundException('Alert not found');
    }

    return alert;
  }

  async acknowledge(id: string, userId: string) {
    const alert = await this.findOne(id);

    if (alert.status !== 'ACTIVE') {
      throw new BadRequestException('Only active alerts can be acknowledged');
    }

    return this.db.alert.update({
      where: { id },
      data: {
        status: 'ACKNOWLEDGED',
        acknowledgedById: userId,
        acknowledgedAt: new Date(),
      },
    });
  }

  async resolve(id: string, userId: string, resolution?: string) {
    const alert = await this.findOne(id);

    if (alert.status === 'RESOLVED') {
      throw new BadRequestException('Alert is already resolved');
    }

    return this.db.alert.update({
      where: { id },
      data: {
        status: 'RESOLVED',
        resolvedById: userId,
        resolvedAt: new Date(),
        resolution,
      },
    });
  }

  async getSummary() {
    const [active, acknowledged, resolved, critical, high, medium, low] = await Promise.all([
      this.db.alert.count({ where: { status: 'ACTIVE' } }),
      this.db.alert.count({ where: { status: 'ACKNOWLEDGED' } }),
      this.db.alert.count({ where: { status: 'RESOLVED' } }),
      this.db.alert.count({ where: { severity: 'CRITICAL', status: 'ACTIVE' } }),
      this.db.alert.count({ where: { severity: 'HIGH', status: 'ACTIVE' } }),
      this.db.alert.count({ where: { severity: 'MEDIUM', status: 'ACTIVE' } }),
      this.db.alert.count({ where: { severity: 'LOW', status: 'ACTIVE' } }),
    ]);

    return {
      byStatus: { active, acknowledged, resolved },
      bySeverity: { critical, high, medium, low },
      total: active + acknowledged + resolved,
    };
  }

  async createManual(dto: any, userId: string) {
    const alert = await this.db.alert.create({
      data: {
        title: dto.title,
        message: dto.message,
        severity: dto.severity,
        type: 'MANUAL',
        status: 'ACTIVE',
        deviceId: dto.deviceId,
        sensorId: dto.sensorId,
        createdById: userId,
      },
    });

    // Queue notification
    await this.notificationsQueue.add('send-alert-notification', {
      alertId: alert.id,
      severity: alert.severity,
      title: alert.title,
      message: alert.message,
    });

    return alert;
  }

  async processThresholdAlert(sensorId: string, value: number, threshold: { min?: number; max?: number }) {
    const sensor = await this.db.sensor.findUnique({
      where: { id: sensorId },
      include: { device: { select: { id: true, farmId: true } } },
    });

    if (!sensor) return;

    let title: string;
    let message: string;
    let severity: string;

    if (threshold.max && value > threshold.max) {
      title = `High ${sensor.type} reading`;
      message = `${sensor.name} reading ${value} exceeds maximum threshold ${threshold.max}`;
      severity = value > threshold.max * 1.5 ? 'CRITICAL' : 'HIGH';
    } else if (threshold.min && value < threshold.min) {
      title = `Low ${sensor.type} reading`;
      message = `${sensor.name} reading ${value} is below minimum threshold ${threshold.min}`;
      severity = value < threshold.min * 0.5 ? 'CRITICAL' : 'HIGH';
    } else {
      return;
    }

    const alert = await this.db.alert.create({
      data: {
        title,
        message,
        severity,
        type: 'THRESHOLD',
        status: 'ACTIVE',
        deviceId: sensor.device.id,
        sensorId: sensor.id,
        triggerValue: value,
      },
    });

    await this.notificationsQueue.add('send-alert-notification', {
      alertId: alert.id,
      severity,
      title,
      message,
    });

    return alert;
  }
}
