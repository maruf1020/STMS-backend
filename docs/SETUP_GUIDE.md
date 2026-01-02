# STMS Backend - Setup Guide

## 📋 Prerequisites

- Node.js 24.x
- Docker & Docker Compose
- npm or yarn

## 🚀 Quick Start

### 1. Clone and Install

```bash
# Install dependencies
npm install

# Generate Prisma Client
npx prisma generate
```

### 2. Environment Setup

Copy `.env.example` to `.env` (already configured with defaults):

```env
# Application
NODE_ENV=development
PORT=3000
API_VERSION=1

# Database
DATABASE_URL="postgresql://stms:stms_password@localhost:5432/stms_db?schema=public"

# JWT
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
JWT_ACCESS_TOKEN_EXPIRY=900000
JWT_REFRESH_TOKEN_EXPIRY=604800000

# pgAdmin
PGADMIN_EMAIL=admin@stms.com
PGADMIN_PASSWORD=admin123
PGADMIN_PORT=5050
```

### 3. Start Docker Services

```bash
# Start PostgreSQL and pgAdmin
docker compose up -d

# View logs
docker compose logs -f
```

### 4. Database Migration & Seeding

```bash
# Run migrations
npx prisma migrate dev --name init

# Database will be automatically seeded on first run
```

### 5. Start Application

```bash
# Development mode
npm run start:dev

# Production build
npm run build
npm run start:prod
```

## 🔐 Access Credentials

### **Admin User** (Default)
- **Email:** admin@stms.com
- **Password:** Admin@123
- **Username:** admin

### **pgAdmin** (http://localhost:5050)
- **Email:** admin@stms.com
- **Password:** admin123

### **PostgreSQL Database**
To connect from pgAdmin or any database client:

#### From Host Machine:
- **Host:** localhost
- **Port:** 5432
- **Database:** stms_db
- **Username:** stms
- **Password:** stms_password

#### From Docker Network:
- **Host:** stms-postgres
- **Port:** 5432
- **Database:** stms_db
- **Username:** stms
- **Password:** stms_password

## 📚 API Documentation

- **Base URL:** http://localhost:3000/api/v1
- **Swagger UI:** http://localhost:3000/docs
- **Health Check:** http://localhost:3000/api/v1/health

## 🧪 Testing with Postman

1. Import the collection: `postman/STMS-API.postman_collection.json`
2. Run the **Login** request first to get access token
3. Token will be automatically saved for subsequent requests

## 📖 Available Endpoints

### Authentication
- `POST /api/v1/auth/login` - Login
- `POST /api/v1/auth/refresh-token` - Refresh access token
- `POST /api/v1/auth/logout` - Logout
- `GET /api/v1/auth/profile` - Get profile
- `PATCH /api/v1/auth/profile` - Update profile
- `POST /api/v1/auth/change-password` - Change password

### Users
- `GET /api/v1/users` - Get all users (paginated)
- `GET /api/v1/users/:id` - Get user by ID
- `POST /api/v1/users` - Create user
- `PATCH /api/v1/users/:id` - Update user
- `DELETE /api/v1/users/:id` - Delete user
- `POST /api/v1/users/:id/roles` - Assign roles to user

### Roles
- `GET /api/v1/roles` - Get all roles (paginated)
- `GET /api/v1/roles/:id` - Get role by ID
- `POST /api/v1/roles` - Create role
- `PUT /api/v1/roles/:id` - Replace role
- `PATCH /api/v1/roles/:id` - Update role
- `DELETE /api/v1/roles/:id` - Delete role
- `PUT /api/v1/roles/:id/permissions` - Update role permissions
- `GET /api/v1/roles/:id/permissions` - Get role permissions

### Permissions
- `GET /api/v1/permissions` - Get all permissions (paginated)
- `GET /api/v1/permissions/resources` - Get unique resources
- `GET /api/v1/permissions/actions` - Get unique actions
- `GET /api/v1/permissions/:id` - Get permission by ID
- `POST /api/v1/permissions` - Create permission
- `PUT /api/v1/permissions/:id` - Replace permission
- `PATCH /api/v1/permissions/:id` - Update permission
- `DELETE /api/v1/permissions/:id` - Delete permission

