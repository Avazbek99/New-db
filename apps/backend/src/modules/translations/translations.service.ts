import { Injectable, NotFoundException } from '@nestjs/common';
import { DatabaseService } from '../../core/database/database.service';
import { RedisService } from '../../core/redis/redis.service';

@Injectable()
export class TranslationsService {
  constructor(
    private readonly db: DatabaseService,
    private readonly redis: RedisService,
  ) {}

  async getByNamespace(namespace: string, locale: string) {
    // Check cache first
    const cacheKey = `translations:${namespace}:${locale}`;
    const cached = await this.redis.get(cacheKey);

    if (cached) {
      return JSON.parse(cached);
    }

    const translations = await this.db.translation.findMany({
      where: {
        namespace,
        locale,
      },
      select: {
        key: true,
        value: true,
      },
    });

    // Convert to key-value object
    const result: Record<string, string> = {};
    for (const t of translations) {
      result[t.key] = t.value;
    }

    // Cache for 1 hour
    await this.redis.set(cacheKey, JSON.stringify(result), 3600);

    return result;
  }

  async bulkUpsert(dto: {
    namespace: string;
    locale: string;
    translations: Array<{ key: string; value: string }>;
  }) {
    const results = await Promise.all(
      dto.translations.map((t) =>
        this.db.translation.upsert({
          where: {
            namespace_key_locale: {
              namespace: dto.namespace,
              key: t.key,
              locale: dto.locale,
            },
          },
          update: { value: t.value },
          create: {
            namespace: dto.namespace,
            key: t.key,
            locale: dto.locale,
            value: t.value,
          },
        }),
      ),
    );

    // Invalidate cache
    await this.redis.del(`translations:${dto.namespace}:${dto.locale}`);

    return {
      count: results.length,
      namespace: dto.namespace,
      locale: dto.locale,
    };
  }

  async update(id: string, dto: { value: string }) {
    const translation = await this.db.translation.findUnique({
      where: { id },
    });

    if (!translation) {
      throw new NotFoundException('Translation not found');
    }

    const updated = await this.db.translation.update({
      where: { id },
      data: { value: dto.value },
    });

    // Invalidate cache
    await this.redis.del(`translations:${translation.namespace}:${translation.locale}`);

    return updated;
  }

  async exportLocale(locale: string) {
    const translations = await this.db.translation.findMany({
      where: { locale },
      orderBy: [{ namespace: 'asc' }, { key: 'asc' }],
    });

    // Group by namespace
    const grouped: Record<string, Record<string, string>> = {};

    for (const t of translations) {
      if (!grouped[t.namespace]) {
        grouped[t.namespace] = {};
      }
      grouped[t.namespace][t.key] = t.value;
    }

    return {
      locale,
      totalKeys: translations.length,
      namespaces: grouped,
    };
  }
}
