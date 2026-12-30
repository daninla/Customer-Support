import {
  type ArgumentsHost,
  Catch,
  type ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { ApiErrorResponse, ErrorCode } from '@support-desk/shared';
import { DomainError } from './domain/domain-error.js';
import {
  PayloadTooLargeError,
  RouteNotFoundError,
  TooManyRequestsError,
  UnsupportedMediaTypeError,
} from './domain/request.errors.js';
import { ValidationFailedError } from './domain/validation-failed.error.js';

const HTTP_STATUS_BY_ERROR_CODE: Record<ErrorCode, HttpStatus> = {
  VALIDATION_FAILED: HttpStatus.BAD_REQUEST,
  NOT_AUTHENTICATED: HttpStatus.UNAUTHORIZED,
  INVALID_CREDENTIALS: HttpStatus.UNAUTHORIZED,
  ACTION_NOT_ALLOWED: HttpStatus.FORBIDDEN,
  TICKET_NOT_FOUND: HttpStatus.NOT_FOUND,
  USER_NOT_FOUND: HttpStatus.NOT_FOUND,
  STATUS_TRANSITION_NOT_ALLOWED: HttpStatus.CONFLICT,
  TICKET_RESOLVED: HttpStatus.CONFLICT,
  TICKET_CHANGED_MEANWHILE: HttpStatus.CONFLICT,
  EMAIL_ALREADY_USED: HttpStatus.CONFLICT,
  ASSIGNEE_IS_NOT_AGENT: HttpStatus.UNPROCESSABLE_ENTITY,
  ROUTE_NOT_FOUND: HttpStatus.NOT_FOUND,
  PAYLOAD_TOO_LARGE: HttpStatus.PAYLOAD_TOO_LARGE,
  UNSUPPORTED_MEDIA_TYPE: HttpStatus.UNSUPPORTED_MEDIA_TYPE,
  TOO_MANY_REQUESTS: HttpStatus.TOO_MANY_REQUESTS,
  INTERNAL_ERROR: HttpStatus.INTERNAL_SERVER_ERROR,
};

interface JsonResponse {
  status(statusCode: number): { json(body: unknown): void };
}

/** The one place that turns a thrown error into an HTTP response. */
@Catch()
export class DomainErrorFilter implements ExceptionFilter {
  private readonly logger = new Logger(DomainErrorFilter.name);

  catch(thrownError: unknown, host: ArgumentsHost): void {
    const response = host.switchToHttp().getResponse<JsonResponse>();

    if (thrownError instanceof DomainError) {
      sendDomainError(response, thrownError);
    } else if (thrownError instanceof HttpException && isClientError(thrownError.getStatus())) {
      sendDomainError(response, toRequestError(thrownError.getStatus()));
    } else {
      this.logger.error(thrownError instanceof Error ? thrownError.stack : thrownError);
      const body: ApiErrorResponse = {
        code: 'INTERNAL_ERROR',
        message: 'Something went wrong on our side.',
        details: null,
      };
      response.status(HTTP_STATUS_BY_ERROR_CODE.INTERNAL_ERROR).json(body);
    }
  }
}

function sendDomainError(response: JsonResponse, error: DomainError): void {
  const body: ApiErrorResponse = {
    code: error.code,
    message: error.message,
    details: error.details,
  };
  response.status(HTTP_STATUS_BY_ERROR_CODE[error.code]).json(body);
}

function isClientError(httpStatus: number): boolean {
  return httpStatus >= 400 && httpStatus < 500;
}

/** NestJS and Express refuse some requests themselves, before any of our code runs. */
function toRequestError(httpStatus: number): DomainError {
  if (httpStatus === HttpStatus.NOT_FOUND) return new RouteNotFoundError();
  if (httpStatus === HttpStatus.PAYLOAD_TOO_LARGE) return new PayloadTooLargeError();
  if (httpStatus === HttpStatus.UNSUPPORTED_MEDIA_TYPE) return new UnsupportedMediaTypeError();
  if (httpStatus === HttpStatus.TOO_MANY_REQUESTS) return new TooManyRequestsError();
  // What is left could not be read at all, for example broken JSON or a broken address.
  return new ValidationFailedError([
    { field: 'request', message: 'The request could not be read.' },
  ]);
}
