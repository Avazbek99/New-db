import { SetMetadata } from '@nestjs/common';
import { UserRole } from '@dbagro/shared';

export const ROLES_KEY = 'roles';
export const Roles = (...roles: UserRole[]) => SetMetadata(ROLES_KEY, roles);
