import {
  Injectable,
  CanActivate,
  ExecutionContext,
  UnauthorizedException,
  Logger,
} from '@nestjs/common';
import { DatabaseService } from '../../core/database/database.service';
import * as crypto from 'crypto';

/**
 * Device Authentication Guard
 *
 * Authenticates IoT devices via HTTP API using:
 * - X-Device-ID header (device UID)
 * - X-API-Key header (pre-shared key)
 *
 * The API key is hashed and compared against the stored hash.
 */
@Injectable()
export class DeviceAuthGuard implements CanActivate {
  private readonly logger = new Logger(DeviceAuthGuard.name);

  constructor(private readonly db: DatabaseService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();

    const deviceUid = request.headers['x-device-id'];
    const apiKey = request.headers['x-api-key'];

    if (!deviceUid || !apiKey) {
      throw new UnauthorizedException(
        'Missing X-Device-ID or X-API-Key header',
      );
    }

    // Look up device
    const device = await this.db.device.findUnique({
      where: { deviceUid },
      select: {
        id: true,
        deviceUid: true,
        farmId: true,
        status: true,
        isActive: true,
        apiKeyHash: true,
      },
    });

    if (!device) {
      this.logger.warn(`Device auth failed: unknown device ${deviceUid}`);
      throw new UnauthorizedException('Invalid device credentials');
    }

    if (!device.isActive || device.status === 'DECOMMISSIONED') {
      this.logger.warn(`Device auth failed: inactive device ${deviceUid}`);
      throw new UnauthorizedException('Device is inactive or decommissioned');
    }

    // Verify API key
    const apiKeyHash = crypto
      .createHash('sha256')
      .update(apiKey)
      .digest('hex');

    if (apiKeyHash !== device.apiKeyHash) {
      this.logger.warn(`Device auth failed: invalid API key for ${deviceUid}`);
      throw new UnauthorizedException('Invalid device credentials');
    }

    // Attach device info to request for downstream use
    request.device = {
      id: device.id,
      deviceUid: device.deviceUid,
      farmId: device.farmId,
    };

    return true;
  }
}
