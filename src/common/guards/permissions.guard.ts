import { Injectable, CanActivate, ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PERMISSIONS_KEY, PERMISSIONS_ANY_KEY } from '@/common/decorators/permissions.decorator';
import { JwtPayload } from '@/modules/auth/interfaces/jwt-payload.interface';
import { ERROR_CODES } from '@/common/constants';

@Injectable()
export class PermissionsGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    // Check for AND permissions (all required)
    const requiredPermissions = this.reflector.getAllAndOverride<string[]>(PERMISSIONS_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    // Check for OR permissions (any one required)
    const requiredPermissionsAny = this.reflector.getAllAndOverride<string[]>(PERMISSIONS_ANY_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    // If no permissions required, allow access
    if (!requiredPermissions?.length && !requiredPermissionsAny?.length) {
      return true;
    }

    const request = context.switchToHttp().getRequest();
    const user = request.user as JwtPayload;

    if (!user) {
      throw new ForbiddenException({
        code: ERROR_CODES.PERMISSION_DENIED,
        message: 'User not found in request',
      });
    }

    const userPermissions = user.permissions || [];

    // Super admin has all permissions
    if (userPermissions.includes('*')) {
      return true;
    }

    // Check AND permissions (all must be present)
    if (requiredPermissions?.length) {
      const hasAllPermissions = requiredPermissions.every(permission =>
        userPermissions.includes(permission),
      );

      if (!hasAllPermissions) {
        throw new ForbiddenException({
          code: ERROR_CODES.PERMISSION_DENIED,
          message: 'You do not have permission to perform this action',
          requiredPermissions,
        });
      }
    }

    // Check OR permissions (at least one must be present)
    if (requiredPermissionsAny?.length) {
      const hasAnyPermission = requiredPermissionsAny.some(permission =>
        userPermissions.includes(permission),
      );

      if (!hasAnyPermission) {
        throw new ForbiddenException({
          code: ERROR_CODES.PERMISSION_DENIED,
          message: 'You do not have permission to perform this action',
          requiredPermissions: requiredPermissionsAny,
        });
      }
    }

    return true;
  }
}
