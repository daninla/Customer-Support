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
    } else if (thrownError instanceof HttpException) {
      sendFrameworkError(response, thrownError);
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

/** Errors that NestJS raises itself, before any of our code runs. */
function sendFrameworkError(response: JsonResponse, error: HttpException): void {
  // A 400 here means the body could not be read, for example broken JSON.
  if (error.getStatus() === HttpStatus.BAD_REQUEST) {
    sendDomainError(
      response,
      new ValidationFailedError([{ field: 'body', message: 'The request could not be read.' }]),
    );
    return;
  }
  // The contract has no code for the rest, such as an unknown route.
  response.status(error.getStatus()).json(error.getResponse());
}
