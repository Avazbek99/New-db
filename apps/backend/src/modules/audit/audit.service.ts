import { Injectable, Logger } from '@nestjs/common';
import { DatabaseService } from '../../core/database/database.service';
import { PaginationDto, PaginatedResult } from '../../common/dto/pagination.dto';

export interface CreateAuditLogDto {
  userId?: string;
  userEmail?: string;
  role?: string;
  action: string;
  resourceType: string;
  resourceId?: string;
  ipAddress?: string;
  userAgent?: string;
  requestId?: string;
  beforeData?: any;
  afterData?: any;
  metadata?: any;
}

@Injectable()
export class AuditService {
  private readonly logger = new Logger(AuditService.name);

  constructor(private readonly db: DatabaseService) {}

  /**
   * Create an audit log entry
   * This is the primary method called by the AuditInterceptor and services
   */
  async create(dto: CreateAuditLogDto): Promise<void> {
    try {
      await this.db.auditLog.create({
        data: {
          userId: dto.userId,
          userEmail: dto.userEmail,
          role: dto.role,
          action: dto.action,
          resourceType: dto.resourceType,
          resourceId: dto.resourceId,
          ipAddress: dto.ipAddress,
          userAgent: dto.userAgent,
          requestId: dto.requestId,
          beforeData: dto.beforeData,
          afterData: dto.afterData,
          metadata: dto.metadata,
        },
      });
    } catch (error) {
      // Audit log failures should never crash the app
      this.logger.error(`Failed to create audit log: ${error.message}`, error.stack);
    }
  }

  /**
   * Log authentication events
   */
  async logAuthEvent(
    action: 'login' | 'login_failed' | 'logout' | 'register' | 'password_reset' | 'password_change' | 'token_refresh',
    userId: string | undefined,
    email: string,
    ipAddress?: string,
    userAgent?: string,
    metadata?: any,
  ): Promise<void> {
    await this.create({
      userId,
      userEmail: email,
      action: `auth.${action}`,
      resourceType: 'auth',
      resourceId: userId,
      ipAddress,
      userAgent,
      metadata,
    });
  }

  /**
   * Log resource CRUD events
   */
  async logResourceEvent(
    action: 'create' | 'update' | 'delete' | 'read',
    resourceType: string,
    resourceId: string,
    userId: string,
    userEmail: string,
    options?: {
      beforeData?: any;
      afterData?: any;
      ipAddress?: string;
      metadata?: any;
    },
  ): Promise<void> {
    await this.create({
      userId,
      userEmail,
      action: `${resourceType}.${action}`,
      resourceType,
      resourceId,
      ipAddress: options?.ipAddress,
      beforeData: options?.beforeData,
      afterData: options?.afterData,
      metadata: options?.metadata,
    });
  }

  /**
   * Query audit logs with filtering and pagination
   */
  async findAll(
    query: PaginationDto & {
      userId?: string;
      action?: string;
      resourceType?: string;
      from?: string;
      to?: string;
    },
  ) {
    const where: any = {};

    if (query.userId) {
      where.userId = query.userId;
    }
    if (query.action) {
      where.action = { contains: query.action };
    }
    if (query.resourceType) {
      where.resourceType = query.resourceType;
    }
    if (query.from || query.to) {
      where.time = {};
      if (query.from) where.time.gte = new Date(query.from);
      if (query.to) where.time.lte = new Date(query.to);
    }
    if (query.search) {
      where.OR = [
        { userEmail: { contains: query.search, mode: 'insensitive' } },
        { action: { contains: query.search, mode: 'insensitive' } },
        { resourceId: { contains: query.search } },
      ];
    }

    const [logs, total] = await Promise.all([
      this.db.auditLog.findMany({
        where,
        skip: query.skip,
        take: query.take,
        orderBy: { time: 'desc' },
      }),
      this.db.auditLog.count({ where }),
    ]);

    return new PaginatedResult(logs, total, query.page!, query.limit!);
  }

  /**
   * Get a single audit log entry
   */
  async findOne(id: bigint, time: Date) {
    return this.db.auditLog.findUnique({
      where: { id_time: { id, time } },
    });
  }
}