### Health
- `GET /api/v1/health` - Basic health check
- `GET /api/v1/health/live` - Liveness probe
- `GET /api/v1/health/ready` - Readiness probe

## 🎭 Default Roles & Permissions

### Roles
1. **Admin** - Full system access (all 12 permissions)
2. **Manager** - User and role management (5 permissions)
3. **User** - Read-only access (1 permission)

### Permissions (12 Total)
**Users:**
- users:read
- users:create
- users:update
- users:delete

**Roles:**
- roles:read
- roles:create
- roles:update
- roles:delete

**Permissions:**
- permissions:read
- permissions:create
- permissions:update
- permissions:delete

## 🔧 pgAdmin - Adding Database Connection

If the database is not pre-configured in pgAdmin:

1. Login to pgAdmin (http://localhost:5050)
2. Right-click "Servers" → "Register" → "Server"
3. **General Tab:**
   - Name: `STMS Database`
4. **Connection Tab:**
   - Host: `stms-postgres`
   - Port: `5432`
   - Maintenance database: `stms_db`
   - Username: `stms`
   - Password: `stms_password`
5. Click "Save"

## 🐳 Docker Commands

```bash
# Start all services
docker compose up -d

# Stop all services
docker compose down

# View logs
docker compose logs -f

# Restart specific service
docker compose restart postgres
docker compose restart pgadmin

# Remove volumes (clean slate)
docker compose down -v
```

## 🛠️ Development Commands

```bash
# Install dependencies
npm install

# Generate Prisma Client
npx prisma generate

# Create migration
npx prisma migrate dev --name migration_name

# Reset database (WARNING: Deletes all data)
npx prisma migrate reset

# View database in browser
npx prisma studio

# Build application
npm run build

# Run tests
npm run test
npm run test:e2e
npm run test:cov

# Lint & Format
npm run lint
npm run format
```

## 📁 Project Structure

```
STMS-backend/
├── src/
│   ├── modules/
│   │   ├── auth/          # Authentication & JWT
│   │   ├── users/         # User management
│   │   ├── roles/         # Role management
│   │   ├── permissions/   # Permission management
│   │   ├── prisma/        # Prisma service
│   │   ├── seed/          # Database seeding
│   │   └── health/        # Health checks
│   ├── common/
│   │   ├── decorators/    # Custom decorators
│   │   ├── guards/        # Auth & permission guards
│   │   ├── filters/       # Exception filters
│   │   └── interfaces/    # Shared interfaces
│   ├── main.ts            # Application entry
│   └── app.module.ts      # Root module
├── prisma/
│   ├── schema.prisma      # Database schema
│   └── migrations/        # Migration files
├── prisma.config.ts       # Prisma 7 config
├── postman/               # Postman collections
├── docs/                  # Documentation
├── docker-compose.yml     # Production compose
└── docker-compose.dev.yml # Development compose
```

## 🚨 Troubleshooting

### Database Connection Failed
```bash
# Check if PostgreSQL is running
docker compose ps

# View PostgreSQL logs
docker compose logs postgres

# Restart PostgreSQL
docker compose restart postgres
```

### pgAdmin Login Issues
```bash
# Remove pgAdmin volume and restart
docker compose down pgadmin
docker volume rm stms-backend_pgadmin_data
docker compose up -d pgadmin
```

### Port Already in Use
```bash
# Change ports in docker-compose.yml or .env
# PostgreSQL: POSTGRES_PORT=5433
# pgAdmin: PGADMIN_PORT=5051
# API: PORT=3001
```

### Prisma Client Not Generated
```bash
npx prisma generate
```

### Migration Issues
```bash
# Reset and re-run migrations
npx prisma migrate reset
npx prisma migrate dev
```

## 📝 License

This project is licensed under the MIT License.

## 👥 Support

For issues and questions, please contact the development team.
