import { Injectable, NotFoundException } from '@nestjs/common';
import { DatabaseService } from '../../core/database/database.service';
import { PaginationDto, PaginatedResult } from '../../common/dto/pagination.dto';

@Injectable()
export class RecommendationsService {
  constructor(private readonly db: DatabaseService) {}

  // --- Recommendations ---

  async findAll(query: PaginationDto & { farmId?: string; type?: string; status?: string }) {
    const where: any = {};

    if (query.farmId) {
      where.farmId = query.farmId;
    }

    if (query.type) {
      where.type = query.type;
    }

    if (query.status) {
      where.status = query.status;
    }

    if (query.search) {
      where.OR = [
        { title: { contains: query.search, mode: 'insensitive' } },
        { description: { contains: query.search, mode: 'insensitive' } },
      ];
    }

    const [recommendations, total] = await Promise.all([
      this.db.recommendation.findMany({
        where,
        skip: query.skip,
        take: query.take,
        orderBy: query.orderBy,
        include: {
          farm: {
            select: { id: true, name: true },
          },
          rule: {
            select: { id: true, name: true, type: true },
          },
        },
      }),
      this.db.recommendation.count({ where }),
    ]);

    return new PaginatedResult(recommendations, total, query.page!, query.limit!);
  }

  async findOne(id: string) {
    const recommendation = await this.db.recommendation.findUnique({
      where: { id },
      include: {
        farm: {
          select: { id: true, name: true, district: true },
        },
        rule: true,
      },
    });

    if (!recommendation) {
      throw new NotFoundException('Recommendation not found');
    }

    return recommendation;
  }

  async create(dto: any) {
    return this.db.recommendation.create({
      data: {
        title: dto.title,
        description: dto.description,
        type: dto.type,
        priority: dto.priority,
        farmId: dto.farmId,
        ruleId: dto.ruleId,
        parameters: dto.parameters,
        validFrom: dto.validFrom ? new Date(dto.validFrom) : undefined,
        validUntil: dto.validUntil ? new Date(dto.validUntil) : undefined,
        status: 'PENDING',
      },
    });
  }

  async acknowledge(id: string, userId: string) {
    await this.findOne(id);

    return this.db.recommendation.update({
      where: { id },
      data: {
        status: 'ACKNOWLEDGED',
        acknowledgedById: userId,
        acknowledgedAt: new Date(),
      },
    });
  }

  async dismiss(id: string, userId: string, reason?: string) {
    await this.findOne(id);

    return this.db.recommendation.update({
      where: { id },
      data: {
        status: 'DISMISSED',
        dismissedById: userId,
        dismissedAt: new Date(),
        dismissalReason: reason,
      },
    });
  }

  // --- Recommendation Rules ---

  async findAllRules(query: PaginationDto) {
    const where: any = {};

    if (query.search) {
      where.OR = [
        { name: { contains: query.search, mode: 'insensitive' } },
        { description: { contains: query.search, mode: 'insensitive' } },
      ];
    }

    const [rules, total] = await Promise.all([
      this.db.recommendationRule.findMany({
        where,
        skip: query.skip,
        take: query.take,
        orderBy: query.orderBy,
      }),
      this.db.recommendationRule.count({ where }),
    ]);

    return new PaginatedResult(rules, total, query.page!, query.limit!);
  }

  async findOneRule(id: string) {
    const rule = await this.db.recommendationRule.findUnique({
      where: { id },
    });

    if (!rule) {
      throw new NotFoundException('Recommendation rule not found');
    }

    return rule;
  }

  async createRule(dto: any) {
    return this.db.recommendationRule.create({
      data: {
        name: dto.name,
        description: dto.description,
        type: dto.type,
        conditions: dto.conditions,
        actions: dto.actions,
        priority: dto.priority,
        isActive: dto.isActive ?? true,
      },
    });
  }

  async updateRule(id: string, dto: any) {
    await this.findOneRule(id);

    return this.db.recommendationRule.update({
      where: { id },
      data: dto,
    });
  }

  async deleteRule(id: string) {
    await this.findOneRule(id);

    return this.db.recommendationRule.delete({
      where: { id },
    });
  }
}
