import { Injectable, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service.js';

@Injectable()
export class ProcurementService {
  constructor(private prisma: PrismaService) {}

  async listItems(orgId: string, source: string, keyword: string) {
    if (source === 'pool') {
      return this.prisma.item.findMany({
        where: { orgId: null, deletedAt: null, name: { contains: keyword, mode: 'insensitive' } },
        take: 50,
      });
    }
    return this.prisma.item.findMany({
      where: { orgId, deletedAt: null, name: { contains: keyword, mode: 'insensitive' } },
      take: 50,
    });
  }

  async createOrder(userId: string, orgId: string, body: any) {
    const { supplierId, lines } = body;
    if (!Array.isArray(lines) || lines.length === 0) throw new BadRequestException('lines required');
    const order = await this.prisma.purchaseOrder.create({
      data: {
        orgId,
        createdBy: userId,
        supplierId,
        status: 'DRAFT',
        lines: { create: lines.map((l: any) => ({ itemId: l.itemId, quantity: l.quantity, unitPrice: l.unitPrice })) },
      },
      include: { lines: true },
    });
    // Create a workflow instance in DRAFT
    await this.prisma.workflowInstance.create({ data: { orgId, entity: 'PurchaseOrder', entityId: order.id, status: 'DRAFT' } });
    return order;
  }
}

