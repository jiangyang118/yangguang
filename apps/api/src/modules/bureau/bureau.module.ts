import { Module } from '@nestjs/common';
import { BureauController } from './bureau.controller.js';
import { APP_GUARD } from '@nestjs/core';
import { JwtAuthGuard, RbacGuard } from '../../common/rbac.js';

@Module({
  controllers: [BureauController],
  providers: [
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: RbacGuard },
  ],
})
export class BureauModule {}

