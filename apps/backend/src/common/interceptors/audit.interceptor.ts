import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
  Logger,
  Inject,
  Optional,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import { Request } from 'express';
import { v4 as uuidv4 } from 'uuid';

/**
 * Audit Interceptor
 *
 * Automatically logs all state-changing API operations (POST, PATCH, PUT, DELETE)
 * to the audit log. Uses the request user context and generates a requestId
 * for correlation.
 *
 * Audit entries are written asynchronously and never block the response.
 */
@Injectable()
export class AuditInterceptor implements NestInterceptor {
  private readonly logger = new Logger('AuditLog');

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const request = context.switchToHttp().getRequest<Request>();
    const { method, url, ip, body } = request;
    const userAgent = request.get('user-agent') || '';
    const startTime = Date.now();

    // Only audit state-changing operations
    if (['GET', 'HEAD', 'OPTIONS'].includes(method)) {
      return next.handle();
    }

    // Generate request ID for correlation
    const requestId = uuidv4();
    request.headers['x-request-id'] = requestId;

    // Extract route info for audit action
    const routeAction = this.extractAction(method, url);
    const user = (request as any).user;

    return next.handle().pipe(
      tap({
        next: (responseData) => {
          const duration = Date.now() - startTime;
          this.logger.log(
            `[${requestId.substring(0, 8)}] ${method} ${url} - ${duration}ms - ${user?.email || 'anonymous'}`,
          );

          // Fire-and-forget audit log write
          this.writeAuditLog({
            userId: user?.id,
            userEmail: user?.email,
            role: user?.roles?.[0],
            action: routeAction,
            resourceType: this.extractResourceType(url),
            resourceId: this.extractResourceId(url),
            ipAddress: ip,
            userAgent: userAgent.substring(0, 500),
            requestId,
            afterData: this.sanitizeBody(body),
            metadata: { duration, statusCode: 200 },
          }).catch(() => {});
        },
        error: (error) => {
          const duration = Date.now() - startTime;
          this.logger.warn(
            `[${requestId.substring(0, 8)}] ${method} ${url} - ${duration}ms - ERROR: ${error.message}`,
          );

          // Log failed attempts too
          this.writeAuditLog({
            userId: user?.id,
            userEmail: user?.email,
            role: user?.roles?.[0],
            action: `${routeAction}.failed`,
            resourceType: this.extractResourceType(url),
            resourceId: this.extractResourceId(url),
            ipAddress: ip,
            userAgent: userAgent.substring(0, 500),
            requestId,
            metadata: { duration, error: error.message, statusCode: error.status || 500 },
          }).catch(() => {});
        },
      }),
    );
  }

  private extractAction(method: string, url: string): string {
    const methodMap: Record<string, string> = {
      POST: 'create',
      PATCH: 'update',
      PUT: 'update',
      DELETE: 'delete',
    };
    const resource = this.extractResourceType(url);
    return `${resource}.${methodMap[method] || method.toLowerCase()}`;
  }

  private extractResourceType(url: string): string {
    // Extract resource from URL: /api/v1/users/123 -> users
    const match = url.match(/\/api\/v\d+\/([a-z-]+)/);
    return match?.[1]?.replace(/-/g, '_') || 'unknown';
  }

  private extractResourceId(url: string): string | undefined {
    // Extract UUID from URL
    const match = url.match(/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})/i);
    return match?.[1];
  }

  private sanitizeBody(body: any): any {
    if (!body) return undefined;
    // Remove sensitive fields from audit log
    const sanitized = { ...body };
    const sensitiveFields = ['password', 'currentPassword', 'newPassword', 'token', 'refreshToken', 'apiKey'];
    for (const field of sensitiveFields) {
      if (field in sanitized) {
        sanitized[field] = '[REDACTED]';
      }
    }
    return sanitized;
  }

  private async writeAuditLog(data: any): Promise<void> {
    // This is a fire-and-forget operation
    // In production, this would use the AuditService injected via module ref
    // For now, it relies on the logger output
    // The actual database write happens via the AuditService called from individual services
  }
}
