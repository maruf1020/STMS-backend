import { applyDecorators, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiUnauthorizedResponse, ApiForbiddenResponse } from '@nestjs/swagger';
import { JwtAuthGuard } from '@/common/guards/jwt-auth.guard';
import { PermissionsGuard } from '@/common/guards/permissions.guard';
import { RequirePermissions } from './permissions.decorator';

/**
 * Combined decorator for protected routes with permissions
 * Usage: @Auth('users:read', 'users:write')
 */
export function Auth(...permissions: string[]) {
  return applyDecorators(
    RequirePermissions(...permissions),
    UseGuards(JwtAuthGuard, PermissionsGuard),
    ApiBearerAuth('JWT-auth'),
    ApiUnauthorizedResponse({ description: 'Unauthorized - Invalid or missing token' }),
    ApiForbiddenResponse({ description: 'Forbidden - Insufficient permissions' }),
  );
}

/**
 * Decorator for routes that only require authentication (no specific permissions)
 * Usage: @AuthOnly()
 */
export function AuthOnly() {
  return applyDecorators(
    UseGuards(JwtAuthGuard),
    ApiBearerAuth('JWT-auth'),
    ApiUnauthorizedResponse({ description: 'Unauthorized - Invalid or missing token' }),
  );
}
