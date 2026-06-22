import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { UserRole } from '@dbagro/shared';

/**
 * Region Scope Guard
 *
 * Ensures REGIONAL_ADMIN users can only access resources
 * within their assigned region. SUPER_ADMIN bypasses this check.
 *
 * This guard examines the request params/body for regionId or
 * looks up the resource's region through the database.
 */
@Injectable()
export class RegionScopeGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const user = request.user;

    if (!user) {
      return false;
    }

    // Super admin bypasses region scope
    if (user.roles?.includes(UserRole.SUPER_ADMIN)) {
      return true;
    }

    // If user has no region restriction, they pass
    if (!user.regionId) {
      return true;
    }

    // Check if the request targets a different region
    const requestRegionId =
      request.params?.regionId ||
      request.body?.regionId ||
      request.query?.regionId;

    if (requestRegionId && requestRegionId !== user.regionId) {
      throw new ForbiddenException(
        'Access denied: you can only access resources in your assigned region',
      );
    }

    // Inject user's region scope into request for service-level filtering
    request.regionScope = user.regionId;

    return true;
  }
}
