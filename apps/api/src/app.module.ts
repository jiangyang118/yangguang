import { Module, MiddlewareConsumer } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { PrismaModule } from './prisma/prisma.module.js';
import { AuthModule } from './auth/auth.module.js';
import { SchoolModule } from './modules/school/school.module.js';
import { SupplierModule } from './modules/supplier/supplier.module.js';
import { BureauModule } from './modules/bureau/bureau.module.js';
import { AuditMiddleware } from './common/audit.middleware.js';
import { APP_FILTER } from '@nestjs/core';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter.js';
import { ReportQueue } from './queue/report.queue.js';
import { WorkflowController } from './common/workflow.controller.js';
import { WorkflowService } from './common/workflow.service.js';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    PrismaModule,
    AuthModule,
    SchoolModule,
    SupplierModule,
    BureauModule,
  ],
  controllers: [WorkflowController],
  providers: [
    { provide: APP_FILTER, useClass: AllExceptionsFilter },
    ReportQueue,
    WorkflowService,
  ],
})
export class AppModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(AuditMiddleware).forRoutes('*');
  }
}
