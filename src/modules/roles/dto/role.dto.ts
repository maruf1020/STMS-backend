import {
  IsString,
  IsNotEmpty,
  IsOptional,
  MaxLength,
  MinLength,
  IsArray,
  IsUUID,
  IsBoolean,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';

/**
 * DTO for creating a new role
 */
export class CreateRoleDto {
  @ApiProperty({
    description: 'Unique name of the role',
    example: 'admin',
    minLength: 2,
    maxLength: 50,
  })
  @IsString()
  @IsNotEmpty()
  @MinLength(2)
  @MaxLength(50)
  name!: string;

  @ApiPropertyOptional({
    description: 'Description of the role',
    example: 'Administrator with full access',
    maxLength: 255,
  })
  @IsString()
  @IsOptional()
  @MaxLength(255)
  description?: string;

  @ApiPropertyOptional({
    description: 'List of permission IDs to assign to this role',
    type: [String],
    example: ['550e8400-e29b-41d4-a716-446655440000'],
  })
  @IsArray()
  @IsUUID('4', { each: true })
  @IsOptional()
  permissionIds?: string[];
}

/**
 * DTO for updating an existing role
 */
export class UpdateRoleDto extends PartialType(CreateRoleDto) {
  @ApiPropertyOptional({
    description: 'Whether the role is active',
    example: true,
  })
  @IsBoolean()
  @IsOptional()
  isActive?: boolean;
}

/**
 * DTO for assigning permissions to a role
 */
export class AssignPermissionsDto {
  @ApiProperty({
    description: 'List of permission IDs to assign to this role',
    type: [String],
    example: ['550e8400-e29b-41d4-a716-446655440000'],
  })
  @IsArray()
  @IsUUID('4', { each: true })
  @IsNotEmpty()
  permissionIds!: string[];
}

/**
 * DTO for permission in role response
 */
export class PermissionInRoleDto {
  @ApiProperty({ description: 'Permission ID' })
  id!: string;

  @ApiProperty({ description: 'Permission name' })
  name!: string;

  @ApiProperty({ description: 'Permission resource' })
  resource!: string;

  @ApiProperty({ description: 'Permission action' })
  action!: string;
}

/**
 * Response DTO for role operations
 */
export class RoleResponseDto {
  @ApiProperty({
    description: 'Unique identifier of the role',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  id!: string;

  @ApiProperty({
    description: 'Name of the role',
    example: 'admin',
  })
  name!: string;

  @ApiPropertyOptional({
    description: 'Description of the role',
    example: 'Administrator with full access',
  })
  description?: string;

  @ApiProperty({
    description: 'Whether the role is active',
    example: true,
  })
  isActive!: boolean;

  @ApiPropertyOptional({
    description: 'List of permissions assigned to this role',
    type: [PermissionInRoleDto],
  })
  permissions?: PermissionInRoleDto[];

  @ApiProperty({
    description: 'Number of users with this role',
    example: 5,
  })
  @IsOptional()
  userCount?: number;

  @ApiProperty({
    description: 'Date when the role was created',
    example: '2024-01-15T10:30:00.000Z',
  })
  createdAt!: Date;

  @ApiProperty({
    description: 'Date when the role was last updated',
    example: '2024-01-15T10:30:00.000Z',
  })
  updatedAt!: Date;
}
