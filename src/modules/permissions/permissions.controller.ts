import {
  Controller,
  Get,
  Post,
  Put,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  HttpCode,
  HttpStatus,
  ParseUUIDPipe,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiParam,
  ApiBody,
} from '@nestjs/swagger';
import { PermissionsService } from './permissions.service';
import { CreatePermissionDto, UpdatePermissionDto, PermissionQueryDto, PermissionResponseDto } from './dto';
import { Auth } from '@/common/decorators';
import { PERMISSIONS } from '@/common/constants';

@ApiTags('Permissions')
@ApiBearerAuth()
@Controller('permissions')
export class PermissionsController {
  constructor(private readonly permissionsService: PermissionsService) {}

  /**
   * Get all permissions with pagination, sorting, and filtering
   */
  @Get()
  @Auth(PERMISSIONS.PERMISSIONS_READ)
  @ApiOperation({ summary: 'Get all permissions', description: 'Retrieve a paginated list of permissions' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Permissions retrieved successfully',
  })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Unauthorized' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Forbidden - insufficient permissions' })
  async findAll(@Query() query: PermissionQueryDto) {
    return this.permissionsService.findAll(query);
  }

  /**
   * Get all unique resources
   */
  @Get('resources')
  @Auth(PERMISSIONS.PERMISSIONS_READ)
  @ApiOperation({ summary: 'Get all resources', description: 'Get all unique resource names' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Resources retrieved successfully',
  })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Unauthorized' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Forbidden - insufficient permissions' })
  async getResources() {
    return this.permissionsService.getResources();
  }

  /**
   * Get all unique actions
   */
  @Get('actions')
  @Auth(PERMISSIONS.PERMISSIONS_READ)
  @ApiOperation({ summary: 'Get all actions', description: 'Get all unique action names' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Actions retrieved successfully',
  })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Unauthorized' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Forbidden - insufficient permissions' })
  async getActions() {
    return this.permissionsService.getActions();
  }

  /**
   * Get a single permission by ID
   */
  @Get(':id')
  @Auth(PERMISSIONS.PERMISSIONS_READ)
  @ApiOperation({ summary: 'Get permission by ID', description: 'Retrieve a specific permission by its ID' })
  @ApiParam({ name: 'id', description: 'Permission ID', type: String })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Permission retrieved successfully',
    type: PermissionResponseDto,
  })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Permission not found' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Unauthorized' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Forbidden - insufficient permissions' })
  async findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.permissionsService.findOne(id);
  }

  /**
   * Create a new permission
   */
  @Post()
  @Auth(PERMISSIONS.PERMISSIONS_CREATE)
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create a new permission', description: 'Create a new permission' })
  @ApiBody({ type: CreatePermissionDto })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: 'Permission created successfully',
    type: PermissionResponseDto,
  })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid input data' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Permission with this name already exists' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Unauthorized' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Forbidden - insufficient permissions' })
  async create(@Body() createPermissionDto: CreatePermissionDto) {
    return this.permissionsService.create(createPermissionDto);
  }

  /**
   * Update an existing permission
   */
  @Put(':id')
  @Auth(PERMISSIONS.PERMISSIONS_UPDATE)
  @ApiOperation({ summary: 'Update a permission', description: 'Update an existing permission by its ID' })
  @ApiParam({ name: 'id', description: 'Permission ID', type: String })
  @ApiBody({ type: UpdatePermissionDto })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Permission updated successfully',
    type: PermissionResponseDto,
  })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Permission not found' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid input data' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Permission with this name already exists' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Unauthorized' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Forbidden - insufficient permissions' })
  async update(@Param('id', ParseUUIDPipe) id: string, @Body() updatePermissionDto: UpdatePermissionDto) {
    return this.permissionsService.update(id, updatePermissionDto);
  }

  /**
   * Partially update a permission
   */
  @Patch(':id')
  @Auth(PERMISSIONS.PERMISSIONS_UPDATE)
  @ApiOperation({ summary: 'Partially update a permission', description: 'Partially update an existing permission' })
  @ApiParam({ name: 'id', description: 'Permission ID', type: String })
  @ApiBody({ type: UpdatePermissionDto })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Permission updated successfully',
    type: PermissionResponseDto,
  })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Permission not found' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid input data' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Unauthorized' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Forbidden - insufficient permissions' })
  async partialUpdate(@Param('id', ParseUUIDPipe) id: string, @Body() updatePermissionDto: UpdatePermissionDto) {
    return this.permissionsService.update(id, updatePermissionDto);
  }

  /**
   * Delete a permission
   */
  @Delete(':id')
  @Auth(PERMISSIONS.PERMISSIONS_DELETE)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a permission', description: 'Delete a permission by its ID' })
  @ApiParam({ name: 'id', description: 'Permission ID', type: String })
  @ApiResponse({ status: HttpStatus.NO_CONTENT, description: 'Permission deleted successfully' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Permission not found' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Cannot delete permission assigned to roles' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Unauthorized' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Forbidden - insufficient permissions' })
  async remove(@Param('id', ParseUUIDPipe) id: string) {
    await this.permissionsService.remove(id);
  }
}
