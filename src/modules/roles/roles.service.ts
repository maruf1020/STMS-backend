import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { PrismaService } from '@/modules/prisma/prisma.service';
import { CreateRoleDto, UpdateRoleDto, RoleQueryDto, AssignPermissionsDto, RoleResponseDto } from './dto';
import { Prisma } from '@prisma/client';

@Injectable()
export class RolesService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Get all roles with pagination, sorting, and filtering
   */
  async findAll(query: RoleQueryDto): Promise<{
    data: RoleResponseDto[];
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
      includePermissions = false,
      includeUserCount = false,
    } = query;

    const skip = (page - 1) * pageSize;

    // Build where clause
    const where: Prisma.RoleWhereInput = {};

    if (isActive !== undefined) {
      where.isActive = isActive;
    }

    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
      ];
    }

    // Build include clause
    const include: Prisma.RoleInclude = {};

    if (includePermissions) {
      include.rolePermissions = {
        include: {
          permission: true,
        },
      };
    }

    if (includeUserCount) {
      include._count = {
        select: {
          userRoles: true,
        },
      };
    }

    // Execute query
    const [roles, total] = await Promise.all([
      this.prisma.role.findMany({
        where,
        include: Object.keys(include).length > 0 ? include : undefined,
        orderBy: { [sortBy]: sortOrder },
        skip,
        take: pageSize,
      }),
      this.prisma.role.count({ where }),
    ]);

    // Transform response
    const data = roles.map((role: any) => {
      const result: RoleResponseDto = {
        id: role.id,
        name: role.name,
        description: role.description ?? undefined,
        isActive: role.isActive,
        createdAt: role.createdAt,
        updatedAt: role.updatedAt,
      };

      if (includePermissions && role.rolePermissions) {
        result.permissions = role.rolePermissions.map((rp: any) => ({
          id: rp.permission.id,
          name: rp.permission.name,
          resource: rp.permission.resource,
          action: rp.permission.action,
        }));
      }

      if (includeUserCount && role._count) {
        result.userCount = role._count.userRoles;
      }

      return result;
    });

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
   * Get a single role by ID
   */
  async findOne(id: string, includePermissions = true): Promise<RoleResponseDto> {
    const role = await this.prisma.role.findUnique({
      where: { id },
      include: includePermissions
        ? {
            rolePermissions: {
              include: {
                permission: true,
              },
            },
            _count: {
              select: {
                userRoles: true,
              },
            },
          }
        : undefined,
    });

    if (!role) {
      throw new NotFoundException(`Role with ID "${id}" not found`);
    }

    const result: RoleResponseDto = {
      id: role.id,
      name: role.name,
      description: role.description ?? undefined,
      isActive: role.isActive,
      createdAt: role.createdAt,
      updatedAt: role.updatedAt,
    };

    if (includePermissions && (role as any).rolePermissions) {
      result.permissions = (role as any).rolePermissions.map((rp: any) => ({
        id: rp.permission.id,
        name: rp.permission.name,
        resource: rp.permission.resource,
        action: rp.permission.action,
      }));
    }

    if ((role as any)._count) {
      result.userCount = (role as any)._count.userRoles;
    }

    return result;
  }

  /**
   * Create a new role
   */
  async create(createRoleDto: CreateRoleDto): Promise<RoleResponseDto> {
    const { permissionIds, ...roleData } = createRoleDto;

    // Check if role with same name already exists
    const existingRole = await this.prisma.role.findUnique({
      where: { name: roleData.name },
    });

    if (existingRole) {
      throw new ConflictException(`Role with name "${roleData.name}" already exists`);
    }

    // Create role with optional permissions
    const role = await this.prisma.role.create({
      data: {
        ...roleData,
        ...(permissionIds && permissionIds.length > 0
          ? {
              rolePermissions: {
                create: permissionIds.map((permissionId) => ({
                  permissionId,
                })),
              },
            }
          : {}),
      },
      include: {
        rolePermissions: {
          include: {
            permission: true,
          },
        },
      },
    });

    return {
      id: role.id,
      name: role.name,
      description: role.description ?? undefined,
      isActive: role.isActive,
      permissions: role.rolePermissions.map((rp) => ({
        id: rp.permission.id,
        name: rp.permission.name,
        resource: rp.permission.resource,
        action: rp.permission.action,
      })),
      createdAt: role.createdAt,
      updatedAt: role.updatedAt,
    };
  }

  /**
   * Update an existing role
   */
  async update(id: string, updateRoleDto: UpdateRoleDto): Promise<RoleResponseDto> {
    const { permissionIds, ...roleData } = updateRoleDto;

    // Check if role exists
    const existingRole = await this.prisma.role.findUnique({
      where: { id },
    });

    if (!existingRole) {
      throw new NotFoundException(`Role with ID "${id}" not found`);
    }

    // Check for name conflict if name is being updated
    if (roleData.name && roleData.name !== existingRole.name) {
      const conflictRole = await this.prisma.role.findUnique({
        where: { name: roleData.name },
      });

      if (conflictRole) {
        throw new ConflictException(`Role with name "${roleData.name}" already exists`);
      }
    }

    // Update role
    const updateData: Prisma.RoleUpdateInput = { ...roleData };

    // Handle permission updates
    if (permissionIds !== undefined) {
      // Delete existing permissions and add new ones
      await this.prisma.rolePermission.deleteMany({
        where: { roleId: id },
      });

      if (permissionIds.length > 0) {
        await this.prisma.rolePermission.createMany({
          data: permissionIds.map((permissionId) => ({
            roleId: id,
            permissionId,
          })),
        });
      }
    }

    const role = await this.prisma.role.update({
      where: { id },
      data: updateData,
      include: {
        rolePermissions: {
          include: {
            permission: true,
          },
        },
      },
    });

    return {
      id: role.id,
      name: role.name,
      description: role.description ?? undefined,
      isActive: role.isActive,
      permissions: role.rolePermissions.map((rp) => ({
        id: rp.permission.id,
        name: rp.permission.name,
        resource: rp.permission.resource,
        action: rp.permission.action,
      })),
      createdAt: role.createdAt,
      updatedAt: role.updatedAt,
    };
  }

  /**
   * Delete a role
   */
  async remove(id: string): Promise<void> {
    const role = await this.prisma.role.findUnique({
      where: { id },
      include: {
        _count: {
          select: {
            userRoles: true,
          },
        },
      },
    });

    if (!role) {
      throw new NotFoundException(`Role with ID "${id}" not found`);
    }

    // Prevent deletion if users are assigned to this role
    if (role._count.userRoles > 0) {
      throw new ConflictException(
        `Cannot delete role "${role.name}" because ${role._count.userRoles} user(s) are assigned to it`,
      );
    }

    // Delete role permissions first, then the role
    await this.prisma.$transaction([
      this.prisma.rolePermission.deleteMany({ where: { roleId: id } }),
      this.prisma.role.delete({ where: { id } }),
    ]);
  }

  /**
   * Assign permissions to a role
   */
  async assignPermissions(id: string, dto: AssignPermissionsDto): Promise<RoleResponseDto> {
    const role = await this.prisma.role.findUnique({
      where: { id },
    });

    if (!role) {
      throw new NotFoundException(`Role with ID "${id}" not found`);
    }

    // Delete existing permissions and add new ones
    await this.prisma.$transaction([
      this.prisma.rolePermission.deleteMany({ where: { roleId: id } }),
      this.prisma.rolePermission.createMany({
        data: dto.permissionIds.map((permissionId) => ({
          roleId: id,
          permissionId,
        })),
      }),
    ]);

    return this.findOne(id);
  }

  /**
   * Get permissions for a role
   */
  async getPermissions(id: string): Promise<{ id: string; name: string; resource: string; action: string }[]> {
    const role = await this.prisma.role.findUnique({
      where: { id },
      include: {
        rolePermissions: {
          include: {
            permission: true,
          },
        },
      },
    });

    if (!role) {
      throw new NotFoundException(`Role with ID "${id}" not found`);
    }

    return role.rolePermissions.map((rp) => ({
      id: rp.permission.id,
      name: rp.permission.name,
      resource: rp.permission.resource,
      action: rp.permission.action,
    }));
  }

  /**
   * Find role by name
   */
  async findByName(name: string): Promise<RoleResponseDto | null> {
    const role = await this.prisma.role.findUnique({
      where: { name },
      include: {
        rolePermissions: {
          include: {
            permission: true,
          },
        },
      },
    });

    if (!role) {
      return null;
    }

    return {
      id: role.id,
      name: role.name,
      description: role.description ?? undefined,
      isActive: role.isActive,
      permissions: role.rolePermissions.map((rp) => ({
        id: rp.permission.id,
        name: rp.permission.name,
        resource: rp.permission.resource,
        action: rp.permission.action,
      })),
      createdAt: role.createdAt,
      updatedAt: role.updatedAt,
    };
  }
}
