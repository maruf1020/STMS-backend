import { SetMetadata } from '@nestjs/common';

export const PERMISSIONS_KEY = 'permissions';

/**
 * Decorator to set required permissions for a route
 * Permissions are checked using AND logic (all required)
 * Usage: @RequirePermissions('users:read', 'users:write')
 */
export const RequirePermissions = (...permissions: string[]) =>
  SetMetadata(PERMISSIONS_KEY, permissions);

export const PERMISSIONS_ANY_KEY = 'permissions_any';

/**
 * Decorator to set required permissions for a route
 * Permissions are checked using OR logic (any one required)
 * Usage: @RequirePermissionsAny('admin:manage', 'users:write')
 */
export const RequirePermissionsAny = (...permissions: string[]) =>
  SetMetadata(PERMISSIONS_ANY_KEY, permissions);
