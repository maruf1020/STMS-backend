# API Guidelines & Standards

## Table of Contents

1. [Overview](#overview)
2. [API Design Principles](#api-design-principles)
3. [URL Structure](#url-structure)
4. [HTTP Methods](#http-methods)
5. [Request Standards](#request-standards)
6. [Response Standards](#response-standards)
7. [Pagination, Sorting, Filtering & Search](#pagination-sorting-filtering--search)
8. [Versioning](#versioning)
9. [Naming Conventions](#naming-conventions)
10. [Security](#security)

---

## Overview

This document defines the API standards and conventions for the **Smart Terminal Management System (STMS)** backend. All APIs must follow these guidelines to ensure consistency, maintainability, and adherence to international industry standards.

### Standards Followed

- **RESTful API Design** (RFC 7231)
- **OpenAPI 3.0 Specification** (Swagger)
- **JSON:API Specification** (where applicable)
- **OAuth 2.0 / JWT** (RFC 7519)
- **HTTP Semantics** (RFC 9110)

---

## API Design Principles

### 1. Resource-Oriented Design

APIs are designed around **resources** (nouns), not actions (verbs).

```
✅ GET /api/v1/users
❌ GET /api/v1/getUsers
```

### 2. Stateless

Each request must contain all information needed to process it. The server does not store client context between requests.

### 3. Uniform Interface

- Use standard HTTP methods
- Use standard HTTP status codes
- Use consistent response formats

### 4. HATEOAS (Optional but Recommended)

Include links to related resources in responses when beneficial.

---

## URL Structure

### Base URL

```
https://{domain}/api/v{version}/{resource}
```

### Examples

| Operation | URL | Method |
|-----------|-----|--------|
| List all users | `/api/v1/users` | GET |
| Get single user | `/api/v1/users/:id` | GET |
| Create user | `/api/v1/users` | POST |
| Update user | `/api/v1/users/:id` | PATCH |
| Replace user | `/api/v1/users/:id` | PUT |
| Delete user | `/api/v1/users/:id` | DELETE |

### URL Conventions

1. **Use lowercase letters** - `/api/v1/users` not `/api/v1/Users`
2. **Use hyphens for multi-word resources** - `/api/v1/user-roles` not `/api/v1/userRoles`
3. **Use plural nouns** - `/api/v1/users` not `/api/v1/user`
4. **Avoid trailing slashes** - `/api/v1/users` not `/api/v1/users/`
5. **Use path parameters for IDs** - `/api/v1/users/:id`
6. **Use query parameters for filtering** - `/api/v1/users?status=active`

### Nested Resources

For related resources, use nested paths:

```
GET /api/v1/users/:userId/roles        # Get roles for a user
GET /api/v1/roles/:roleId/permissions  # Get permissions for a role
```

---

## HTTP Methods

### Standard Methods

| Method | Operation | Idempotent | Safe | Request Body | Response Body |
|--------|-----------|------------|------|--------------|---------------|
| GET | Read/Retrieve | Yes | Yes | No | Yes |
| POST | Create | No | No | Yes | Yes |
| PUT | Full Update/Replace | Yes | No | Yes | Yes |
| PATCH | Partial Update | No | No | Yes | Yes |
| DELETE | Remove | Yes | No | No | No/Optional |

### Method Usage

#### GET - Retrieve Resource(s)

```http
GET /api/v1/users
GET /api/v1/users/123
```

#### POST - Create Resource

```http
POST /api/v1/users
Content-Type: application/json

{
  "name": "John Doe",
  "email": "john@example.com"
}
```

#### PUT - Full Update (Replace)

```http
PUT /api/v1/users/123
Content-Type: application/json

{
  "name": "John Doe Updated",
  "email": "john.updated@example.com",
  "phoneNumber": "+1234567890"
}
```

#### PATCH - Partial Update

```http
PATCH /api/v1/users/123
Content-Type: application/json

{
  "name": "John Doe Updated"
}
```

#### DELETE - Remove Resource

```http
DELETE /api/v1/users/123
```

---

## Request Standards

### Headers

All requests must include:

```http
Content-Type: application/json
Accept: application/json
Authorization: Bearer <token>
```

### Optional Headers

```http
X-Request-ID: <uuid>           # For request tracing
X-Correlation-ID: <uuid>       # For distributed tracing
Accept-Language: en-US         # For internationalization
```

### Request Body Format

```json
{
  "fieldName": "value",
  "nestedObject": {
    "property": "value"
  },
  "arrayField": ["item1", "item2"]
}
```

### Field Naming Convention

- Use **camelCase** for all field names
- Be consistent across all endpoints

```json
✅ { "firstName": "John", "lastName": "Doe", "phoneNumber": "+123" }
❌ { "first_name": "John", "last-name": "Doe", "PhoneNumber": "+123" }
```

---

## Response Standards

### Success Response Structure

```json
{
  "success": true,
  "message": "Operation completed successfully",
  "data": { ... },
  "meta": {
    "timestamp": "2024-01-15T10:30:00.000Z",
    "requestId": "uuid-v4"
  }
}
```

### Success Response for Single Item

```json
{
  "success": true,
  "message": "User retrieved successfully",
  "data": {
    "id": "uuid",
    "name": "John Doe",
    "email": "john@example.com",
    "phoneNumber": "+1234567890",
    "isActive": true,
    "createdAt": "2024-01-15T10:30:00.000Z",
    "updatedAt": "2024-01-15T10:30:00.000Z"
  },
  "meta": {
    "timestamp": "2024-01-15T10:30:00.000Z",
    "requestId": "550e8400-e29b-41d4-a716-446655440000"
  }
}
```

### Success Response for List (with Pagination)

```json
{
  "success": true,
  "message": "Users retrieved successfully",
  "data": [
    {
      "id": "uuid-1",
      "name": "John Doe",
      "email": "john@example.com"
    },
    {
      "id": "uuid-2",
      "name": "Jane Doe",
      "email": "jane@example.com"
    }
  ],
  "meta": {
    "timestamp": "2024-01-15T10:30:00.000Z",
    "requestId": "550e8400-e29b-41d4-a716-446655440000",
    "pagination": {
      "page": 1,
      "pageSize": 10,
      "totalItems": 100,
      "totalPages": 10,
      "hasNextPage": true,
      "hasPreviousPage": false
    }
  }
}
```

### Error Response Structure

```json
{
  "success": false,
  "message": "Validation failed",
  "error": {
    "code": "VALIDATION_ERROR",
    "details": [
      {
        "field": "email",
        "message": "Email is required",
        "code": "REQUIRED"
      },
      {
        "field": "phoneNumber",
        "message": "Phone number format is invalid",
        "code": "INVALID_FORMAT"
      }
    ]
  },
  "meta": {
    "timestamp": "2024-01-15T10:30:00.000Z",
    "requestId": "550e8400-e29b-41d4-a716-446655440000"
  }
}
```

---

## Pagination, Sorting, Filtering & Search

### Pagination

Use **offset-based pagination** with `page` and `pageSize` query parameters.

```http
GET /api/v1/users?page=1&pageSize=20
```

| Parameter | Type | Default | Max | Description |
|-----------|------|---------|-----|-------------|
| page | number | 1 | - | Current page number (1-indexed) |
| pageSize | number | 10 | 100 | Items per page |

### Sorting

Use `sortBy` and `sortOrder` query parameters.

```http
GET /api/v1/users?sortBy=createdAt&sortOrder=desc
GET /api/v1/users?sortBy=name&sortOrder=asc
```

| Parameter | Type | Default | Values | Description |
|-----------|------|---------|--------|-------------|
| sortBy | string | createdAt | Any field | Field to sort by |
| sortOrder | string | desc | asc, desc | Sort direction |

### Filtering

Use field names as query parameters with operators.

```http
GET /api/v1/users?isActive=true
GET /api/v1/users?status=active&role=admin
GET /api/v1/users?createdAt[gte]=2024-01-01
```

#### Filter Operators

| Operator | Description | Example |
|----------|-------------|---------|
| (none) | Equals | `status=active` |
| `[ne]` | Not equals | `status[ne]=inactive` |
| `[gt]` | Greater than | `age[gt]=18` |
| `[gte]` | Greater than or equal | `createdAt[gte]=2024-01-01` |
| `[lt]` | Less than | `age[lt]=65` |
| `[lte]` | Less than or equal | `updatedAt[lte]=2024-12-31` |
| `[in]` | In array | `status[in]=active,pending` |
| `[nin]` | Not in array | `status[nin]=deleted,archived` |

### Search

Use the `search` query parameter for full-text search across predefined fields.

```http
GET /api/v1/users?search=john
```

Each resource defines its searchable fields:

- **Users**: `name`, `email`, `phoneNumber`
- **Roles**: `name`, `description`
- **Permissions**: `name`, `description`, `action`

### Combined Example

```http
GET /api/v1/users?page=2&pageSize=20&sortBy=name&sortOrder=asc&isActive=true&search=john
```

---

## Versioning

### URL Versioning (Recommended)

```
/api/v1/users
/api/v2/users
```

### Version Lifecycle

| Version State | Description |
|--------------|-------------|
| Current | Active development, new features added |
| Supported | Bug fixes only, no new features |
| Deprecated | Sunset announced, migration required |
| Retired | No longer available |

### Deprecation Policy

1. Announce deprecation at least **6 months** before retirement
2. Include `Deprecation` header in responses
3. Provide migration documentation

```http
Deprecation: Sun, 01 Jan 2025 00:00:00 GMT
Sunset: Sun, 01 Jul 2025 00:00:00 GMT
Link: </api/v2/users>; rel="successor-version"
```

---

## Naming Conventions

### URL Naming

| Convention | Example |
|------------|---------|
| Lowercase | `/api/v1/users` |
| Hyphens for spaces | `/api/v1/user-roles` |
| Plural nouns | `/api/v1/permissions` |

### Field Naming

| Convention | Example |
|------------|---------|
| camelCase | `firstName`, `phoneNumber` |
| Boolean prefix | `isActive`, `hasPermission`, `canEdit` |
| Date suffix | `createdAt`, `updatedAt`, `deletedAt` |

### ID Naming

| Resource | ID Field |
|----------|----------|
| Primary Key | `id` |
| Foreign Key | `{resource}Id` (e.g., `userId`, `roleId`) |

---

## Security

### Authentication

All API endpoints (except public ones) require Bearer token authentication.

```http
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

### Public Endpoints (No Auth Required)

- `POST /api/v1/auth/login`
- `POST /api/v1/auth/register` (if enabled)
- `POST /api/v1/auth/refresh-token`
- `GET /api/v1/health`

### Protected Endpoints

All other endpoints require:
1. Valid JWT token
2. Appropriate permissions (checked at controller level)

### Rate Limiting

| Endpoint Type | Limit |
|--------------|-------|
| Public | 100 requests/minute |
| Authenticated | 1000 requests/minute |
| Admin | 5000 requests/minute |

### Security Headers

```http
X-Content-Type-Options: nosniff
X-Frame-Options: DENY
X-XSS-Protection: 1; mode=block
Strict-Transport-Security: max-age=31536000; includeSubDomains
Content-Security-Policy: default-src 'self'
```

---

## Standard API Operations for Resources

For each resource/entity, the following operations are standard:

### 1. Get Single Item

```http
GET /api/v1/{resource}/:id
```

### 2. Get All Items

```http
GET /api/v1/{resource}?page=1&pageSize=10&sortBy=createdAt&sortOrder=desc&search=term&filter=value
```

### 3. Create Item

```http
POST /api/v1/{resource}
```

### 4. Update Item

```http
PATCH /api/v1/{resource}/:id
```

### 5. Delete Item

```http
DELETE /api/v1/{resource}/:id
```

---

## Related Documentation

- [Authentication & Authorization](./auth.md)
- [HTTP Status Codes](./status-codes.md)
- [Error Handling](./error-handling.md)
