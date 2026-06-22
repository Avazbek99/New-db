import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { DatabaseService } from '../../core/database/database.service';
import { PaginationDto, PaginatedResult } from '../../common/dto/pagination.dto';

@Injectable()
export class IrrigationService {
  constructor(private readonly db: DatabaseService) {}

  async findAll(query: PaginationDto & { farmId?: string; status?: string }) {
    const where: any = {};

    if (query.farmId) {
      where.farmId = query.farmId;
    }

    if (query.status) {
      where.status = query.status;
    }

    if (query.search) {
      where.OR = [
        { name: { contains: query.search, mode: 'insensitive' } },
        { description: { contains: query.search, mode: 'insensitive' } },
      ];
    }

    const [plans, total] = await Promise.all([
      this.db.irrigationPlan.findMany({
        where,
        skip: query.skip,
        take: query.take,
        orderBy: query.orderBy,
        include: {
          farm: {
            select: { id: true, name: true },
          },
          createdBy: {
            select: { id: true, firstName: true, lastName: true },
          },
          approvedBy: {
            select: { id: true, firstName: true, lastName: true },
          },
        },
      }),
      this.db.irrigationPlan.count({ where }),
    ]);

    return new PaginatedResult(plans, total, query.page!, query.limit!);
  }

  async findOne(id: string) {
    const plan = await this.db.irrigationPlan.findUnique({
      where: { id },
      include: {
        farm: {
          select: { id: true, name: true, totalArea: true, irrigatedArea: true, waterSource: true },
        },
        field: true,
        createdBy: {
          select: { id: true, firstName: true, lastName: true },
        },
        approvedBy: {
          select: { id: true, firstName: true, lastName: true },
        },
      },
    });

    if (!plan) {
      throw new NotFoundException('Irrigation plan not found');
    }

    return plan;
  }

  async create(dto: any, userId: string) {
    return this.db.irrigationPlan.create({
      data: {
        name: dto.name,
        description: dto.description,
        farmId: dto.farmId,
        fieldId: dto.fieldId,
        waterVolume: dto.waterVolume,
        duration: dto.duration,
        frequency: dto.frequency,
        startDate: dto.startDate ? new Date(dto.startDate) : undefined,
        endDate: dto.endDate ? new Date(dto.endDate) : undefined,
        schedule: dto.schedule,
        method: dto.method,
        status: 'DRAFT',
        createdById: userId,
      },
      include: {
        farm: { select: { id: true, name: true } },
      },
    });
  }

  async update(id: string, dto: any) {
    const plan = await this.findOne(id);

    if (plan.status === 'APPROVED') {
      throw new BadRequestException('Cannot modify an approved plan');
    }

    return this.db.irrigationPlan.update({
      where: { id },
      data: {
        name: dto.name,
        description: dto.description,
        waterVolume: dto.waterVolume,
        duration: dto.duration,
        frequency: dto.frequency,
        startDate: dto.startDate ? new Date(dto.startDate) : undefined,
        endDate: dto.endDate ? new Date(dto.endDate) : undefined,
        schedule: dto.schedule,
        method: dto.method,
        status: 'DRAFT',
      },
    });
  }

  async approve(id: string, userId: string) {
    const plan = await this.findOne(id);

    if (plan.status === 'APPROVED') {
      throw new BadRequestException('Plan is already approved');
    }

    if (plan.status !== 'DRAFT' && plan.status !== 'PENDING') {
      throw new BadRequestException('Only draft or pending plans can be approved');
    }

    return this.db.irrigationPlan.update({
      where: { id },
      data: {
        status: 'APPROVED',
        approvedById: userId,
        approvedAt: new Date(),
      },
    });
  }

  async delete(id: string) {
    const plan = await this.findOne(id);

    if (plan.status === 'ACTIVE') {
      throw new BadRequestException('Cannot delete an active plan');
    }

    return this.db.irrigationPlan.delete({
      where: { id },
    });
  }
}
