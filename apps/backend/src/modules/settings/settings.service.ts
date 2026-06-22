import { Injectable, NotFoundException } from '@nestjs/common';
import { DatabaseService } from '../../core/database/database.service';
import { RedisService } from '../../core/redis/redis.service';

@Injectable()
export class SettingsService {
  constructor(
    private readonly db: DatabaseService,
    private readonly redis: RedisService,
  ) {}

  async getAll() {
    const settings = await this.db.setting.findMany({
      orderBy: { key: 'asc' },
    });

    // Convert to key-value map
    const result: Record<string, any> = {};
    for (const setting of settings) {
      result[setting.key] = {
        value: setting.value,
        type: setting.type,
        description: setting.description,
        isPublic: setting.isPublic,
        updatedAt: setting.updatedAt,
      };
    }

    return result;
  }

  async getPublic() {
    const cacheKey = 'settings:public';
    const cached = await this.redis.get(cacheKey);

    if (cached) {
      return JSON.parse(cached);
    }

    const settings = await this.db.setting.findMany({
      where: { isPublic: true },
      orderBy: { key: 'asc' },
    });

    const result: Record<string, any> = {};
    for (const setting of settings) {
      result[setting.key] = setting.value;
    }

    // Cache for 5 minutes
    await this.redis.set(cacheKey, JSON.stringify(result), 300);

    return result;
  }

  async update(key: string, value: any) {
    const setting = await this.db.setting.findUnique({
      where: { key },
    });

    if (!setting) {
      throw new NotFoundException(`Setting with key '${key}' not found`);
    }

    const updated = await this.db.setting.update({
      where: { key },
      data: {
        value,
        updatedAt: new Date(),
      },
    });

    // Invalidate cache
    await this.redis.del('settings:public');

    return updated;
  }
}
