# STMS Backend

Smart Terminal Management System - Backend API

## 🚀 Tech Stack

- **Framework:** NestJS v11 (Express)
- **Language:** TypeScript v5.7
- **Database:** PostgreSQL v16 with Prisma ORM v7
- **Authentication:** JWT (Passport)
- **Authorization:** Permission-based RBAC
- **Documentation:** Swagger/OpenAPI
- **Containerization:** Docker & Docker Compose

## 📋 Prerequisites

- Node.js 20.x or higher
- npm 10.x or higher
- PostgreSQL 16+ (or use Docker)
- Docker & Docker Compose (optional, for containerized deployment)

## 🏗️ Project Structure

```
src/
├── common/                 # Shared utilities
│   ├── constants/          # Application constants
│   ├── decorators/         # Custom decorators
│   ├── dto/                # Common DTOs
│   ├── filters/            # Exception filters
│   ├── guards/             # Auth guards
│   └── interceptors/       # Request/Response interceptors
├── config/                 # Configuration files
├── modules/                # Feature modules
│   ├── auth/               # Authentication module
│   ├── health/             # Health check module
│   ├── permissions/        # Permissions CRUD
│   ├── prisma/             # Database module
│   ├── roles/              # Roles CRUD
│   ├── seed/               # Database seeding
│   └── users/              # Users CRUD
├── app.module.ts           # Root module
└── main.ts                 # Application entry point
```

## 🔧 Installation

### 1. Clone the repository

```bash
git clone <repository-url>
cd STMS-backend
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment

```bash
cp .env.example .env
# Edit .env with your configuration
```

### 4. Set up the database

```bash
# Generate Prisma client
npx prisma generate

# Run migrations
npx prisma migrate dev

# (Optional) Open Prisma Studio
npx prisma studio
```

### 5. Start the application

```bash
# Development
npm run start:dev

# Production
npm run build
npm run start:prod
```

## 🐳 Docker Deployment

### Quick Start (Production)

```bash
# Start all services
docker-compose up -d

# View logs
docker-compose logs -f api

# Stop all services
docker-compose down
```

### Development Mode

```bash
# Start with hot-reload
docker-compose -f docker-compose.yml -f docker-compose.dev.yml up -d
```

### Services

| Service  | Port  | Description                    |
|----------|-------|--------------------------------|
| api      | 3000  | NestJS Backend API             |
| postgres | 5432  | PostgreSQL Database            |
| pgadmin  | 5050  | pgAdmin Database Management UI |

### Accessing Services

- **API:** http://localhost:3000/api/v1
- **Swagger Docs:** http://localhost:3000/api/docs
- **pgAdmin:** http://localhost:5050
  - Email: admin@stms.com
  - Password: admin123

### Connecting to Database via pgAdmin

1. **Login to pgAdmin**
   - Navigate to http://localhost:5050
   - Email: `admin@stms.com`
   - Password: `admin123`

2. **Add Server Connection**
   - Right-click "Servers" in the left panel
   - Click "Register" → "Server"
   
3. **General Tab**
   - Name: `STMS Database` (or any name you prefer)
   
4. **Connection Tab**
   - Host name/address: `stms-postgres` (Docker container name)
   - Port: `5432`
   - Maintenance database: `stms_db`
   - Username: `stms`
   - Password: `stms_password`
   
5. Click **Save**

> **Note:** Use hostname `localhost` if connecting from host machine with a database client other than Docker pgAdmin.

## 📚 API Documentation

Swagger documentation is available at `/api/docs` when the application is running.

### Main Endpoints

| Method | Endpoint                  | Description               |
|--------|---------------------------|---------------------------|
| POST   | /api/v1/auth/login        | User login                |
| POST   | /api/v1/auth/refresh      | Refresh access token      |
| POST   | /api/v1/auth/logout       | User logout               |
| GET    | /api/v1/auth/profile      | Get current user profile  |
| PATCH  | /api/v1/auth/change-password | Change password        |
| GET    | /api/v1/users             | List users (paginated)    |
| POST   | /api/v1/users             | Create user               |
| GET    | /api/v1/users/:id         | Get user by ID            |
| PUT    | /api/v1/users/:id         | Update user               |
| DELETE | /api/v1/users/:id         | Delete user               |
| GET    | /api/v1/roles             | List roles (paginated)    |
| POST   | /api/v1/roles             | Create role               |
| PUT    | /api/v1/roles/:id/permissions | Assign permissions    |
| GET    | /api/v1/permissions       | List permissions          |
| GET    | /api/v1/health            | Health check              |

## 🔐 Authentication & Authorization

### Authentication

All API endpoints (except `/auth/login` and `/health`) require a valid JWT token in the Authorization header:

```
Authorization: Bearer <access_token>
```

### Authorization

The API uses permission-based RBAC. Each endpoint requires specific permissions:

| Permission          | Description            |
|---------------------|------------------------|
| users.read          | View users             |
| users.create        | Create users           |
| users.update        | Update users           |
| users.delete        | Delete users           |
| roles.read          | View roles             |
| roles.create        | Create roles           |
| roles.update        | Update roles/assign permissions |
| roles.delete        | Delete roles           |
| permissions.read    | View permissions       |
| permissions.create  | Create permissions     |
| permissions.update  | Update permissions     |
| permissions.delete  | Delete permissions     |

### Default Roles

| Role        | Permissions                    |
|-------------|--------------------------------|
| super_admin | All permissions                |
| admin       | users.*, roles.read, permissions.read |
| user        | users.read                     |

### Default Admin Account

- **Email:** admin@stms.com
- **Username:** admin
- **Password:** Admin@123

## 🧪 Testing

```bash
# Unit tests
npm run test

# e2e tests
npm run test:e2e

# Test coverage
npm run test:cov
```

## 📝 Scripts

| Script            | Description                    |
|-------------------|--------------------------------|
| npm run start     | Start the application          |
| npm run start:dev | Start in development mode      |
| npm run start:prod| Start in production mode       |
| npm run build     | Build the application          |
| npm run lint      | Run ESLint                     |
| npm run format    | Format code with Prettier      |
| npm run test      | Run unit tests                 |
| npm run test:e2e  | Run e2e tests                  |

## 📄 License

This project is licensed under the MIT License.
