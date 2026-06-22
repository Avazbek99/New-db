import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ThrottlerModule } from '@nestjs/throttler';
import { ScheduleModule } from '@nestjs/schedule';
import { BullModule } from '@nestjs/bullmq';

// Core modules
import { DatabaseModule } from './core/database/database.module';
import { RedisModule } from './core/redis/redis.module';
import { HealthModule } from './core/health/health.module';

// Feature modules
import { AuthModule } from './modules/auth/auth.module';
import { UsersModule } from './modules/users/users.module';
import { RegionsModule } from './modules/regions/regions.module';
import { FarmsModule } from './modules/farms/farms.module';
import { DevicesModule } from './modules/devices/devices.module';
import { SensorsModule } from './modules/sensors/sensors.module';
import { AlertsModule } from './modules/alerts/alerts.module';
import { RecommendationsModule } from './modules/recommendations/recommendations.module';
import { ReportsModule } from './modules/reports/reports.module';
import { GisModule } from './modules/gis/gis.module';
import { DashboardModule } from './modules/dashboard/dashboard.module';
import { NotificationsModule } from './modules/notifications/notifications.module';
import { MqttModule } from './modules/mqtt/mqtt.module';
import { WeatherModule } from './modules/weather/weather.module';
import { IrrigationModule } from './modules/irrigation/irrigation.module';
import { AuditModule } from './modules/audit/audit.module';
import { TranslationsModule } from './modules/translations/translations.module';
import { SettingsModule } from './modules/settings/settings.module';

@Module({
  imports: [
    // Configuration
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env.local', '.env'],
    }),

    // Rate limiting
    ThrottlerModule.forRoot([
      { name: 'short', ttl: 1000, limit: 3 },
      { name: 'medium', ttl: 60000, limit: 100 },
      { name: 'long', ttl: 3600000, limit: 1000 },
    ]),

    // Task scheduling
    ScheduleModule.forRoot(),

    // Job queues
    BullModule.forRoot({
      connection: {
        host: process.env.REDIS_HOST || 'localhost',
        port: parseInt(process.env.REDIS_PORT || '6379', 10),
        password: process.env.REDIS_PASSWORD || undefined,
      },
    }),

    // Core
    DatabaseModule,
    RedisModule,
    HealthModule,

    // Features
    AuthModule,
    UsersModule,
    RegionsModule,
    FarmsModule,
    DevicesModule,
    SensorsModule,
    AlertsModule,
    RecommendationsModule,
    ReportsModule,
    GisModule,
    DashboardModule,
    NotificationsModule,
    MqttModule,
    WeatherModule,
    IrrigationModule,
    AuditModule,
    TranslationsModule,
    SettingsModule,
  ],
})
export class AppModule {}
