import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { Logger, LogLevel } from '@nestjs/common';

const LOG_LEVELS: LogLevel[] = ['development'].includes(process.env.NODE_ENV!)
  ? ['log', 'error', 'warn', 'debug', 'verbose']
  : ['log', 'error', 'warn'];

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    bufferLogs: true,
    httpsOptions: undefined,
    logger: LOG_LEVELS,
  });

  const logger = new Logger('main');
  app.useLogger(logger);

  const appPort = process.env.PORT ?? 3000;
  await app.listen(appPort);

  logger.log(`Application is running on: ${appPort}`);
  logger.debug(`ENV: ${process.env.NODE_ENV}`);
}

bootstrap();
