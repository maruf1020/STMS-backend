import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '@/modules/prisma/prisma.service';
import * as bcrypt from 'bcrypt';

/**
 * Default permissions to seed
 */
const DEFAULT_PERMISSIONS = [
  // Users permissions
  { name: 'users.read', resource: 'users', action: 'read', description: 'View users' },
  { name: 'users.create', resource: 'users', action: 'create', description: 'Create users' },
  { name: 'users.update', resource: 'users', action: 'update', description: 'Update users' },
  { name: 'users.delete', resource: 'users', action: 'delete', description: 'Delete users' },

  // Roles permissions
  { name: 'roles.read', resource: 'roles', action: 'read', description: 'View roles' },
  { name: 'roles.create', resource: 'roles', action: 'create', description: 'Create roles' },
  { name: 'roles.update', resource: 'roles', action: 'update', description: 'Update roles' },
  { name: 'roles.delete', resource: 'roles', action: 'delete', description: 'Delete roles' },

  // Permissions permissions
  { name: 'permissions.read', resource: 'permissions', action: 'read', description: 'View permissions' },
  { name: 'permissions.create', resource: 'permissions', action: 'create', description: 'Create permissions' },
  { name: 'permissions.update', resource: 'permissions', action: 'update', description: 'Update permissions' },
  { name: 'permissions.delete', resource: 'permissions', action: 'delete', description: 'Delete permissions' },
];

/**
 * Default roles to seed
 */
const DEFAULT_ROLES = [
  {
    name: 'super_admin',
    description: 'Super Administrator with all permissions',
    permissions: DEFAULT_PERMISSIONS.map((p) => p.name),
  },
  {
    name: 'admin',
    description: 'Administrator with management permissions',
    permissions: [
      'users.read',
      'users.create',
      'users.update',
      'roles.read',
      'permissions.read',
    ],
  },
  {
    name: 'user',
    description: 'Regular user with basic permissions',
    permissions: ['users.read'],
  },
];

@Injectable()
export class SeedService implements OnModuleInit {
  private readonly logger = new Logger(SeedService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
  ) {}

  async onModuleInit() {
    const shouldSeed = this.configService.get<string>('NODE_ENV') !== 'production';
    
    if (shouldSeed) {
      await this.seed();
    }
  }

  /**
   * Run the database seeding
   */
  async seed(): Promise<void> {
    this.logger.log('Starting database seeding...');

    try {
      await this.seedPermissions();
      await this.seedRoles();
      await this.seedDefaultAdmin();

      this.logger.log('Database seeding completed successfully');
    } catch (error) {
      this.logger.error('Database seeding failed', error);
      throw error;
    }
  }

  /**
   * Seed permissions
   */
  private async seedPermissions(): Promise<void> {
    this.logger.log('Seeding permissions...');

    for (const permission of DEFAULT_PERMISSIONS) {
      await this.prisma.permission.upsert({
        where: { name: permission.name },
        update: {},
        create: permission,
      });
    }

    this.logger.log(`Seeded ${DEFAULT_PERMISSIONS.length} permissions`);
  }

  /**
   * Seed roles with permissions
   */
  private async seedRoles(): Promise<void> {
    this.logger.log('Seeding roles...');

    for (const roleData of DEFAULT_ROLES) {
      const { permissions, ...role } = roleData;

      // Create or update role
      const createdRole = await this.prisma.role.upsert({
        where: { name: role.name },
        update: { description: role.description },
        create: role,
      });

      // Get permission IDs
      const permissionRecords = await this.prisma.permission.findMany({
        where: {
          name: { in: permissions },
        },
        select: { id: true },
      });

      // Remove existing role permissions
      await this.prisma.rolePermission.deleteMany({
        where: { roleId: createdRole.id },
      });

      // Create new role permissions
      await this.prisma.rolePermission.createMany({
        data: permissionRecords.map((p) => ({
          roleId: createdRole.id,
          permissionId: p.id,
        })),
      });
    }

    this.logger.log(`Seeded ${DEFAULT_ROLES.length} roles`);
  }

  /**
   * Seed default admin user
   */
  private async seedDefaultAdmin(): Promise<void> {
    const adminEmail = this.configService.get<string>('ADMIN_EMAIL') || 'admin@stms.com';
    const adminPassword = this.configService.get<string>('ADMIN_PASSWORD') || 'Admin@123';
    const adminUsername = this.configService.get<string>('ADMIN_USERNAME') || 'admin';

    this.logger.log('Seeding default admin user...');

    // Check if admin already exists
    const existingAdmin = await this.prisma.user.findFirst({
      where: {
        OR: [{ email: adminEmail }, { username: adminUsername }],
      },
    });

    if (existingAdmin) {
      this.logger.log('Admin user already exists, skipping...');
      return;
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(adminPassword, 10);

    // Create admin user
    const admin = await this.prisma.user.create({
      data: {
        email: adminEmail,
        username: adminUsername,
        password: hashedPassword,
        firstName: 'System',
        lastName: 'Administrator',
        isActive: true,
      },
    });

    // Get super_admin role
    const superAdminRole = await this.prisma.role.findUnique({
      where: { name: 'super_admin' },
    });

    if (superAdminRole) {
      await this.prisma.userRole.create({
        data: {
          userId: admin.id,
          roleId: superAdminRole.id,
        },
      });
    }

    this.logger.log(`Created default admin user: ${adminEmail}`);
  }

  /**
   * Reset the database (for development only)
   */
  async reset(): Promise<void> {
    const isDev = this.configService.get<string>('NODE_ENV') === 'development';

    if (!isDev) {
      throw new Error('Database reset is only allowed in development mode');
    }

    this.logger.warn('Resetting database...');

    // Delete all data in order (respecting foreign keys)
    await this.prisma.refreshToken.deleteMany();
    await this.prisma.userRole.deleteMany();
    await this.prisma.rolePermission.deleteMany();
    await this.prisma.user.deleteMany();
    await this.prisma.role.deleteMany();
    await this.prisma.permission.deleteMany();

    this.logger.warn('Database reset completed');

    // Re-seed
    await this.seed();
  }
}
