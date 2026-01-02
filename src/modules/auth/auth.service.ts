import { Injectable, UnauthorizedException, BadRequestException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcrypt';
import { v4 as uuidv4 } from 'uuid';
import { PrismaService } from '@/modules/prisma/prisma.service';
import { JwtPayload } from './interfaces/jwt-payload.interface';
import { LoginDto, ChangePasswordDto, AuthResponseDto } from './dto/auth.dto';
import { ERROR_CODES, SUCCESS_MESSAGES } from '@/common/constants';

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
    private configService: ConfigService,
  ) {}

  async login(loginDto: LoginDto): Promise<{ message: string; data: AuthResponseDto }> {
    const { email, password } = loginDto;

    // Find user with roles and permissions
    const user = await this.prisma.user.findUnique({
      where: { email },
      include: {
        userRoles: {
          include: {
            role: {
              include: {
                rolePermissions: {
                  include: {
                    permission: true,
                  },
                },
              },
            },
          },
        },
      },
    });

    if (!user) {
      throw new UnauthorizedException({
        code: ERROR_CODES.INVALID_CREDENTIALS,
        message: 'Invalid email or password',
      });
    }

    // Check if user is active
    if (!user.isActive) {
      throw new UnauthorizedException({
        code: ERROR_CODES.ACCOUNT_DISABLED,
        message: 'Account is disabled',
      });
    }

    // Verify password
    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      throw new UnauthorizedException({
        code: ERROR_CODES.INVALID_CREDENTIALS,
        message: 'Invalid email or password',
      });
    }

    // Extract roles and permissions
    const roles = user.userRoles.map((ur: any) => ur.role.name);
    const permissions = [
      ...new Set(
        user.userRoles.flatMap((ur: any) => ur.role.rolePermissions.map((rp: any) => rp.permission.name)),
      ),
    ];

    // Generate tokens - compose full name from firstName and lastName
    const fullName = [user.firstName, user.lastName].filter(Boolean).join(' ') || user.username;
    const tokens = await this.generateTokens(user.id, user.email, fullName, roles, permissions);

    // Save refresh token
    await this.saveRefreshToken(user.id, tokens.refreshToken);

    return {
      message: SUCCESS_MESSAGES.LOGIN_SUCCESS,
      data: tokens,
    };
  }

  async refreshToken(
    refreshToken: string,
  ): Promise<{ message: string; data: { accessToken: string; expiresIn: number } }> {
    // Find refresh token
    const storedToken = await this.prisma.refreshToken.findUnique({
      where: { token: refreshToken },
      include: {
        user: {
          include: {
            userRoles: {
              include: {
                role: {
                  include: {
                    rolePermissions: {
                      include: {
                        permission: true,
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
    });

    if (!storedToken) {
      throw new UnauthorizedException({
        code: ERROR_CODES.TOKEN_INVALID,
        message: 'Invalid refresh token',
      });
    }

    // Check if revoked
    if (storedToken.revokedAt) {
      throw new UnauthorizedException({
        code: ERROR_CODES.TOKEN_REVOKED,
        message: 'Refresh token has been revoked',
      });
    }

    // Check if expired
    if (storedToken.expiresAt < new Date()) {
      throw new UnauthorizedException({
        code: ERROR_CODES.TOKEN_EXPIRED,
        message: 'Refresh token has expired',
      });
    }

    const { user } = storedToken;

    // Extract roles and permissions
    const roles = user.userRoles.map((ur: any) => ur.role.name);
    const permissions = [
      ...new Set(
        user.userRoles.flatMap((ur: any) => ur.role.rolePermissions.map((rp: any) => rp.permission.name)),
      ),
    ];

    // Generate new access token - compose full name from firstName and lastName
    const fullName = [user.firstName, user.lastName].filter(Boolean).join(' ') || user.username;
    const payload: JwtPayload = {
      sub: user.id,
      email: user.email,
      name: fullName,
      roles,
      permissions,
    };

    const accessExpiration = this.configService.get<string>('auth.jwtAccessExpiration', '15m');
    const expiresInSeconds = this.getExpirationSeconds(accessExpiration);
    const accessToken = this.jwtService.sign(payload, { expiresIn: expiresInSeconds });

    return {
      message: SUCCESS_MESSAGES.TOKEN_REFRESHED,
      data: {
        accessToken,
        expiresIn: expiresInSeconds,
      },
    };
  }

  async logout(userId: string, refreshToken?: string): Promise<{ message: string }> {
    if (refreshToken) {
      // Revoke specific token
      await this.prisma.refreshToken.updateMany({
        where: { token: refreshToken, userId },
        data: { revokedAt: new Date() },
      });
    } else {
      // Revoke all tokens for user
      await this.prisma.refreshToken.updateMany({
        where: { userId, revokedAt: null },
        data: { revokedAt: new Date() },
      });
    }

    return { message: SUCCESS_MESSAGES.LOGOUT_SUCCESS };
  }

  async changePassword(userId: string, dto: ChangePasswordDto): Promise<{ message: string }> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new BadRequestException({
        code: ERROR_CODES.USER_NOT_FOUND,
        message: 'User not found',
      });
    }

    // Verify current password
    const isCurrentPasswordValid = await bcrypt.compare(dto.currentPassword, user.password);
    if (!isCurrentPasswordValid) {
      throw new BadRequestException({
        code: ERROR_CODES.INVALID_CREDENTIALS,
        message: 'Current password is incorrect',
      });
    }

    // Hash new password
    const saltRounds = this.configService.get<number>('auth.bcryptSaltRounds', 12);
    const hashedPassword = await bcrypt.hash(dto.newPassword, saltRounds);

    // Update password
    await this.prisma.user.update({
      where: { id: userId },
      data: { password: hashedPassword },
    });

    // Revoke all refresh tokens
    await this.prisma.refreshToken.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });

    return { message: SUCCESS_MESSAGES.PASSWORD_CHANGED };
  }

  async getProfile(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        username: true,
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
      throw new BadRequestException({
        code: ERROR_CODES.USER_NOT_FOUND,
        message: 'User not found',
      });
    }

    return {
      ...user,
      name: [user.firstName, user.lastName].filter(Boolean).join(' ') || user.username,
      roles: user.userRoles.map((ur: any) => ur.role),
    };
  }

  private async generateTokens(
    userId: string,
    email: string,
    name: string,
    roles: string[],
    permissions: string[],
  ): Promise<AuthResponseDto> {
    const payload: JwtPayload = {
      sub: userId,
      email,
      name,
      roles,
      permissions,
    };

    const accessExpiration = this.configService.get<string>('auth.jwtAccessExpiration', '15m');
    const refreshExpiration = this.configService.get<string>('auth.jwtRefreshExpiration', '7d');

    const expiresInSeconds = this.getExpirationSeconds(accessExpiration);
    const accessToken = this.jwtService.sign(payload, { expiresIn: expiresInSeconds });
    const refreshToken = uuidv4();

    return {
      accessToken,
      refreshToken,
      expiresIn: expiresInSeconds,
      tokenType: 'Bearer',
    };
  }

  private async saveRefreshToken(userId: string, token: string): Promise<void> {
    const refreshExpiration = this.configService.get<string>('auth.jwtRefreshExpiration', '7d');
    const expiresAt = new Date(Date.now() + this.getExpirationMs(refreshExpiration));

    await this.prisma.refreshToken.create({
      data: {
        token,
        userId,
        expiresAt,
      },
    });
  }

  private getExpirationSeconds(expiration: string): number {
    const match = expiration.match(/^(\d+)([smhd])$/);
    if (!match) return 900; // Default 15 minutes

    const value = parseInt(match[1], 10);
    const unit = match[2];

    switch (unit) {
      case 's':
        return value;
      case 'm':
        return value * 60;
      case 'h':
        return value * 3600;
      case 'd':
        return value * 86400;
      default:
        return 900;
    }
  }

  private getExpirationMs(expiration: string): number {
    return this.getExpirationSeconds(expiration) * 1000;
  }
}
