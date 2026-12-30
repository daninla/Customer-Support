import type { NestExpressApplication } from '@nestjs/platform-express';
import cookieParser from 'cookie-parser';
import { RouteNotFoundError } from './common/domain/request.errors.js';

const API_PREFIX = 'api';
// Only the nginx of the web container stands between a browser and this server.
const TRUSTED_PROXY_COUNT = 1;

/** Setup shared by the real server and the integration tests, so that both behave the same. */
export function configureApplication(application: NestExpressApplication): void {
  // The client address is then the one nginx appended to `X-Forwarded-For`; anything a caller
  // wrote before it is ignored.
  application.set('trust proxy', TRUSTED_PROXY_COUNT);
  application.disable('x-powered-by');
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
