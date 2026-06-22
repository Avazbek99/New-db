import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { UserRole } from '@dbagro/shared';
import { DatabaseService } from '../../core/database/database.service';

export const RESOURCE_OWNER_KEY = 'resourceOwnerConfig';

export interface ResourceOwnerConfig {
  /**
   * The Prisma model name (e.g., 'farm', 'device')
   */
  model: string;
  /**
   * The param name containing the resource ID (default: 'id')
   */
  idParam?: string;
  /**
   * The field on the resource that references the owner user ID
   * For farms: 'ownerId'
   * For devices: check farm.ownerId
   */
  ownerField?: string;
  /**
   * Whether to check ownership through a relation chain
   * e.g., device -> farm.ownerId
   */
  throughRelation?: {
    relation: string;
    ownerField: string;
  };
}

/**
 * Resource Owner Guard
 *
 * Ensures FARM_OWNER can only access their own resources.
 * - Super Admin: bypasses
 * - Regional Admin: passes if resource is in their region
 * - Farm Owner: must own the resource
 *
 * Usage with @SetMetadata(RESOURCE_OWNER_KEY, config)
 */
@Injectable()
export class ResourceOwnerGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly db: DatabaseService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const config = this.reflector.get<ResourceOwnerConfig>(
      RESOURCE_OWNER_KEY,
      context.getHandler(),
    );

    // If no config, skip this guard
    if (!config) {
      return true;
    }

    const request = context.switchToHttp().getRequest();
    const user = request.user;

    if (!user) {
      return false;
    }

    // Super admin bypasses
    if (user.roles?.includes(UserRole.SUPER_ADMIN)) {
      return true;
    }

    // Get resource ID from request params
    const resourceId = request.params[config.idParam || 'id'];
    if (!resourceId) {
      return true; // No ID means it's a list/create operation
    }

    // Fetch the resource
    const resource = await (this.db as any)[config.model]?.findUnique({
      where: { id: resourceId },
      include: config.throughRelation
        ? { [config.throughRelation.relation]: { select: { ownerId: true, district: { select: { regionId: true } } } } }
        : undefined,
    });

    if (!resource) {
      throw new NotFoundException('Resource not found');
    }

    // Regional Admin: check region scope
    if (user.roles?.includes(UserRole.REGIONAL_ADMIN)) {
      const resourceRegionId = resource.regionId ||
        resource.district?.regionId ||
        resource[config.throughRelation?.relation]?.district?.regionId;

      if (resourceRegionId && resourceRegionId === user.regionId) {
        return true;
      }
    }

    // Farm Owner: check ownership
    if (user.roles?.includes(UserRole.FARM_OWNER)) {
      let ownerId: string | undefined;

      if (config.throughRelation) {
        ownerId = resource[config.throughRelation.relation]?.[config.throughRelation.ownerField];
      } else if (config.ownerField) {
        ownerId = resource[config.ownerField];
      }

      if (ownerId === user.id) {
        return true;
      }
    }

    // Agronomist: can read but not modify (handled by roles guard)
    if (user.roles?.includes(UserRole.AGRONOMIST)) {
      const method = request.method;
      if (method === 'GET') {
        return true;
      }
    }

    throw new ForbiddenException(
      'You do not have permission to access this resource',
    );
  }
}
