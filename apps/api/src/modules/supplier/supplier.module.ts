import { Module } from '@nestjs/common';
import { SupplierController } from './supplier.controller.js';
import { APP_GUARD } from '@nestjs/core';
import { JwtAuthGuard, RbacGuard } from '../../common/rbac.js';

@Module({
  controllers: [SupplierController],
  providers: [
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: RbacGuard },
  ],
})
export class SupplierModule {}

