# Authentication & Authorization

## Table of Contents

1. [Overview](#overview)
2. [Authentication Flow](#authentication-flow)
3. [JWT Token Structure](#jwt-token-structure)
4. [Token Management](#token-management)
5. [Authorization Model (RBAC)](#authorization-model-rbac)
6. [Permission-Based Access Control](#permission-based-access-control)
7. [API Endpoints](#api-endpoints)
8. [Implementation Guide](#implementation-guide)
9. [Security Best Practices](#security-best-practices)

---

## Overview

The STMS API uses **JWT (JSON Web Token)** based authentication with **Role-Based Access Control (RBAC)** for authorization. All protected endpoints require a valid Bearer token in the request header.

### Key Features

- **Stateless Authentication**: JWT tokens contain all necessary information
- **Role-Based Access Control**: Users are assigned roles
- **Permission-Based Authorization**: Roles have specific permissions
- **Controller-Level Protection**: Permissions are checked at the controller level
- **Token Refresh Mechanism**: Access tokens can be refreshed without re-login

---

## Authentication Flow

### Login Flow

```
┌─────────┐                                              ┌─────────┐
│  Client │                                              │  Server │
└────┬────┘                                              └────┬────┘
     │                                                        │
     │  1. POST /api/v1/auth/login                           │
     │     { email, password }                               │
     │ ──────────────────────────────────────────────────────>│
     │                                                        │
     │  2. Validate credentials                               │
     │     Generate access token (15min)                      │
     │     Generate refresh token (7 days)                    │
     │                                                        │
     │  3. Return tokens                                      │
     │ <──────────────────────────────────────────────────────│
     │     { accessToken, refreshToken, expiresIn }          │
     │                                                        │
     │  4. Store tokens securely                              │
     │                                                        │
```

### API Request Flow

```
┌─────────┐                                              ┌─────────┐
│  Client │                                              │  Server │
└────┬────┘                                              └────┬────┘
     │                                                        │
     │  1. GET /api/v1/users                                 │
     │     Authorization: Bearer <accessToken>               │
     │ ──────────────────────────────────────────────────────>│
     │                                                        │
     │  2. Validate JWT token                                 │
     │     Extract user & permissions                         │
     │     Check required permissions                         │
     │                                                        │
     │  3. Return response                                    │
     │ <──────────────────────────────────────────────────────│
     │                                                        │
```

### Token Refresh Flow

```
┌─────────┐                                              ┌─────────┐
│  Client │                                              │  Server │
└────┬────┘                                              └────┬────┘
     │                                                        │
     │  1. Access token expired                               │
     │                                                        │
     │  2. POST /api/v1/auth/refresh-token                   │
     │     { refreshToken }                                  │
     │ ──────────────────────────────────────────────────────>│
     │                                                        │
     │  3. Validate refresh token                             │
     │     Generate new access token                          │
     │                                                        │
     │  4. Return new access token                            │
     │ <──────────────────────────────────────────────────────│
     │     { accessToken, expiresIn }                        │
     │                                                        │
```

---

## JWT Token Structure

### Access Token Payload

```json
{
  "sub": "user-uuid",
  "email": "user@example.com",
  "name": "John Doe",
  "roles": ["admin", "user"],
  "permissions": [
    "users:read",
    "users:write",
    "users:delete",
    "roles:read"
  ],
  "iat": 1705312200,
  "exp": 1705313100,
  "iss": "stms-api",
  "aud": "stms-client"
}
```

### Token Claims

| Claim | Description |
|-------|-------------|
| `sub` | Subject - User ID (UUID) |
| `email` | User's email address |
| `name` | User's display name |
| `roles` | Array of role names |
| `permissions` | Array of permission strings |
| `iat` | Issued At timestamp |
| `exp` | Expiration timestamp |
| `iss` | Issuer identifier |
| `aud` | Audience identifier |

### Refresh Token

Refresh tokens are:
- Longer-lived (7 days default)
- Stored in database for revocation capability
- Used only to obtain new access tokens

---

## Token Management

### Token Lifetimes

| Token Type | Lifetime | Configurable |
|------------|----------|--------------|
| Access Token | 15 minutes | `JWT_ACCESS_EXPIRATION` |
| Refresh Token | 7 days | `JWT_REFRESH_EXPIRATION` |

### Token Storage (Client-Side)

| Storage Method | Recommendation |
|----------------|----------------|
| HTTP-only Cookies | ✅ Recommended for web apps |
| Secure Local Storage | ⚠️ Acceptable with XSS protection |
| Session Storage | ⚠️ Lost on tab close |
| Memory | ✅ Most secure, but lost on refresh |

### Token Revocation

Tokens can be revoked by:
1. **Logout**: Invalidates refresh token
2. **Password Change**: Invalidates all tokens
3. **Admin Action**: Force logout user
4. **Token Expiration**: Automatic

---

## Authorization Model (RBAC)

### Entity Relationships

```
┌─────────┐      ┌─────────────┐      ┌─────────┐
│  User   │──M:N─│  UserRole   │──M:1─│  Role   │
└─────────┘      └─────────────┘      └────┬────┘
                                           │
                                          M:N
                                           │
                               ┌───────────┴───────────┐
                               │    RolePermission     │
                               └───────────┬───────────┘
                                          M:1
                                           │
                                    ┌──────┴──────┐
                                    │ Permission  │
                                    └─────────────┘
```

### Database Schema

```prisma
model User {
  id          String     @id @default(uuid())
  email       String     @unique
  name        String
  password    String
  phoneNumber String?
  isActive    Boolean    @default(true)
  createdAt   DateTime   @default(now())
  updatedAt   DateTime   @updatedAt
  userRoles   UserRole[]
}

model Role {
  id              String           @id @default(uuid())
  name            String           @unique
  description     String?
  isActive        Boolean          @default(true)
  createdAt       DateTime         @default(now())
  updatedAt       DateTime         @updatedAt
  userRoles       UserRole[]
  rolePermissions RolePermission[]
}

model Permission {
  id              String           @id @default(uuid())
  name            String           @unique
  description     String?
  resource        String
  action          String
  createdAt       DateTime         @default(now())
  updatedAt       DateTime         @updatedAt
  rolePermissions RolePermission[]
}

model UserRole {
  id        String   @id @default(uuid())
  userId    String
  roleId    String
  createdAt DateTime @default(now())
  user      User     @relation(fields: [userId], references: [id])
  role      Role     @relation(fields: [roleId], references: [id])

  @@unique([userId, roleId])
}

model RolePermission {
  id           String     @id @default(uuid())
  roleId       String
  permissionId String
  createdAt    DateTime   @default(now())
  role         Role       @relation(fields: [roleId], references: [id])
  permission   Permission @relation(fields: [permissionId], references: [id])

  @@unique([roleId, permissionId])
}
```

---

## Permission-Based Access Control

### Permission Naming Convention

Permissions follow the pattern: `{resource}:{action}`

```
users:read
users:write
users:delete
roles:read
roles:write
permissions:read
```

### Standard Actions

| Action | Description |
|--------|-------------|
| `read` | View/list resources |
| `write` | Create/update resources |
| `delete` | Delete resources |
| `manage` | Full control (includes all above) |

### Default Permissions

```typescript
const DEFAULT_PERMISSIONS = [
  // Users
  { name: 'users:read', resource: 'users', action: 'read' },
  { name: 'users:write', resource: 'users', action: 'write' },
  { name: 'users:delete', resource: 'users', action: 'delete' },
  
  // Roles
  { name: 'roles:read', resource: 'roles', action: 'read' },
  { name: 'roles:write', resource: 'roles', action: 'write' },
  { name: 'roles:delete', resource: 'roles', action: 'delete' },
  
  // Permissions
  { name: 'permissions:read', resource: 'permissions', action: 'read' },
  { name: 'permissions:write', resource: 'permissions', action: 'write' },
  
  // System
  { name: 'system:seed', resource: 'system', action: 'seed' },
];
```

### Default Roles

```typescript
const DEFAULT_ROLES = [
  {
    name: 'super-admin',
    description: 'Full system access',
    permissions: ['*'], // All permissions
  },
  {
    name: 'admin',
    description: 'Administrative access',
    permissions: [
      'users:read', 'users:write', 'users:delete',
      'roles:read', 'roles:write',
      'permissions:read',
    ],
  },
  {
    name: 'user',
    description: 'Standard user access',
    permissions: ['users:read'],
  },
];
```

---

## API Endpoints

### Public Endpoints (No Authentication)

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/v1/auth/login` | User login |
| POST | `/api/v1/auth/register` | User registration (if enabled) |
| POST | `/api/v1/auth/refresh-token` | Refresh access token |
| POST | `/api/v1/auth/forgot-password` | Request password reset |
| POST | `/api/v1/auth/reset-password` | Reset password with token |
| GET | `/api/v1/health` | Health check |

### Protected Endpoints (Authentication Required)

| Method | Endpoint | Required Permission |
|--------|----------|---------------------|
| GET | `/api/v1/auth/profile` | (any authenticated user) |
| PATCH | `/api/v1/auth/profile` | (any authenticated user) |
| POST | `/api/v1/auth/change-password` | (any authenticated user) |
| POST | `/api/v1/auth/logout` | (any authenticated user) |
| GET | `/api/v1/users` | `users:read` |
| GET | `/api/v1/users/:id` | `users:read` |
| POST | `/api/v1/users` | `users:write` |
| PATCH | `/api/v1/users/:id` | `users:write` |
| DELETE | `/api/v1/users/:id` | `users:delete` |
| GET | `/api/v1/roles` | `roles:read` |
| POST | `/api/v1/roles` | `roles:write` |
| DELETE | `/api/v1/roles/:id` | `roles:delete` |
| GET | `/api/v1/permissions` | `permissions:read` |

---

## Implementation Guide

### Using the @RequirePermissions Decorator

```typescript
import { Controller, Get, Post, Patch, Delete } from '@nestjs/common';
import { RequirePermissions } from '@/common/decorators/permissions.decorator';

@Controller('users')
export class UsersController {
  @Get()
  @RequirePermissions('users:read')
  findAll() {
    // ...
  }

  @Post()
  @RequirePermissions('users:write')
  create() {
    // ...
  }

  @Patch(':id')
  @RequirePermissions('users:write')
  update() {
    // ...
  }

  @Delete(':id')
  @RequirePermissions('users:delete')
  delete() {
    // ...
  }
}
```

### Multiple Permissions (AND logic)

```typescript
@RequirePermissions('users:write', 'roles:read')
assignRole() {
  // Requires BOTH permissions
}
```

### Multiple Permissions (OR logic)

```typescript
@RequirePermissionsAny('admin:manage', 'users:write')
updateUser() {
  // Requires ANY of the permissions
}
```

### Getting Current User

```typescript
import { CurrentUser } from '@/common/decorators/current-user.decorator';

@Get('profile')
getProfile(@CurrentUser() user: JwtPayload) {
  return user;
}
```

---

## Security Best Practices

### Password Requirements

| Requirement | Minimum |
|-------------|---------|
| Length | 8 characters |
| Uppercase | 1 character |
| Lowercase | 1 character |
| Number | 1 character |
| Special Character | 1 character |

### Security Measures

1. **Password Hashing**: Use bcrypt with salt rounds of 12+
2. **Rate Limiting**: Limit login attempts (5 per minute)
3. **Account Lockout**: Lock after 5 failed attempts
4. **Token Blacklisting**: Maintain blacklist for revoked tokens
5. **HTTPS Only**: All traffic must use HTTPS
6. **Secure Headers**: Implement security headers

### Token Security

```typescript
// DO
const token = jwt.sign(payload, secret, {
  expiresIn: '15m',
  issuer: 'stms-api',
  audience: 'stms-client',
});

// DON'T
const token = jwt.sign(payload, secret); // No expiration!
```

### Environment Variables

```env
# JWT Configuration
JWT_SECRET=your-super-secret-key-at-least-256-bits
JWT_ACCESS_EXPIRATION=15m
JWT_REFRESH_EXPIRATION=7d

# Never commit actual secrets!
```

---

## Error Responses

### Authentication Errors

```json
{
  "success": false,
  "message": "Authentication failed",
  "error": {
    "code": "AUTHENTICATION_ERROR",
    "details": "Invalid email or password"
  }
}
```

### Authorization Errors

```json
{
  "success": false,
  "message": "Access denied",
  "error": {
    "code": "AUTHORIZATION_ERROR",
    "details": "You do not have permission to access this resource",
    "requiredPermissions": ["users:delete"]
  }
}
```

### Token Errors

| Error | Status | Code |
|-------|--------|------|
| Missing token | 401 | `TOKEN_MISSING` |
| Invalid token | 401 | `TOKEN_INVALID` |
| Expired token | 401 | `TOKEN_EXPIRED` |
| Revoked token | 401 | `TOKEN_REVOKED` |

---

## Related Documentation

- [API Guidelines](./api-guidelines.md)
- [HTTP Status Codes](./status-codes.md)
- [Error Handling](./error-handling.md)
