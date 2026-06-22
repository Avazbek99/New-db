import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { Cron, CronExpression } from '@nestjs/schedule';
import { firstValueFrom } from 'rxjs';
import { DatabaseService } from '../../core/database/database.service';
import { RedisService } from '../../core/redis/redis.service';
import { DateRangeDto } from '../../common/dto/date-range.dto';

@Injectable()
export class WeatherService {
  private readonly logger = new Logger(WeatherService.name);

  constructor(
    private readonly db: DatabaseService,
    private readonly http: HttpService,
    private readonly config: ConfigService,
    private readonly redis: RedisService,
  ) {}

  async getCurrent(districtId: string) {
    const district = await this.db.district.findUnique({
      where: { id: districtId },
      select: { id: true, nameUz: true, latitude: true, longitude: true },
    });

    if (!district) {
      throw new NotFoundException('District not found');
    }

    // Check cache first
    const cacheKey = `weather:current:${districtId}`;
    const cached = await this.redis.get(cacheKey);
    if (cached) {
      return JSON.parse(cached);
    }

    // Fetch from Open-Meteo API
    const data = await this.fetchFromOpenMeteo(
      district.latitude,
      district.longitude,
      'current',
    );

    // Cache for 30 minutes
    await this.redis.set(cacheKey, JSON.stringify(data), 1800);

    return {
      districtId,
      districtName: district.nameUz,
      ...data,
    };
  }

  async getForecast(districtId: string, days: number = 7) {
    const district = await this.db.district.findUnique({
      where: { id: districtId },
      select: { id: true, nameUz: true, latitude: true, longitude: true },
    });

    if (!district) {
      throw new NotFoundException('District not found');
    }

    const cacheKey = `weather:forecast:${districtId}:${days}`;
    const cached = await this.redis.get(cacheKey);
    if (cached) {
      return JSON.parse(cached);
    }

    const data = await this.fetchFromOpenMeteo(
      district.latitude,
      district.longitude,
      'forecast',
      days,
    );

    // Cache for 1 hour
    await this.redis.set(cacheKey, JSON.stringify(data), 3600);

    return {
      districtId,
      districtName: district.nameUz,
      days,
      ...data,
    };
  }

  async getHistory(districtId: string, dateRange: DateRangeDto) {
    const district = await this.db.district.findUnique({
      where: { id: districtId },
      select: { id: true, nameUz: true, latitude: true, longitude: true },
    });

    if (!district) {
      throw new NotFoundException('District not found');
    }

    // Check stored weather data first
    const where: any = { districtId };

    if (dateRange.from || dateRange.to) {
      where.date = {};
      if (dateRange.from) {
        where.date.gte = new Date(dateRange.from);
      }
      if (dateRange.to) {
        where.date.lte = new Date(dateRange.to);
      }
    }

    const history = await this.db.weatherData.findMany({
      where,
      orderBy: { date: 'desc' },
    });

    return {
      districtId,
      districtName: district.nameUz,
      data: history,
    };
  }

  async fetchFromOpenMeteo(
    latitude: number,
    longitude: number,
    type: 'current' | 'forecast',
    days: number = 7,
  ) {
    try {
      const baseUrl = 'https://api.open-meteo.com/v1/forecast';
      const params: any = {
        latitude,
        longitude,
        timezone: 'Asia/Tashkent',
      };

      if (type === 'current') {
        params.current = 'temperature_2m,relative_humidity_2m,wind_speed_10m,precipitation,weather_code';
      } else {
        params.daily = 'temperature_2m_max,temperature_2m_min,precipitation_sum,wind_speed_10m_max,weather_code';
        params.forecast_days = Math.min(days, 14);
      }

      const response = await firstValueFrom(
        this.http.get(baseUrl, { params }),
      );

      return response.data;
    } catch (error) {
      this.logger.error(`Failed to fetch weather data: ${error.message}`);
      return null;
    }
  }

  @Cron(CronExpression.EVERY_HOUR)
  async syncWeatherData() {
    this.logger.log('Starting hourly weather data sync');

    const districts = await this.db.district.findMany({
      where: {
        latitude: { not: null },
        longitude: { not: null },
      },
      select: { id: true, latitude: true, longitude: true },
    });

    for (const district of districts) {
      try {
        const data = await this.fetchFromOpenMeteo(
          district.latitude,
          district.longitude,
          'current',
        );

        if (data?.current) {
          await this.db.weatherData.upsert({
            where: {
              districtId_date: {
                districtId: district.id,
                date: new Date(new Date().toISOString().split('T')[0]),
              },
            },
            update: {
              temperature: data.current.temperature_2m,
              humidity: data.current.relative_humidity_2m,
              windSpeed: data.current.wind_speed_10m,
              precipitation: data.current.precipitation,
              weatherCode: data.current.weather_code,
              updatedAt: new Date(),
            },
            create: {
              districtId: district.id,
              date: new Date(new Date().toISOString().split('T')[0]),
              temperature: data.current.temperature_2m,
              humidity: data.current.relative_humidity_2m,
              windSpeed: data.current.wind_speed_10m,
              precipitation: data.current.precipitation,
              weatherCode: data.current.weather_code,
            },
          });
        }
      } catch (error) {
        this.logger.error(`Failed to sync weather for district ${district.id}: ${error.message}`);
      }
    }

    this.logger.log('Weather data sync completed');
  }
}
