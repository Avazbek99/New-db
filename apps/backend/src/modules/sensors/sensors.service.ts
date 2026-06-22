import { Injectable, NotFoundException } from '@nestjs/common';
import { DatabaseService } from '../../core/database/database.service';
import { PaginationDto, PaginatedResult } from '../../common/dto/pagination.dto';
import { DateRangeDto } from '../../common/dto/date-range.dto';

@Injectable()
export class SensorsService {
  constructor(private readonly db: DatabaseService) {}

  async findAll(query: PaginationDto & { deviceId?: string; type?: string }) {
    const where: any = {};

    if (query.deviceId) {
      where.deviceId = query.deviceId;
    }

    if (query.type) {
      where.type = query.type;
    }

    if (query.search) {
      where.OR = [
        { name: { contains: query.search, mode: 'insensitive' } },
        { type: { contains: query.search, mode: 'insensitive' } },
      ];
    }

    const [sensors, total] = await Promise.all([
      this.db.sensor.findMany({
        where,
        skip: query.skip,
        take: query.take,
        orderBy: query.orderBy,
        include: {
          device: {
            select: { id: true, serialNumber: true, name: true, farmId: true },
          },
        },
      }),
      this.db.sensor.count({ where }),
    ]);

    return new PaginatedResult(sensors, total, query.page!, query.limit!);
  }

  async findOne(id: string) {
    const sensor = await this.db.sensor.findUnique({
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
      },
    });

    if (!sensor) {
      throw new NotFoundException('Sensor not found');
    }

    return sensor;
  }

  async update(id: string, dto: any) {
    await this.findOne(id);

    return this.db.sensor.update({
      where: { id },
      data: {
        name: dto.name,
        unit: dto.unit,
        minThreshold: dto.minThreshold,
        maxThreshold: dto.maxThreshold,
        calibrationOffset: dto.calibrationOffset,
        isActive: dto.isActive,
      },
    });
  }

  async getReadings(id: string, dateRange: DateRangeDto, pagination: PaginationDto) {
    await this.findOne(id);

    const where: any = { sensorId: id };

    if (dateRange.from || dateRange.to) {
      where.timestamp = {};
      if (dateRange.from) {
        where.timestamp.gte = new Date(dateRange.from);
      }
      if (dateRange.to) {
        where.timestamp.lte = new Date(dateRange.to);
      }
    }

    const [readings, total] = await Promise.all([
      this.db.sensorReading.findMany({
        where,
        skip: pagination.skip,
        take: pagination.take,
        orderBy: { timestamp: 'desc' },
      }),
      this.db.sensorReading.count({ where }),
    ]);

    return new PaginatedResult(readings, total, pagination.page!, pagination.limit!);
  }

  async getLatest(id: string) {
    await this.findOne(id);

    const reading = await this.db.sensorReading.findFirst({
      where: { sensorId: id },
      orderBy: { timestamp: 'desc' },
    });

    return reading;
  }

  async getAggregated(id: string, dateRange: DateRangeDto, interval: string) {
    await this.findOne(id);

    const from = dateRange.from ? new Date(dateRange.from) : new Date(Date.now() - 24 * 60 * 60 * 1000);
    const to = dateRange.to ? new Date(dateRange.to) : new Date();

    // Use raw query for time-bucket aggregation
    const result = await this.db.$queryRaw`
      SELECT 
        date_trunc(${interval}, timestamp) as bucket,
        AVG(value) as avg_value,
        MIN(value) as min_value,
        MAX(value) as max_value,
        COUNT(*) as reading_count
      FROM sensor_readings
      WHERE sensor_id = ${id}
        AND timestamp >= ${from}
        AND timestamp <= ${to}
      GROUP BY bucket
      ORDER BY bucket ASC
    `;

    return result;
  }

  async ingestReading(dto: any) {
    const sensor = await this.db.sensor.findUnique({
      where: { id: dto.sensorId },
    });

    if (!sensor) {
      throw new NotFoundException('Sensor not found');
    }

    const reading = await this.db.sensorReading.create({
      data: {
        sensorId: dto.sensorId,
        value: dto.value,
        rawValue: dto.rawValue,
        timestamp: dto.timestamp ? new Date(dto.timestamp) : new Date(),
        quality: dto.quality || 'GOOD',
      },
    });

    // Update sensor's last reading
    await this.db.sensor.update({
      where: { id: dto.sensorId },
      data: {
        lastReading: dto.value,
        lastReadingAt: reading.timestamp,
      },
    });

    return reading;
  }
}
