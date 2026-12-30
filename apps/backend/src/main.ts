import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { readEnvironment } from './config/environment.js';

const environment = readEnvironment();
const application = await NestFactory.create(AppModule);
application.setGlobalPrefix('api');
application.enableShutdownHooks();
await application.listen(environment.PORT);
