import { Module } from '@nestjs/common';
import { ProcurementController } from './procurement.controller.js';
import { InventoryController } from './inventory.controller.js';
import { FinanceController } from './finance.controller.js';
import { PublicityController } from './publicity.controller.js';
import { ProcurementService } from './services/procurement.service.js';
import { InventoryService } from './services/inventory.service.js';
import { FinanceService } from './services/finance.service.js';
import { RbacGuard, JwtAuthGuard } from '../../common/rbac.js';
import { APP_GUARD } from '@nestjs/core';

@Module({
  controllers: [ProcurementController, InventoryController, FinanceController, PublicityController],
  providers: [
    ProcurementService,
    InventoryService,
    FinanceService,
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: RbacGuard },
  ],
})
export class SchoolModule {}
