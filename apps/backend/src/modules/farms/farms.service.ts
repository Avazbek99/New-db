import { Injectable, NotFoundException } from '@nestjs/common';
import { DatabaseService } from '../../core/database/database.service';
import { PaginationDto, PaginatedResult } from '../../common/dto/pagination.dto';

@Injectable()
export class FarmsService {
  constructor(private readonly db: DatabaseService) {}

  async findAll(query: PaginationDto & { districtId?: string; ownerId?: string }) {
    const where: any = { deletedAt: null };

    if (query.districtId) {
      where.districtId = query.districtId;
    }

    if (query.ownerId) {
      where.ownerId = query.ownerId;
    }

    if (query.search) {
      where.OR = [
        { name: { contains: query.search, mode: 'insensitive' } },
        { cadastralNumber: { contains: query.search, mode: 'insensitive' } },
      ];
    }

    const [farms, total] = await Promise.all([
      this.db.farm.findMany({
        where,
        skip: query.skip,
        take: query.take,
        orderBy: query.orderBy,
        include: {
          district: {
            select: { id: true, nameUz: true, nameRu: true, nameEn: true },
          },
          owner: {
            select: { id: true, firstName: true, lastName: true, email: true },
          },
          _count: {
            select: { devices: true, fields: true },
          },
        },
      }),
      this.db.farm.count({ where }),
    ]);

    return new PaginatedResult(farms, total, query.page!, query.limit!);
  }

  async findOne(id: string) {
    const farm = await this.db.farm.findUnique({
      where: { id },
      include: {
        district: {
          include: { region: true },
        },
        owner: {
          select: { id: true, firstName: true, lastName: true, email: true, phone: true },
        },
        fields: true,
        devices: {
          select: { id: true, serialNumber: true, status: true, protocol: true },
        },
        _count: {
          select: { devices: true, fields: true },
        },
      },
    });

    if (!farm) {
      throw new NotFoundException('Farm not found');
    }

    return farm;
  }

  async create(dto: any) {
    return this.db.farm.create({
      data: {
        name: dto.name,
        cadastralNumber: dto.cadastralNumber,
        totalArea: dto.totalArea,
        irrigatedArea: dto.irrigatedArea,
        cropTypes: dto.cropTypes,
        soilType: dto.soilType,
        waterSource: dto.waterSource,
        location: dto.location,
        boundary: dto.boundary,
        ownerId: dto.ownerId,
        districtId: dto.districtId,
      },
      include: {
        district: true,
        owner: {
          select: { id: true, firstName: true, lastName: true },
        },
      },
    });
  }

  async update(id: string, dto: any) {
    await this.findOne(id);

    return this.db.farm.update({
      where: { id },
      data: dto,
      include: {
        district: true,
        owner: {
          select: { id: true, firstName: true, lastName: true },
        },
      },
    });
  }

  async softDelete(id: string) {
    await this.findOne(id);

    return this.db.farm.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
  }

  async getDevices(farmId: string, query: PaginationDto) {
    await this.findOne(farmId);

    const where: any = { farmId };

    if (query.search) {
      where.OR = [
        { serialNumber: { contains: query.search, mode: 'insensitive' } },
        { name: { contains: query.search, mode: 'insensitive' } },
      ];
    }

    const [devices, total] = await Promise.all([
      this.db.device.findMany({
        where,
        skip: query.skip,
        take: query.take,
        orderBy: query.orderBy,
        include: {
          _count: { select: { sensors: true } },
        },
      }),
      this.db.device.count({ where }),
    ]);

    return new PaginatedResult(devices, total, query.page!, query.limit!);
  }

  async getFields(farmId: string) {
    await this.findOne(farmId);

    return this.db.field.findMany({
      where: { farmId },
      orderBy: { name: 'asc' },
    });
  }

  async getStatistics(farmId: string) {
    await this.findOne(farmId);

    const [devicesCount, sensorsCount, activeAlerts, fieldsCount] = await Promise.all([
      this.db.device.count({ where: { farmId } }),
      this.db.sensor.count({ where: { device: { farmId } } }),
      this.db.alert.count({ where: { device: { farmId }, status: 'ACTIVE' } }),
      this.db.field.count({ where: { farmId } }),
    ]);

    return {
      farmId,
      devices: devicesCount,
      sensors: sensorsCount,
      activeAlerts,
      fields: fieldsCount,
    };
  }
}
