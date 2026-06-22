import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { DatabaseService } from '../../core/database/database.service';
import { PaginationDto, PaginatedResult } from '../../common/dto/pagination.dto';

@Injectable()
export class DevicesService {
  constructor(private readonly db: DatabaseService) {}

  async findAll(query: PaginationDto & { farmId?: string; status?: string; protocol?: string }) {
    const where: any = {};

    if (query.farmId) {
      where.farmId = query.farmId;
    }

    if (query.status) {
      where.status = query.status;
    }

    if (query.protocol) {
      where.protocol = query.protocol;
    }

    if (query.search) {
      where.OR = [
        { serialNumber: { contains: query.search, mode: 'insensitive' } },
        { name: { contains: query.search, mode: 'insensitive' } },
        { model: { contains: query.search, mode: 'insensitive' } },
      ];
    }

    const [devices, total] = await Promise.all([
      this.db.device.findMany({
        where,
        skip: query.skip,
        take: query.take,
        orderBy: query.orderBy,
        include: {
          farm: {
            select: { id: true, name: true },
          },
          _count: {
            select: { sensors: true },
          },
        },
      }),
      this.db.device.count({ where }),
    ]);

    return new PaginatedResult(devices, total, query.page!, query.limit!);
  }

  async findOne(id: string) {
    const device = await this.db.device.findUnique({
      where: { id },
      include: {
        farm: {
          select: { id: true, name: true, district: { select: { id: true, nameUz: true, region: true } } },
        },
        sensors: true,
      },
    });

    if (!device) {
      throw new NotFoundException('Device not found');
    }

    return device;
  }

  async create(dto: any) {
    return this.db.device.create({
      data: {
        serialNumber: dto.serialNumber,
        name: dto.name,
        model: dto.model,
        manufacturer: dto.manufacturer,
        protocol: dto.protocol,
        firmwareVersion: dto.firmwareVersion,
        location: dto.location,
        installationDate: dto.installationDate ? new Date(dto.installationDate) : undefined,
        farmId: dto.farmId,
        fieldId: dto.fieldId,
        status: 'INACTIVE',
      },
      include: {
        farm: { select: { id: true, name: true } },
      },
    });
  }

  async update(id: string, dto: any) {
    await this.findOne(id);

    return this.db.device.update({
      where: { id },
      data: dto,
      include: {
        farm: { select: { id: true, name: true } },
      },
    });
  }

  async remove(id: string) {
    await this.findOne(id);

    return this.db.device.update({
      where: { id },
      data: { status: 'DECOMMISSIONED' },
    });
  }

  async activate(id: string) {
    const device = await this.findOne(id);

    if (device.status === 'ACTIVE') {
      throw new BadRequestException('Device is already active');
    }

    return this.db.device.update({
      where: { id },
      data: {
        status: 'ACTIVE',
        activatedAt: new Date(),
      },
    });
  }

  async getSensors(id: string) {
    await this.findOne(id);

    return this.db.sensor.findMany({
      where: { deviceId: id },
      orderBy: { type: 'asc' },
    });
  }

  async getStatus(id: string) {
    const device = await this.db.device.findUnique({
      where: { id },
      select: {
        id: true,
        status: true,
        lastSeenAt: true,
        batteryLevel: true,
        signalStrength: true,
        firmwareVersion: true,
      },
    });

    if (!device) {
      throw new NotFoundException('Device not found');
    }

    return device;
  }

  async getSummary() {
    const [total, active, inactive, offline, decommissioned] = await Promise.all([
      this.db.device.count(),
      this.db.device.count({ where: { status: 'ACTIVE' } }),
      this.db.device.count({ where: { status: 'INACTIVE' } }),
      this.db.device.count({ where: { status: 'OFFLINE' } }),
      this.db.device.count({ where: { status: 'DECOMMISSIONED' } }),
    ]);

    return {
      total,
      active,
      inactive,
      offline,
      decommissioned,
    };
  }
}
