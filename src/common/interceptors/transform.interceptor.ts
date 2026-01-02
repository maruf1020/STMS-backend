import { Injectable, NestInterceptor, ExecutionContext, CallHandler } from '@nestjs/common';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { Request } from 'express';

export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
  meta: {
    timestamp: string;
    requestId: string;
    pagination?: {
      page: number;
      pageSize: number;
      totalItems: number;
      totalPages: number;
      hasNextPage: boolean;
      hasPreviousPage: boolean;
    };
  };
}

@Injectable()
export class TransformInterceptor<T> implements NestInterceptor<T, ApiResponse<T>> {
  intercept(context: ExecutionContext, next: CallHandler): Observable<ApiResponse<T>> {
    const request = context.switchToHttp().getRequest<Request>();
    const requestId = (request.headers['x-request-id'] as string) || '';

    return next.handle().pipe(
      map(data => {
        // If data already has success property, it's already formatted
        if (data && typeof data === 'object' && 'success' in data) {
          return data;
        }

        // Check if response contains pagination info
        const isPaginated = data && typeof data === 'object' && 'items' in data && 'meta' in data;

        if (isPaginated) {
          return {
            success: true,
            message: data.message || 'Operation completed successfully',
            data: data.items,
            meta: {
              timestamp: new Date().toISOString(),
              requestId,
              pagination: data.meta,
            },
          };
        }

        return {
          success: true,
          message: data?.message || 'Operation completed successfully',
          data: data?.data !== undefined ? data.data : data,
          meta: {
            timestamp: new Date().toISOString(),
            requestId,
          },
        };
      }),
    );
  }
}
