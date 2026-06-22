import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { Response } from 'express';
import { DatabaseService } from '../../core/database/database.service';
import { PaginationDto, PaginatedResult } from '../../common/dto/pagination.dto';

@Injectable()
export class ReportsService {
  constructor(
    private readonly db: DatabaseService,
    @InjectQueue('reports') private readonly reportsQueue: Queue,
  ) {}

  async findAll(query: PaginationDto & { type?: string; status?: string }) {
    const where: any = {};

    if (query.type) {
      where.type = query.type;
    }

    if (query.status) {
      where.status = query.status;
    }

    if (query.search) {
      where.OR = [
        { name: { contains: query.search, mode: 'insensitive' } },
      ];
    }

    const [reports, total] = await Promise.all([
      this.db.report.findMany({
        where,
        skip: query.skip,
        take: query.take,
        orderBy: query.orderBy,
        include: {
          createdBy: {
            select: { id: true, firstName: true, lastName: true },
          },
        },
      }),
      this.db.report.count({ where }),
    ]);

    return new PaginatedResult(reports, total, query.page!, query.limit!);
  }

  async create(dto: any, userId: string) {
    const report = await this.db.report.create({
      data: {
        name: dto.name,
        type: dto.type,
        format: dto.format || 'PDF',
        parameters: dto.parameters,
        status: 'QUEUED',
        createdById: userId,
        farmId: dto.farmId,
        regionId: dto.regionId,
        dateFrom: dto.dateFrom ? new Date(dto.dateFrom) : undefined,
        dateTo: dto.dateTo ? new Date(dto.dateTo) : undefined,
      },
    });

    // Queue generation job
    await this.reportsQueue.add('generate-report', {
      reportId: report.id,
      type: report.type,
      format: report.format,
      parameters: report.parameters,
    });

    return report;
  }

  async findOne(id: string) {
    const report = await this.db.report.findUnique({
      where: { id },
      include: {
        createdBy: {
          select: { id: true, firstName: true, lastName: true },
        },
      },
    });

    if (!report) {
      throw new NotFoundException('Report not found');
    }

    return report;
  }

  async download(id: string, res: Response) {
    const report = await this.findOne(id);

    if (report.status !== 'COMPLETED') {
      throw new BadRequestException('Report is not ready for download');
    }

    if (!report.filePath) {
      throw new NotFoundException('Report file not found');
    }

    const contentType = report.format === 'PDF'
      ? 'application/pdf'
      : report.format === 'XLSX'
        ? 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
        : 'text/csv';

    res.setHeader('Content-Type', contentType);
    res.setHeader('Content-Disposition', `attachment; filename="${report.name}.${report.format.toLowerCase()}"`);

    // In production, stream from S3/MinIO
    // For now, return the file path info
    return { filePath: report.filePath, format: report.format };
  }

  async delete(id: string) {
    await this.findOne(id);

    return this.db.report.delete({
      where: { id },
    });
  }
}
