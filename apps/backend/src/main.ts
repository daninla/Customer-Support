import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { readEnvironment } from './config/environment.js';
import { configureApplication } from './configure-application.js';

const environment = readEnvironment();
const application = await NestFactory.create(AppModule);
configureApplication(application);
application.enableShutdownHooks();
await application.listen(environment.PORT);
