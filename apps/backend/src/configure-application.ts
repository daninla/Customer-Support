import type { INestApplication } from '@nestjs/common';
import cookieParser from 'cookie-parser';

/** Setup shared by the real server and the integration tests, so that both behave the same. */
export function configureApplication(application: INestApplication): void {
  application.setGlobalPrefix('api');
  application.use(cookieParser());
}
