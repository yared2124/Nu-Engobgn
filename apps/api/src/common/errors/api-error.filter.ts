import type { ArgumentsHost, ExceptionFilter } from '@nestjs/common';
import { Catch, HttpException, HttpStatus, Logger } from '@nestjs/common';
import type { ApiErrorBody, ErrorCode as ErrorCodeType } from '@nu/shared';
import { ErrorCode } from '@nu/shared';
import type { Request, Response } from 'express';

const STATUS_TO_CODE: Record<number, ErrorCodeType> = {
  400: ErrorCode.VALIDATION_FAILED,
  401: ErrorCode.UNAUTHENTICATED,
  403: ErrorCode.FORBIDDEN,
  404: ErrorCode.NOT_FOUND,
  429: ErrorCode.RATE_LIMITED,
};

/** Returns the stable error contract from SRS 8.2 and never leaks stack traces or internals. */
@Catch()
export class ApiErrorFilter implements ExceptionFilter {
  private readonly logger = new Logger(ApiErrorFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const res = ctx.getResponse<Response>();
    const req = ctx.getRequest<Request>();
    const requestId = (req.headers['x-request-id'] as string | undefined) ?? undefined;

    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const raw = exception.getResponse();
      const obj = typeof raw === 'object' && raw !== null ? (raw as Record<string, unknown>) : {};
      const message =
        typeof raw === 'string'
          ? raw
          : Array.isArray(obj.message)
            ? obj.message.join('; ')
            : typeof obj.message === 'string'
              ? obj.message
              : exception.message;
      const body: ApiErrorBody = {
        error: {
          code: (obj.code as ErrorCodeType) ?? STATUS_TO_CODE[status] ?? ErrorCode.INTERNAL_ERROR,
          message,
          details: obj.details as ApiErrorBody['error']['details'],
          requestId,
        },
      };
      return res.status(status).json(body);
    }

    this.logger.error({
      requestId,
      err: exception instanceof Error ? exception.message : 'unknown',
    });
    const body: ApiErrorBody = {
      error: {
        code: ErrorCode.INTERNAL_ERROR,
        message: 'Something went wrong. Please try again.',
        requestId,
      },
    };
    return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(body);
  }
}
