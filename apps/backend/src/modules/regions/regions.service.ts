import { Injectable, NotFoundException } from '@nestjs/common';
import { DatabaseService } from '../../core/database/database.service';
import { PaginationDto, PaginatedResult } from '../../common/dto/pagination.dto';

@Injectable()
export class RegionsService {
  constructor(private readonly db: DatabaseService) {}

  async findAll(query: PaginationDto) {
    const where: any = {};

    if (query.search) {
      where.OR = [
        { nameUz: { contains: query.search, mode: 'insensitive' } },
        { nameRu: { contains: query.search, mode: 'insensitive' } },
        { nameEn: { contains: query.search, mode: 'insensitive' } },
      ];
    }

    const [regions, total] = await Promise.all([
      this.db.region.findMany({
        where,
        skip: query.skip,
        take: query.take,
        orderBy: query.orderBy,
        include: {
          _count: {
            select: { districts: true, users: true },
          },
        },
      }),
      this.db.region.count({ where }),
    ]);

    return new PaginatedResult(regions, total, query.page!, query.limit!);
  }

  async findOne(id: string) {
    const region = await this.db.region.findUnique({
      where: { id },
      include: {
        districts: true,
        _count: {
          select: { districts: true, users: true },
        },
      },
    });

    if (!region) {
      throw new NotFoundException('Region not found');
    }

    return region;
  }

  async create(dto: any) {
    return this.db.region.create({
      data: {
        nameUz: dto.nameUz,
        nameRu: dto.nameRu,
        nameEn: dto.nameEn,
        code: dto.code,
        boundary: dto.boundary,
      },
    });
  }

  async update(id: string, dto: any) {
    await this.findOne(id);

    return this.db.region.update({
      where: { id },
      data: dto,
    });
  }

  async remove(id: string) {
    await this.findOne(id);

    return this.db.region.delete({
      where: { id },
    });
  }

  async getStatistics(id: string) {
    await this.findOne(id);

    const [districtsCount, farmsCount, devicesCount, usersCount] = await Promise.all([
      this.db.district.count({ where: { regionId: id } }),
      this.db.farm.count({ where: { district: { regionId: id } } }),
      this.db.device.count({ where: { farm: { district: { regionId: id } } } }),
      this.db.user.count({ where: { regionId: id, deletedAt: null } }),
    ]);

    return {
      regionId: id,
      districts: districtsCount,
      farms: farmsCount,
      devices: devicesCount,
      users: usersCount,
    };
  }

  async findDistricts(regionId: string, query: PaginationDto) {
    await this.findOne(regionId);

    const where: any = { regionId };

    if (query.search) {
      where.OR = [
        { nameUz: { contains: query.search, mode: 'insensitive' } },
        { nameRu: { contains: query.search, mode: 'insensitive' } },
        { nameEn: { contains: query.search, mode: 'insensitive' } },
      ];
    }

    const [districts, total] = await Promise.all([
      this.db.district.findMany({
        where,
        skip: query.skip,
        take: query.take,
        orderBy: query.orderBy,
        include: {
          _count: {
            select: { farms: true, users: true },
          },
        },
      }),
      this.db.district.count({ where }),
    ]);

    return new PaginatedResult(districts, total, query.page!, query.limit!);
  }
}
