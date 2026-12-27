import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ArgumentsHost } from '@nestjs/common';
import { BadRequestException, HttpException, HttpStatus, Logger } from '@nestjs/common';
import { ErrorCode } from '@nu/shared';
import { ApiErrorFilter } from './api-error.filter';

function createMockHost(requestId?: string) {
  const json = vi.fn();
  const status = vi.fn(() => ({ json }));
  const req = { headers: requestId ? { 'x-request-id': requestId } : {} };
  const res = { status };
  const host = {
    switchToHttp: () => ({
      getResponse: () => res,
      getRequest: () => req,
    }),
  } as unknown as ArgumentsHost;
  return { host, status, json };
}

describe('ApiErrorFilter', () => {
  const filter = new ApiErrorFilter();
  let errorSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    errorSpy = vi.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
  });

  afterEach(() => {
    errorSpy.mockRestore();
  });

  it('joins array validation messages into a single string', () => {
    const { host, status, json } = createMockHost('req-123');
    filter.catch(new BadRequestException(['name must not be empty', 'email must be valid']), host);

    expect(status).toHaveBeenCalledWith(HttpStatus.BAD_REQUEST);
    expect(json).toHaveBeenCalledWith({
      error: {
        code: ErrorCode.VALIDATION_FAILED,
        message: 'name must not be empty; email must be valid',
        details: undefined,
        requestId: 'req-123',
      },
    });
  });

  it('handles HttpException with a null response without crashing', () => {
    const { host, status, json } = createMockHost('req-null');
    const exception = new HttpException('Bad request fallback', HttpStatus.BAD_REQUEST);
    vi.spyOn(exception, 'getResponse').mockReturnValue(null as unknown as string);

    filter.catch(exception, host);

    expect(status).toHaveBeenCalledWith(HttpStatus.BAD_REQUEST);
    expect(json).toHaveBeenCalledWith({
      error: {
        code: ErrorCode.VALIDATION_FAILED,
        message: 'Bad request fallback',
        details: undefined,
        requestId: 'req-null',
      },
    });
  });

  it('returns a generic 500 INTERNAL_ERROR for unknown errors without leaking details', () => {
    const { host, status, json } = createMockHost('req-500');
    filter.catch(new Error('secret database password'), host);

    expect(status).toHaveBeenCalledWith(HttpStatus.INTERNAL_SERVER_ERROR);
    expect(json).toHaveBeenCalledWith({
      error: {
        code: ErrorCode.INTERNAL_ERROR,
        message: 'Something went wrong. Please try again.',
        requestId: 'req-500',
      },
    });
    expect(errorSpy).toHaveBeenCalledWith({
      requestId: 'req-500',
      err: 'secret database password',
    });
  });
});
