import { NestFactory } from '@nestjs/core';
import { ValidationPipe, VersioningType } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { IoAdapter } from '@nestjs/platform-socket.io';
import helmet from 'helmet';
import { AppModule } from './app.module';
import { HttpExceptionFilter } from './common/filters/http-exception.filter';
import { TransformInterceptor } from './common/interceptors/transform.interceptor';
import { AuditInterceptor } from './common/interceptors/audit.interceptor';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    logger: ['error', 'warn', 'log', 'debug'],
  });

  const configService = app.get(ConfigService);

  // Security
  app.use(helmet());
  app.enableCors({
    origin: configService.get<string>('APP_URL', 'http://localhost:3000'),
    credentials: true,
  });

  // API versioning
  app.setGlobalPrefix('api');
  app.enableVersioning({
    type: VersioningType.URI,
    defaultVersion: '1',
  });

  // Validation
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: { enableImplicitConversion: true },
    }),
  );

  // Global filters & interceptors
  app.useGlobalFilters(new HttpExceptionFilter());
  app.useGlobalInterceptors(
    new TransformInterceptor(),
    new AuditInterceptor(),
  );

  // WebSocket adapter
  app.useWebSocketAdapter(new IoAdapter(app));

  // Swagger documentation
  if (configService.get<string>('NODE_ENV') !== 'production') {
    const swaggerConfig = new DocumentBuilder()
      .setTitle('D.B.Agro API')
      .setDescription('IoT Agricultural Monitoring Platform API')
      .setVersion('1.0')
      .addBearerAuth()
      .addTag('auth', 'Authentication & Authorization')
      .addTag('users', 'User Management')
      .addTag('regions', 'Regions & Districts')
      .addTag('farms', 'Farm Management')
      .addTag('devices', 'IoT Device Management')
      .addTag('sensors', 'Sensor Data & Readings')
      .addTag('alerts', 'Alert System')
      .addTag('recommendations', 'Decision Support')
      .addTag('reports', 'Report Generation')
      .addTag('gis', 'GIS & Maps')
      .addTag('dashboard', 'Dashboard Data')
      .build();

    const document = SwaggerModule.createDocument(app, swaggerConfig);
    SwaggerModule.setup('docs', app, document);
  }

  const port = configService.get<number>('PORT', 3001);
  await app.listen(port);

  console.log(`
  ╔═══════════════════════════════════════════╗
  ║         D.B.Agro API Server              ║
  ║─────────────────────────────────────────── ║
  ║  Environment: ${configService.get('NODE_ENV', 'development').padEnd(26)}║
  ║  Port:        ${String(port).padEnd(26)}║
  ║  API Docs:    http://localhost:${port}/docs   ║
  ╚═══════════════════════════════════════════╝
  `);
}

bootstrap();
