import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, { cors: true });
  app.use(helmet());
  app.setGlobalPrefix('/api/v1');
  const limiter = rateLimit({
    windowMs: Number(process.env.RATE_LIMIT_WINDOW || 60000),
    max: Number(process.env.RATE_LIMIT_MAX || 200),
  });
  // @ts-ignore types mismatch but works in Express
  app.use(limiter);
  app.useGlobalPipes(
    new ValidationPipe({ whitelist: true, transform: true, forbidUnknownValues: true }),
  );

  const config = new DocumentBuilder()
    .setTitle('Canteen Budget API')
    .setVersion('1.0')
    .addBearerAuth()
    .build();
  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('/api/docs', app, document);

  // serve files from storage
  const expressApp = app.getHttpAdapter().getInstance();
  expressApp.use('/files', (await import('express')).default.static('storage'));

  const port = process.env.API_PORT ? Number(process.env.API_PORT) : 3000;
  await app.listen(port);
  // eslint-disable-next-line no-console
  console.log(`API running at http://localhost:${port}`);
}

bootstrap();
