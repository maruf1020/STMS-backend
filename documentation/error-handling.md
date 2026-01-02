# Error Handling

## Table of Contents

1. [Overview](#overview)
2. [Error Response Structure](#error-response-structure)
3. [Error Codes](#error-codes)
4. [Exception Classes](#exception-classes)
5. [Global Exception Filter](#global-exception-filter)
6. [Validation Errors](#validation-errors)
7. [Business Logic Errors](#business-logic-errors)
8. [Database Errors](#database-errors)
9. [Logging & Monitoring](#logging--monitoring)
10. [Best Practices](#best-practices)

---

## Overview

This document defines the error handling standards for the STMS API. Consistent error handling improves developer experience, debugging, and system reliability.

### Principles

1. **Consistency**: All errors follow the same response format
2. **Clarity**: Error messages are clear and actionable
3. **Security**: Sensitive information is never exposed
4. **Traceability**: Errors include reference IDs for debugging
5. **Localization-Ready**: Error codes enable client-side translation

---

## Error Response Structure

### Standard Error Response

```json
{
  "success": false,
  "message": "Human-readable error description",
  "error": {
    "code": "ERROR_CODE",
    "details": "Additional error information or array of validation errors"
  },
  "meta": {
    "timestamp": "2024-01-15T10:30:00.000Z",
    "requestId": "550e8400-e29b-41d4-a716-446655440000",
    "path": "/api/v1/users"
  }
}
```

### Field Descriptions

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `success` | boolean | ✅ | Always `false` for errors |
| `message` | string | ✅ | Human-readable error message |
| `error.code` | string | ✅ | Machine-readable error code |
| `error.details` | string \| array \| object | ❌ | Additional error details |
| `meta.timestamp` | string (ISO 8601) | ✅ | When the error occurred |
| `meta.requestId` | string (UUID) | ✅ | Unique request identifier |
| `meta.path` | string | ✅ | Request path |

---

## Error Codes

### Authentication Errors

| Code | HTTP Status | Description |
|------|-------------|-------------|
| `UNAUTHORIZED` | 401 | Generic authentication failure |
| `TOKEN_MISSING` | 401 | No token provided |
| `TOKEN_INVALID` | 401 | Token is malformed or invalid |
| `TOKEN_EXPIRED` | 401 | Token has expired |
| `TOKEN_REVOKED` | 401 | Token has been revoked |
| `INVALID_CREDENTIALS` | 401 | Wrong email or password |
| `ACCOUNT_LOCKED` | 401 | Account is locked due to failed attempts |

### Authorization Errors

| Code | HTTP Status | Description |
|------|-------------|-------------|
| `FORBIDDEN` | 403 | Generic authorization failure |
| `PERMISSION_DENIED` | 403 | Missing required permission |
| `ACCOUNT_DISABLED` | 403 | User account is disabled |
| `ACCOUNT_NOT_VERIFIED` | 403 | Email not verified |

### Validation Errors

| Code | HTTP Status | Description |
|------|-------------|-------------|
| `VALIDATION_ERROR` | 422 | Generic validation failure |
| `REQUIRED` | 422 | Required field is missing |
| `INVALID_FORMAT` | 422 | Field format is invalid |
| `INVALID_TYPE` | 422 | Field type is incorrect |
| `MIN_LENGTH` | 422 | Field is too short |
| `MAX_LENGTH` | 422 | Field is too long |
| `MIN_VALUE` | 422 | Value is too small |
| `MAX_VALUE` | 422 | Value is too large |
| `INVALID_ENUM` | 422 | Value not in allowed list |
| `INVALID_EMAIL` | 422 | Invalid email format |
| `INVALID_URL` | 422 | Invalid URL format |
| `INVALID_UUID` | 422 | Invalid UUID format |
| `INVALID_DATE` | 422 | Invalid date format |

### Resource Errors

| Code | HTTP Status | Description |
|------|-------------|-------------|
| `NOT_FOUND` | 404 | Resource not found |
| `USER_NOT_FOUND` | 404 | User not found |
| `ROLE_NOT_FOUND` | 404 | Role not found |
| `PERMISSION_NOT_FOUND` | 404 | Permission not found |
| `ROUTE_NOT_FOUND` | 404 | API route not found |

### Conflict Errors

| Code | HTTP Status | Description |
|------|-------------|-------------|
| `CONFLICT` | 409 | Generic conflict error |
| `DUPLICATE_EMAIL` | 409 | Email already exists |
| `DUPLICATE_ENTRY` | 409 | Resource already exists |
| `RESOURCE_IN_USE` | 409 | Resource is being used elsewhere |
| `VERSION_CONFLICT` | 409 | Optimistic locking conflict |

### Request Errors

| Code | HTTP Status | Description |
|------|-------------|-------------|
| `BAD_REQUEST` | 400 | Generic bad request |
| `INVALID_JSON` | 400 | Malformed JSON |
| `INVALID_QUERY_PARAM` | 400 | Invalid query parameter |
| `METHOD_NOT_ALLOWED` | 405 | HTTP method not allowed |
| `UNSUPPORTED_MEDIA_TYPE` | 415 | Content-Type not supported |
| `RATE_LIMIT_EXCEEDED` | 429 | Too many requests |

### Server Errors

| Code | HTTP Status | Description |
|------|-------------|-------------|
| `INTERNAL_ERROR` | 500 | Generic server error |
| `DATABASE_ERROR` | 500 | Database operation failed |
| `EXTERNAL_SERVICE_ERROR` | 502 | Third-party service error |
| `SERVICE_UNAVAILABLE` | 503 | Server temporarily unavailable |
| `GATEWAY_TIMEOUT` | 504 | Request timeout |

---

## Exception Classes

### Base Exception

```typescript
// src/common/exceptions/base.exception.ts
export class BaseException extends HttpException {
  constructor(
    public readonly code: string,
    public readonly message: string,
    public readonly statusCode: HttpStatus,
    public readonly details?: any,
  ) {
    super({ code, message, details }, statusCode);
  }
}
```

### Custom Exceptions

```typescript
// Validation Exception
export class ValidationException extends BaseException {
  constructor(details: ValidationError[]) {
    super(
      'VALIDATION_ERROR',
      'Validation failed',
      HttpStatus.UNPROCESSABLE_ENTITY,
      details,
    );
  }
}

// Not Found Exception
export class ResourceNotFoundException extends BaseException {
  constructor(resource: string, id: string) {
    super(
      'NOT_FOUND',
      `${resource} with ID '${id}' not found`,
      HttpStatus.NOT_FOUND,
    );
  }
}

// Conflict Exception
export class DuplicateResourceException extends BaseException {
  constructor(resource: string, field: string, value: string) {
    super(
      'DUPLICATE_ENTRY',
      `${resource} with ${field} '${value}' already exists`,
      HttpStatus.CONFLICT,
    );
  }
}

// Permission Denied Exception
export class PermissionDeniedException extends BaseException {
  constructor(permissions: string[]) {
    super(
      'PERMISSION_DENIED',
      'You do not have permission to perform this action',
      HttpStatus.FORBIDDEN,
      { requiredPermissions: permissions },
    );
  }
}
```

---

## Global Exception Filter

### Implementation

```typescript
// src/common/filters/http-exception.filter.ts
import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';

@Catch()
export class GlobalExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(GlobalExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();
    const requestId = request.headers['x-request-id'] || uuidv4();

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let code = 'INTERNAL_ERROR';
    let message = 'An unexpected error occurred';
    let details: any = undefined;

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const exceptionResponse = exception.getResponse();
      
      if (typeof exceptionResponse === 'object') {
        code = (exceptionResponse as any).code || this.getDefaultCode(status);
        message = (exceptionResponse as any).message || exception.message;
        details = (exceptionResponse as any).details;
      } else {
        message = exceptionResponse;
        code = this.getDefaultCode(status);
      }
    }

    // Log error
    this.logger.error({
      requestId,
      status,
      code,
      message,
      path: request.url,
      method: request.method,
      stack: exception instanceof Error ? exception.stack : undefined,
    });

    // Build response
    const errorResponse = {
      success: false,
      message,
      error: {
        code,
        ...(details && { details }),
      },
      meta: {
        timestamp: new Date().toISOString(),
        requestId,
        path: request.url,
      },
    };

    response.status(status).json(errorResponse);
  }

  private getDefaultCode(status: number): string {
    const statusCodes: Record<number, string> = {
      400: 'BAD_REQUEST',
      401: 'UNAUTHORIZED',
      403: 'FORBIDDEN',
      404: 'NOT_FOUND',
      405: 'METHOD_NOT_ALLOWED',
      409: 'CONFLICT',
      422: 'VALIDATION_ERROR',
      429: 'RATE_LIMIT_EXCEEDED',
      500: 'INTERNAL_ERROR',
      502: 'BAD_GATEWAY',
      503: 'SERVICE_UNAVAILABLE',
      504: 'GATEWAY_TIMEOUT',
    };
    return statusCodes[status] || 'UNKNOWN_ERROR';
  }
}
```

---

## Validation Errors

### Validation Error Structure

```json
{
  "success": false,
  "message": "Validation failed",
  "error": {
    "code": "VALIDATION_ERROR",
    "details": [
      {
        "field": "email",
        "message": "Email must be a valid email address",
        "code": "INVALID_EMAIL",
        "value": "not-an-email"
      },
      {
        "field": "password",
        "message": "Password must be at least 8 characters",
        "code": "MIN_LENGTH",
        "constraints": {
          "minLength": 8
        }
      },
      {
        "field": "roles",
        "message": "Roles must be an array",
        "code": "INVALID_TYPE",
        "expectedType": "array"
      }
    ]
  },
  "meta": { ... }
}
```

### Validation Pipe Configuration

```typescript
// src/common/pipes/validation.pipe.ts
import {
  PipeTransform,
  Injectable,
  ArgumentMetadata,
  UnprocessableEntityException,
} from '@nestjs/common';
import { validate } from 'class-validator';
import { plainToInstance } from 'class-transformer';

@Injectable()
export class CustomValidationPipe implements PipeTransform<any> {
  async transform(value: any, { metatype }: ArgumentMetadata) {
    if (!metatype || !this.toValidate(metatype)) {
      return value;
    }

    const object = plainToInstance(metatype, value);
    const errors = await validate(object, {
      whitelist: true,
      forbidNonWhitelisted: true,
    });

    if (errors.length > 0) {
      const validationErrors = errors.map(error => ({
        field: error.property,
        message: Object.values(error.constraints || {}).join(', '),
        code: this.getErrorCode(error.constraints),
        value: error.value,
      }));

      throw new UnprocessableEntityException({
        code: 'VALIDATION_ERROR',
        message: 'Validation failed',
        details: validationErrors,
      });
    }

    return object;
  }

  private toValidate(metatype: Function): boolean {
    const types: Function[] = [String, Boolean, Number, Array, Object];
    return !types.includes(metatype);
  }

  private getErrorCode(constraints: any): string {
    if (!constraints) return 'INVALID';
    const key = Object.keys(constraints)[0];
    const codeMap: Record<string, string> = {
      isEmail: 'INVALID_EMAIL',
      isNotEmpty: 'REQUIRED',
      minLength: 'MIN_LENGTH',
      maxLength: 'MAX_LENGTH',
      isUUID: 'INVALID_UUID',
      isArray: 'INVALID_TYPE',
      isString: 'INVALID_TYPE',
      isNumber: 'INVALID_TYPE',
      isBoolean: 'INVALID_TYPE',
    };
    return codeMap[key] || 'INVALID';
  }
}
```

---

## Business Logic Errors

### Service Layer Error Handling

```typescript
// src/modules/users/users.service.ts
@Injectable()
export class UsersService {
  async create(dto: CreateUserDto): Promise<User> {
    // Check for duplicate email
    const existing = await this.prisma.user.findUnique({
      where: { email: dto.email },
    });
    
    if (existing) {
      throw new DuplicateResourceException('User', 'email', dto.email);
    }

    // Create user
    return this.prisma.user.create({ data: dto });
  }

  async findOne(id: string): Promise<User> {
    const user = await this.prisma.user.findUnique({
      where: { id },
    });

    if (!user) {
      throw new ResourceNotFoundException('User', id);
    }

    return user;
  }

  async assignRole(userId: string, roleId: string): Promise<void> {
    const user = await this.findOne(userId);
    
    if (!user.isActive) {
      throw new BadRequestException({
        code: 'ACCOUNT_DISABLED',
        message: 'Cannot assign role to a disabled user',
      });
    }

    const role = await this.rolesService.findOne(roleId);
    
    // Check for existing assignment
    const existing = await this.prisma.userRole.findUnique({
      where: { userId_roleId: { userId, roleId } },
    });

    if (existing) {
      throw new ConflictException({
        code: 'DUPLICATE_ENTRY',
        message: `User already has role '${role.name}'`,
      });
    }

    await this.prisma.userRole.create({
      data: { userId, roleId },
    });
  }
}
```

---

## Database Errors

### Prisma Error Handling

```typescript
// src/common/filters/prisma-exception.filter.ts
import { Catch, ArgumentsHost, HttpStatus } from '@nestjs/common';
import { BaseExceptionFilter } from '@nestjs/core';
import { Prisma } from '@prisma/client';
import { Response } from 'express';

@Catch(Prisma.PrismaClientKnownRequestError)
export class PrismaExceptionFilter extends BaseExceptionFilter {
  catch(exception: Prisma.PrismaClientKnownRequestError, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest();

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let code = 'DATABASE_ERROR';
    let message = 'A database error occurred';

    switch (exception.code) {
      case 'P2002':
        // Unique constraint violation
        status = HttpStatus.CONFLICT;
        code = 'DUPLICATE_ENTRY';
        const target = (exception.meta?.target as string[])?.join(', ');
        message = `A record with this ${target} already exists`;
        break;
      
      case 'P2025':
        // Record not found
        status = HttpStatus.NOT_FOUND;
        code = 'NOT_FOUND';
        message = 'The requested record was not found';
        break;
      
      case 'P2003':
        // Foreign key constraint violation
        status = HttpStatus.BAD_REQUEST;
        code = 'FOREIGN_KEY_ERROR';
        message = 'Related record not found';
        break;

      case 'P2014':
        // Required relation violation
        status = HttpStatus.BAD_REQUEST;
        code = 'RELATION_ERROR';
        message = 'The operation would violate a required relation';
        break;
    }

    response.status(status).json({
      success: false,
      message,
      error: { code },
      meta: {
        timestamp: new Date().toISOString(),
        requestId: request.headers['x-request-id'],
        path: request.url,
      },
    });
  }
}
```

---

## Logging & Monitoring

### Error Logging Structure

```typescript
interface ErrorLog {
  level: 'error' | 'warn';
  timestamp: string;
  requestId: string;
  userId?: string;
  method: string;
  path: string;
  statusCode: number;
  errorCode: string;
  message: string;
  stack?: string;
  duration: number;
  userAgent: string;
  ip: string;
}
```

### Logging Example

```json
{
  "level": "error",
  "timestamp": "2024-01-15T10:30:00.000Z",
  "requestId": "550e8400-e29b-41d4-a716-446655440000",
  "userId": "user-uuid",
  "method": "POST",
  "path": "/api/v1/users",
  "statusCode": 409,
  "errorCode": "DUPLICATE_EMAIL",
  "message": "User with email 'john@example.com' already exists",
  "duration": 45,
  "userAgent": "Mozilla/5.0...",
  "ip": "192.168.1.1"
}
```

### Error Monitoring

```typescript
// Sentry integration example
Sentry.init({
  dsn: process.env.SENTRY_DSN,
  environment: process.env.NODE_ENV,
  tracesSampleRate: 1.0,
});

// In exception filter
if (status >= 500) {
  Sentry.captureException(exception, {
    extra: {
      requestId,
      path: request.url,
      method: request.method,
      body: request.body,
    },
  });
}
```

---

## Best Practices

### DO ✅

1. **Use specific error codes**: `USER_NOT_FOUND` instead of `NOT_FOUND`
2. **Include actionable messages**: Tell users what they can do
3. **Log all errors**: Include context for debugging
4. **Use request IDs**: Enable traceability across services
5. **Return consistent formats**: Same structure for all errors
6. **Validate early**: Catch errors at input boundaries

### DON'T ❌

1. **Expose stack traces**: In production responses
2. **Leak sensitive data**: Passwords, tokens, internal IDs
3. **Use generic messages**: "Something went wrong"
4. **Ignore errors**: Always handle or propagate
5. **Log sensitive data**: Mask passwords and tokens
6. **Return HTML errors**: Always return JSON

### Security Considerations

```typescript
// Production error response (sanitized)
{
  "success": false,
  "message": "An error occurred",
  "error": {
    "code": "INTERNAL_ERROR",
    "referenceId": "ERR-123456"
  }
}

// Development error response (detailed)
{
  "success": false,
  "message": "Cannot read property 'id' of undefined",
  "error": {
    "code": "INTERNAL_ERROR",
    "stack": "TypeError: Cannot read property 'id' of undefined\n    at UsersService.findOne..."
  }
}
```

---

## Related Documentation

- [API Guidelines](./api-guidelines.md)
- [Authentication & Authorization](./auth.md)
- [HTTP Status Codes](./status-codes.md)
