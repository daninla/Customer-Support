import 'reflect-metadata';
import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module.js';
import { warnWhenSessionCookieIsNotSecure } from './common/session.js';
import { readEnvironment } from './config/environment.js';
import { configureApplication } from './configure-application.js';

const environment = readEnvironment();
const application = await NestFactory.create<NestExpressApplication>(AppModule);
configureApplication(application);
application.enableShutdownHooks();
warnWhenSessionCookieIsNotSecure(new Logger('Session'));
await application.listen(environment.PORT);
