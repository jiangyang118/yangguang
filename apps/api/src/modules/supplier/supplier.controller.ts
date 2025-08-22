import { Body, Controller, Param, Post, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { PrismaService } from '../../prisma/prisma.service.js';
import { RequirePermissions } from '../../common/rbac.js';

@ApiTags('supplier')
@ApiBearerAuth()
@Controller('supplier')
export class SupplierController {
  constructor(private prisma: PrismaService) {}

  @Post('quotations/:itemId')
  @RequirePermissions('supplier.quotations.upsert')
  async upsertQuotation(@Param('itemId') itemId: string, @Body() body: any, @Req() req: any) {
    const price = Number(body.price);
    const orgId = req.user.orgId;
    const supplier = await this.prisma.supplier.findFirst({ where: { orgId, deletedAt: null } });
    const data = await this.prisma.itemPrice.upsert({
      where: { orgId_supplierId_itemId: { orgId, supplierId: supplier!.id, itemId } },
      update: { price },
      create: { orgId, supplierId: supplier!.id, itemId, price },
    });
    return { code: 0, message: 'ok', data, requestId: null };
  }
}

