import { ErrorCode } from '@nu/shared';

export class HttpError extends Error {
  constructor(
    public status: number,
    public code: ErrorCode,
    message: string,
    public details?: { field?: string; issue: string }[],
  ) {
    super(message);
  }
}
export const notFound = (message = 'We could not find that.') =>
  new HttpError(404, ErrorCode.NOT_FOUND, message);
export const forbidden = (message = 'You do not have permission to do that.') =>
  new HttpError(403, ErrorCode.FORBIDDEN, message);
export const unauthenticated = (message = 'Please log in to continue.') =>
  new HttpError(401, ErrorCode.UNAUTHENTICATED, message);
export const conflict = (code: ErrorCode, message: string) => new HttpError(409, code, message);
export const invalid = (message: string, details?: { field?: string; issue: string }[]) =>
  new HttpError(400, ErrorCode.VALIDATION_FAILED, message, details);
export const unprocessable = (
  code: ErrorCode,
  message: string,
  details?: { field?: string; issue: string }[],
) => new HttpError(422, code, message, details);
