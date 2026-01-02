# HTTP Status Codes

## Table of Contents

1. [Overview](#overview)
2. [Success Codes (2xx)](#success-codes-2xx)
3. [Client Error Codes (4xx)](#client-error-codes-4xx)
4. [Server Error Codes (5xx)](#server-error-codes-5xx)
5. [Status Code Decision Guide](#status-code-decision-guide)
6. [Usage Examples](#usage-examples)

---

## Overview

This document defines when each HTTP status code should be used in the STMS API. Following these conventions ensures consistency across all endpoints and improves API usability.

### Standards Reference

- **RFC 9110**: HTTP Semantics
- **RFC 7231**: HTTP/1.1 Semantics and Content

---

## Success Codes (2xx)

### 200 OK

**When to use:**
- GET requests that successfully retrieve data
- PATCH requests that successfully update data
- DELETE requests that complete successfully (if returning content)
- POST requests for actions that don't create new resources

**Examples:**
```http
GET /api/v1/users/123        → 200 (user found)
PATCH /api/v1/users/123      → 200 (user updated)
POST /api/v1/auth/login      → 200 (login successful)
DELETE /api/v1/users/123     → 200 (if returning deleted item)
```

**Response:**
```json
{
  "success": true,
  "message": "User retrieved successfully",
  "data": { ... }
}
```

---

### 201 Created

**When to use:**
- POST requests that successfully create a new resource
- PUT requests that create a new resource (when the resource didn't exist)

**Examples:**
```http
POST /api/v1/users           → 201 (user created)
POST /api/v1/roles           → 201 (role created)
```

**Response:**
```json
{
  "success": true,
  "message": "User created successfully",
  "data": {
    "id": "new-uuid",
    "name": "John Doe",
    ...
  }
}
```

**Required Headers:**
```http
Location: /api/v1/users/new-uuid
```

---

### 204 No Content

**When to use:**
- DELETE requests that complete successfully (no content to return)
- PUT/PATCH requests when no response body is needed
- Successful operations with no data to return

**Examples:**
```http
DELETE /api/v1/users/123     → 204 (user deleted, no body)
POST /api/v1/auth/logout     → 204 (logged out)
```

**Response:** *No body*

---

## Client Error Codes (4xx)

### 400 Bad Request

**When to use:**
- Malformed JSON syntax
- Invalid request format
- Business logic validation failures
- Invalid query parameters
- Missing required fields (when not covered by 422)

**Examples:**
```http
POST /api/v1/users           → 400 (invalid JSON)
GET /api/v1/users?page=-1    → 400 (invalid query param)
POST /api/v1/users           → 400 (duplicate email - business logic)
```

**Response:**
```json
{
  "success": false,
  "message": "Bad request",
  "error": {
    "code": "BAD_REQUEST",
    "details": "Invalid JSON syntax at position 45"
  }
}
```

---

### 401 Unauthorized

**When to use:**
- Missing authentication token
- Invalid authentication token
- Expired authentication token
- Invalid credentials (login)

**Examples:**
```http
GET /api/v1/users            → 401 (no token provided)
GET /api/v1/users            → 401 (invalid token)
POST /api/v1/auth/login      → 401 (wrong password)
```

**Response:**
```json
{
  "success": false,
  "message": "Unauthorized",
  "error": {
    "code": "UNAUTHORIZED",
    "details": "Authentication token is missing or invalid"
  }
}
```

**Note:** Use 401 for authentication issues, not authorization issues.

---

### 403 Forbidden

**When to use:**
- User is authenticated but lacks required permissions
- Resource access is forbidden for the current user
- Account is disabled or locked
- IP address is blocked

**Examples:**
```http
DELETE /api/v1/users/123     → 403 (no delete permission)
GET /api/v1/admin/settings   → 403 (not an admin)
POST /api/v1/users           → 403 (account disabled)
```

**Response:**
```json
{
  "success": false,
  "message": "Forbidden",
  "error": {
    "code": "FORBIDDEN",
    "details": "You do not have permission to perform this action",
    "requiredPermissions": ["users:delete"]
  }
}
```

---

### 404 Not Found

**When to use:**
- Resource with specified ID does not exist
- Endpoint does not exist
- Resource was deleted

**Examples:**
```http
GET /api/v1/users/999        → 404 (user not found)
GET /api/v1/invalid-route    → 404 (route not found)
DELETE /api/v1/users/999     → 404 (user doesn't exist)
```

**Response:**
```json
{
  "success": false,
  "message": "Not found",
  "error": {
    "code": "NOT_FOUND",
    "details": "User with ID '999' not found"
  }
}
```

---

### 405 Method Not Allowed

**When to use:**
- HTTP method is not supported for the endpoint
- Valid endpoint, wrong method

**Examples:**
```http
DELETE /api/v1/auth/login    → 405 (POST only)
PUT /api/v1/users            → 405 (list endpoint, no PUT)
```

**Response:**
```json
{
  "success": false,
  "message": "Method not allowed",
  "error": {
    "code": "METHOD_NOT_ALLOWED",
    "details": "DELETE method is not allowed for this endpoint",
    "allowedMethods": ["POST"]
  }
}
```

**Required Headers:**
```http
Allow: POST
```

---

### 409 Conflict

**When to use:**
- Resource conflict (e.g., duplicate unique field)
- Concurrent modification conflict
- State conflict

**Examples:**
```http
POST /api/v1/users           → 409 (email already exists)
PATCH /api/v1/users/123      → 409 (version conflict)
DELETE /api/v1/roles/123     → 409 (role has users assigned)
```

**Response:**
```json
{
  "success": false,
  "message": "Conflict",
  "error": {
    "code": "CONFLICT",
    "details": "A user with email 'john@example.com' already exists"
  }
}
```

---

### 415 Unsupported Media Type

**When to use:**
- Request Content-Type is not supported
- Request body format is not acceptable

**Examples:**
```http
POST /api/v1/users           → 415 (Content-Type: text/xml)
```

**Response:**
```json
{
  "success": false,
  "message": "Unsupported media type",
  "error": {
    "code": "UNSUPPORTED_MEDIA_TYPE",
    "details": "Content-Type 'text/xml' is not supported. Use 'application/json'"
  }
}
```

---

### 422 Unprocessable Entity

**When to use:**
- Request body is valid JSON but fails validation
- Semantic validation errors
- Field-level validation failures

**Examples:**
```http
POST /api/v1/users           → 422 (email format invalid)
PATCH /api/v1/users/123      → 422 (phone number too short)
```

**Response:**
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
        "code": "INVALID_FORMAT",
        "value": "not-an-email"
      },
      {
        "field": "phoneNumber",
        "message": "Phone number must be at least 10 characters",
        "code": "MIN_LENGTH",
        "value": "123"
      }
    ]
  }
}
```

---

### 429 Too Many Requests

**When to use:**
- Rate limit exceeded
- Too many failed login attempts
- Throttling applied

**Examples:**
```http
POST /api/v1/auth/login      → 429 (too many login attempts)
GET /api/v1/users            → 429 (rate limit exceeded)
```

**Response:**
```json
{
  "success": false,
  "message": "Too many requests",
  "error": {
    "code": "RATE_LIMIT_EXCEEDED",
    "details": "You have exceeded the rate limit. Please try again later.",
    "retryAfter": 60
  }
}
```

**Required Headers:**
```http
Retry-After: 60
X-RateLimit-Limit: 100
X-RateLimit-Remaining: 0
X-RateLimit-Reset: 1705313100
```

---

## Server Error Codes (5xx)

### 500 Internal Server Error

**When to use:**
- Unhandled exceptions
- Unexpected server errors
- Database connection failures
- Third-party service failures

**Examples:**
```http
GET /api/v1/users            → 500 (database connection lost)
POST /api/v1/users           → 500 (unexpected exception)
```

**Response:**
```json
{
  "success": false,
  "message": "Internal server error",
  "error": {
    "code": "INTERNAL_ERROR",
    "details": "An unexpected error occurred. Please try again later.",
    "referenceId": "ERR-123456"
  }
}
```

**Note:** Never expose internal error details in production.

---

### 502 Bad Gateway

**When to use:**
- Upstream service returned invalid response
- Proxy received invalid response

**Response:**
```json
{
  "success": false,
  "message": "Bad gateway",
  "error": {
    "code": "BAD_GATEWAY",
    "details": "The upstream service returned an invalid response"
  }
}
```

---

### 503 Service Unavailable

**When to use:**
- Server is temporarily unavailable
- Maintenance mode
- Server overloaded

**Examples:**
```http
GET /api/v1/users            → 503 (maintenance mode)
```

**Response:**
```json
{
  "success": false,
  "message": "Service unavailable",
  "error": {
    "code": "SERVICE_UNAVAILABLE",
    "details": "The service is temporarily unavailable. Please try again later.",
    "retryAfter": 300
  }
}
```

**Required Headers:**
```http
Retry-After: 300
```

---

### 504 Gateway Timeout

**When to use:**
- Upstream service timeout
- Request took too long

**Response:**
```json
{
  "success": false,
  "message": "Gateway timeout",
  "error": {
    "code": "GATEWAY_TIMEOUT",
    "details": "The request timed out. Please try again later."
  }
}
```

---

## Status Code Decision Guide

### Flowchart for Choosing Status Codes

```
Request received
       │
       ▼
   Valid JSON? ──No──▶ 400 Bad Request
       │
      Yes
       │
       ▼
  Auth required? ──Yes──▶ Token present? ──No──▶ 401 Unauthorized
       │                        │
      No                      Yes
       │                        │
       ▼                        ▼
   Endpoint              Token valid? ──No──▶ 401 Unauthorized
    exists?                     │
       │                       Yes
      No                        │
       │                        ▼
       ▼                Has permission? ──No──▶ 403 Forbidden
   404 Not                      │
    Found                      Yes
                                │
                                ▼
                        Valid method? ──No──▶ 405 Method Not Allowed
                                │
                               Yes
                                │
                                ▼
                         Valid body? ──No──▶ 422 Validation Error
                                │
                               Yes
                                │
                                ▼
                        Resource exists? ──No──▶ 404 Not Found (for GET/PATCH/DELETE)
                                │
                               Yes
                                │
                                ▼
                          Conflict? ──Yes──▶ 409 Conflict
                                │
                               No
                                │
                                ▼
                        Success! ──▶ 200/201/204
```

### Quick Reference Table

| Scenario | Status Code |
|----------|-------------|
| Success - GET single item | 200 |
| Success - GET list | 200 |
| Success - POST create | 201 |
| Success - PATCH update | 200 |
| Success - DELETE | 204 |
| Invalid JSON syntax | 400 |
| Invalid query parameters | 400 |
| Missing auth token | 401 |
| Invalid auth token | 401 |
| Expired auth token | 401 |
| Wrong password | 401 |
| Missing permission | 403 |
| Account disabled | 403 |
| Resource not found | 404 |
| Wrong HTTP method | 405 |
| Duplicate unique field | 409 |
| Wrong Content-Type | 415 |
| Validation error | 422 |
| Rate limit exceeded | 429 |
| Server exception | 500 |
| Maintenance mode | 503 |

---

## Usage Examples

### Controller Implementation

```typescript
import { HttpStatus } from '@nestjs/common';

@Post()
async create(@Body() dto: CreateUserDto) {
  // Validation errors are handled by pipes → 422
  
  const existing = await this.usersService.findByEmail(dto.email);
  if (existing) {
    // Conflict → 409
    throw new ConflictException('Email already exists');
  }
  
  const user = await this.usersService.create(dto);
  // Success → 201
  return {
    statusCode: HttpStatus.CREATED,
    message: 'User created successfully',
    data: user,
  };
}

@Get(':id')
async findOne(@Param('id') id: string) {
  const user = await this.usersService.findById(id);
  if (!user) {
    // Not found → 404
    throw new NotFoundException(`User with ID ${id} not found`);
  }
  // Success → 200
  return {
    statusCode: HttpStatus.OK,
    message: 'User retrieved successfully',
    data: user,
  };
}

@Delete(':id')
@HttpCode(HttpStatus.NO_CONTENT)
async remove(@Param('id') id: string) {
  await this.usersService.remove(id);
  // Success → 204 (no body)
}
```

---

## Related Documentation

- [API Guidelines](./api-guidelines.md)
- [Authentication & Authorization](./auth.md)
- [Error Handling](./error-handling.md)
