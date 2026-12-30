import type { INestApplication } from '@nestjs/common';
import cookieParser from 'cookie-parser';
import { RouteNotFoundError } from './common/domain/request.errors.js';

const API_PREFIX = 'api';

/** Setup shared by the real server and the integration tests, so that both behave the same. */
export function configureApplication(application: INestApplication): void {
  application.setGlobalPrefix(API_PREFIX);
  application.use(cookieParser());
  application.use(rejectAddressesOutsideTheApi);
}

/** NestJS answers unknown routes only below the prefix; Express would answer the rest in HTML. */
function rejectAddressesOutsideTheApi(
  request: { path: string },
  _response: unknown,
  next: (error?: unknown) => void,
): void {
  const pathBelowPrefix = `/${API_PREFIX}/`;
  const requestedPath = request.path.toLowerCase();
  const isInsideApi =
    requestedPath.startsWith(pathBelowPrefix) && requestedPath.length > pathBelowPrefix.length;
  next(isInsideApi ? undefined : new RouteNotFoundError());
}
