import { Controller, Get, HttpStatus } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { HealthService, HealthCheckResult } from './health.service';
import { Public } from '@/common/decorators';

@ApiTags('Health')
@Controller('health')
export class HealthController {
  constructor(private readonly healthService: HealthService) {}

  /**
   * Basic health check
   */
  @Get()
  @Public()
  @ApiOperation({ summary: 'Health check', description: 'Basic health check endpoint' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Service is healthy',
  })
  @ApiResponse({
    status: HttpStatus.SERVICE_UNAVAILABLE,
    description: 'Service is unhealthy',
  })
  async check(): Promise<HealthCheckResult> {
    return this.healthService.check();
  }

  /**
   * Liveness probe for Kubernetes
   */
  @Get('live')
  @Public()
  @ApiOperation({ summary: 'Liveness probe', description: 'Kubernetes liveness probe' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Service is alive',
  })
  async liveness(): Promise<{ status: string }> {
    return { status: 'ok' };
  }

  /**
   * Readiness probe for Kubernetes
   */
  @Get('ready')
  @Public()
  @ApiOperation({ summary: 'Readiness probe', description: 'Kubernetes readiness probe' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Service is ready',
  })
  @ApiResponse({
    status: HttpStatus.SERVICE_UNAVAILABLE,
    description: 'Service is not ready',
  })
  async readiness(): Promise<HealthCheckResult> {
    return this.healthService.check();
  }
}
