import {
  IsString,
  IsNotEmpty,
  IsOptional,
  MaxLength,
  MinLength,
  IsBoolean,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';

/**
 * DTO for creating a new permission
 */
export class CreatePermissionDto {
  @ApiProperty({
    description: 'Unique name of the permission',
    example: 'users.read',
    minLength: 2,
    maxLength: 100,
  })
  @IsString()
  @IsNotEmpty()
  @MinLength(2)
  @MaxLength(100)
  name!: string;

  @ApiProperty({
    description: 'Resource this permission applies to',
    example: 'users',
    minLength: 2,
    maxLength: 50,
  })
  @IsString()
  @IsNotEmpty()
  @MinLength(2)
  @MaxLength(50)
  resource!: string;

  @ApiProperty({
    description: 'Action allowed by this permission',
    example: 'read',
    minLength: 2,
    maxLength: 50,
  })
  @IsString()
  @IsNotEmpty()
  @MinLength(2)
  @MaxLength(50)
  action!: string;

  @ApiPropertyOptional({
    description: 'Description of the permission',
    example: 'Allows reading user data',
    maxLength: 255,
  })
  @IsString()
  @IsOptional()
  @MaxLength(255)
  description?: string;
}

/**
 * DTO for updating an existing permission
 */
export class UpdatePermissionDto extends PartialType(CreatePermissionDto) {
  @ApiPropertyOptional({
    description: 'Whether the permission is active',
    example: true,
  })
  @IsBoolean()
  @IsOptional()
  isActive?: boolean;
}

/**
 * Response DTO for permission operations
 */
export class PermissionResponseDto {
  @ApiProperty({
    description: 'Unique identifier of the permission',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  id!: string;

  @ApiProperty({
    description: 'Name of the permission',
    example: 'users.read',
  })
  name!: string;

  @ApiProperty({
    description: 'Resource this permission applies to',
    example: 'users',
  })
  resource!: string;

  @ApiProperty({
    description: 'Action allowed by this permission',
    example: 'read',
  })
  action!: string;

  @ApiPropertyOptional({
    description: 'Description of the permission',
    example: 'Allows reading user data',
  })
  description?: string;

  @ApiProperty({
    description: 'Whether the permission is active',
    example: true,
  })
  isActive!: boolean;

  @ApiProperty({
    description: 'Date when the permission was created',
    example: '2024-01-15T10:30:00.000Z',
  })
  createdAt!: Date;

  @ApiProperty({
    description: 'Date when the permission was last updated',
    example: '2024-01-15T10:30:00.000Z',
  })
  updatedAt!: Date;
}
