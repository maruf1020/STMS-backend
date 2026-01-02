import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '@/modules/prisma/prisma.service';
import { CreateUserDto, UpdateUserDto, AssignRolesDto } from './dto/user.dto';
import { UserQueryDto } from './dto/user-query.dto';
import {
  PaginatedResult,
  createPaginationMeta,
  calculateSkip,
} from '@/common/dto/pagination.dto';
import { ERROR_CODES, SUCCESS_MESSAGES } from '@/common/constants';

// Searchable fields for users
const SEARCHABLE_FIELDS = ['username', 'email', 'firstName', 'lastName', 'phoneNumber'];

@Injectable()
export class UsersService {
  constructor(
    private prisma: PrismaService,
    private configService: ConfigService,
  ) {}

  async create(dto: CreateUserDto) {
    // Check for duplicate email
    const existing = await this.prisma.user.findUnique({
      where: { email: dto.email },
    });

    if (existing) {
      throw new ConflictException({
        code: ERROR_CODES.DUPLICATE_EMAIL,
        message: `User with email '${dto.email}' already exists`,
      });
    }

    // Hash password
    const saltRounds = this.configService.get<number>('auth.bcryptSaltRounds', 12);
    const hashedPassword = await bcrypt.hash(dto.password, saltRounds);

    // Create user
    const user = await this.prisma.user.create({
      data: {
        username: dto.username,
        email: dto.email,
        password: hashedPassword,
        firstName: dto.firstName,
        lastName: dto.lastName,
        phoneNumber: dto.phoneNumber,
        isActive: dto.isActive ?? true,
      },
      select: {
        id: true,
        username: true,
        email: true,
        firstName: true,
        lastName: true,
        phoneNumber: true,
        isActive: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    // Assign roles if provided
    if (dto.roleIds?.length) {
      await this.prisma.userRole.createMany({
        data: dto.roleIds.map(roleId => ({
          userId: user.id,
          roleId,
        })),
      });
    }

    return {
      message: SUCCESS_MESSAGES.USER_CREATED,
      data: user,
    };
  }

  async findAll(query: UserQueryDto): Promise<PaginatedResult<unknown>> {
    const { page = 1, pageSize = 10, sortBy = 'createdAt', sortOrder = 'desc', search, isActive } = query;

    const skip = calculateSkip(page, pageSize);

    // Build where clause
    const where: Record<string, unknown> = {};

    if (isActive !== undefined) {
      where.isActive = isActive;
    }

    if (search) {
      where.OR = SEARCHABLE_FIELDS.map(field => ({
        [field]: { contains: search, mode: 'insensitive' },
      }));
    }

    // Get total count
    const totalItems = await this.prisma.user.count({ where });

    // Get users
    const users = await this.prisma.user.findMany({
      where,
      skip,
      take: pageSize,
      orderBy: { [sortBy]: sortOrder },
      select: {
        id: true,
        username: true,
        email: true,
        firstName: true,
        lastName: true,
        phoneNumber: true,
        isActive: true,
        createdAt: true,
        updatedAt: true,
        userRoles: {
          include: {
            role: {
              select: {
                id: true,
                name: true,
              },
            },
          },
        },
      },
    });

    // Transform response
    const items = users.map((user: any) => ({
      ...user,
      roles: user.userRoles.map((ur: any) => ur.role),
      userRoles: undefined,
    }));

    return {
      items,
      meta: createPaginationMeta(page, pageSize, totalItems),
      message: SUCCESS_MESSAGES.USERS_RETRIEVED,
    };
  }

  async findOne(id: string) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        username: true,
        email: true,
        firstName: true,
        lastName: true,
        phoneNumber: true,
        isActive: true,
        createdAt: true,
        updatedAt: true,
        userRoles: {
          include: {
            role: {
              select: {
                id: true,
                name: true,
                description: true,
              },
            },
          },
        },
      },
    });

    if (!user) {
      throw new NotFoundException({
        code: ERROR_CODES.USER_NOT_FOUND,
        message: `User with ID '${id}' not found`,
      });
    }

    return {
      message: SUCCESS_MESSAGES.USER_RETRIEVED,
      data: {
        ...user,
        roles: user.userRoles.map((ur: any) => ur.role),
        userRoles: undefined,
      },
    };
  }

  async update(id: string, dto: UpdateUserDto) {
    // Check if user exists
    await this.findOne(id);

    // Check for duplicate email if updating email
    if (dto.email) {
      const existing = await this.prisma.user.findFirst({
        where: {
          email: dto.email,
          NOT: { id },
        },
      });

      if (existing) {
        throw new ConflictException({
          code: ERROR_CODES.DUPLICATE_EMAIL,
          message: `User with email '${dto.email}' already exists`,
        });
      }
    }

    const user = await this.prisma.user.update({
      where: { id },
      data: {
        username: dto.username,
        email: dto.email,
        firstName: dto.firstName,
        lastName: dto.lastName,
        phoneNumber: dto.phoneNumber,
        isActive: dto.isActive,
      },
      select: {
        id: true,
        username: true,
        email: true,
        firstName: true,
        lastName: true,
        phoneNumber: true,
        isActive: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    return {
      message: SUCCESS_MESSAGES.USER_UPDATED,
      data: user,
    };
  }

  async remove(id: string) {
    // Check if user exists
    await this.findOne(id);

    await this.prisma.user.delete({
      where: { id },
    });

    return {
      message: SUCCESS_MESSAGES.USER_DELETED,
    };
  }

  async assignRoles(id: string, dto: AssignRolesDto) {
    // Check if user exists
    await this.findOne(id);

    // Remove existing roles
    await this.prisma.userRole.deleteMany({
      where: { userId: id },
    });

    // Assign new roles
    if (dto.roleIds.length) {
      await this.prisma.userRole.createMany({
        data: dto.roleIds.map(roleId => ({
          userId: id,
          roleId,
        })),
      });
    }

    // Get updated user
    return this.findOne(id);
  }

  async findByEmail(email: string) {
    return this.prisma.user.findUnique({
      where: { email },
    });
  }
}
