import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { PrismaService } from '@/modules/prisma/prisma.service';
import { CreatePermissionDto, UpdatePermissionDto, PermissionQueryDto, PermissionResponseDto } from './dto';
import { Prisma } from '@prisma/client';

@Injectable()
export class PermissionsService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Get all permissions with pagination, sorting, and filtering
   */
  async findAll(query: PermissionQueryDto): Promise<{
    data: PermissionResponseDto[];
    meta: {
      total: number;
      page: number;
      pageSize: number;
      totalPages: number;
    };
  }> {
    const {
      page = 1,
      pageSize = 10,
      sortBy = 'createdAt',
      sortOrder = 'desc',
      search,
      isActive,
      resource,
      action,
    } = query;

    const skip = (page - 1) * pageSize;

    // Build where clause
    const where: Prisma.PermissionWhereInput = {};

    if (isActive !== undefined) {
      where.isActive = isActive;
    }

    if (resource) {
      where.resource = resource;
    }

    if (action) {
      where.action = action;
    }

    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
        { resource: { contains: search, mode: 'insensitive' } },
        { action: { contains: search, mode: 'insensitive' } },
      ];
    }

    // Execute query
    const [permissions, total] = await Promise.all([
      this.prisma.permission.findMany({
        where,
        orderBy: { [sortBy]: sortOrder },
        skip,
        take: pageSize,
      }),
      this.prisma.permission.count({ where }),
    ]);

    // Transform response
    const data: PermissionResponseDto[] = permissions.map((permission) => ({
      id: permission.id,
      name: permission.name,
      resource: permission.resource,
      action: permission.action,
      description: permission.description ?? undefined,
      isActive: permission.isActive,
      createdAt: permission.createdAt,
      updatedAt: permission.updatedAt,
    }));

    return {
      data,
      meta: {
        total,
        page,
        pageSize,
        totalPages: Math.ceil(total / pageSize),
      },
    };
  }

  /**
   * Get a single permission by ID
   */
  async findOne(id: string): Promise<PermissionResponseDto> {
    const permission = await this.prisma.permission.findUnique({
      where: { id },
    });

    if (!permission) {
      throw new NotFoundException(`Permission with ID "${id}" not found`);
    }

    return {
      id: permission.id,
      name: permission.name,
      resource: permission.resource,
      action: permission.action,
      description: permission.description ?? undefined,
      isActive: permission.isActive,
      createdAt: permission.createdAt,
      updatedAt: permission.updatedAt,
    };
  }

  /**
   * Create a new permission
   */
  async create(createPermissionDto: CreatePermissionDto): Promise<PermissionResponseDto> {
    // Check if permission with same name already exists
    const existingPermission = await this.prisma.permission.findUnique({
      where: { name: createPermissionDto.name },
    });

    if (existingPermission) {
      throw new ConflictException(`Permission with name "${createPermissionDto.name}" already exists`);
    }

    const permission = await this.prisma.permission.create({
      data: createPermissionDto,
    });

    return {
      id: permission.id,
      name: permission.name,
      resource: permission.resource,
      action: permission.action,
      description: permission.description ?? undefined,
      isActive: permission.isActive,
      createdAt: permission.createdAt,
      updatedAt: permission.updatedAt,
    };
  }

  /**
   * Update an existing permission
   */
  async update(id: string, updatePermissionDto: UpdatePermissionDto): Promise<PermissionResponseDto> {
    // Check if permission exists
    const existingPermission = await this.prisma.permission.findUnique({
      where: { id },
    });

    if (!existingPermission) {
      throw new NotFoundException(`Permission with ID "${id}" not found`);
    }

    // Check for name conflict if name is being updated
    if (updatePermissionDto.name && updatePermissionDto.name !== existingPermission.name) {
      const conflictPermission = await this.prisma.permission.findUnique({
        where: { name: updatePermissionDto.name },
      });

      if (conflictPermission) {
        throw new ConflictException(`Permission with name "${updatePermissionDto.name}" already exists`);
      }
    }

    const permission = await this.prisma.permission.update({
      where: { id },
      data: updatePermissionDto,
    });

    return {
      id: permission.id,
      name: permission.name,
      resource: permission.resource,
      action: permission.action,
      description: permission.description ?? undefined,
      isActive: permission.isActive,
      createdAt: permission.createdAt,
      updatedAt: permission.updatedAt,
    };
  }

  /**
   * Delete a permission
   */
  async remove(id: string): Promise<void> {
    const permission = await this.prisma.permission.findUnique({
      where: { id },
      include: {
        _count: {
          select: {
            rolePermissions: true,
          },
        },
      },
    });

    if (!permission) {
      throw new NotFoundException(`Permission with ID "${id}" not found`);
    }

    // Prevent deletion if permission is assigned to roles
    if (permission._count.rolePermissions > 0) {
      throw new ConflictException(
        `Cannot delete permission "${permission.name}" because it is assigned to ${permission._count.rolePermissions} role(s)`,
      );
    }

    await this.prisma.permission.delete({ where: { id } });
  }

  /**
   * Find permission by name
   */
  async findByName(name: string): Promise<PermissionResponseDto | null> {
    const permission = await this.prisma.permission.findUnique({
      where: { name },
    });

    if (!permission) {
      return null;
    }

    return {
      id: permission.id,
      name: permission.name,
      resource: permission.resource,
      action: permission.action,
      description: permission.description ?? undefined,
      isActive: permission.isActive,
      createdAt: permission.createdAt,
      updatedAt: permission.updatedAt,
    };
  }

  /**
   * Get all unique resources
   */
  async getResources(): Promise<string[]> {
    const permissions = await this.prisma.permission.findMany({
      select: { resource: true },
      distinct: ['resource'],
    });

    return permissions.map((p) => p.resource);
  }

  /**
   * Get all unique actions
   */
  async getActions(): Promise<string[]> {
    const permissions = await this.prisma.permission.findMany({
      select: { action: true },
      distinct: ['action'],
    });

    return permissions.map((p) => p.action);
  }

  /**
   * Create multiple permissions (bulk create)
   */
  async createMany(permissions: CreatePermissionDto[]): Promise<number> {
    const result = await this.prisma.permission.createMany({
      data: permissions,
      skipDuplicates: true,
    });

    return result.count;
  }
}
