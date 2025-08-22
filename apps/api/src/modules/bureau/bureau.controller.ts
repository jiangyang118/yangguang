import { Controller, Get, Query, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { PrismaService } from '../../prisma/prisma.service.js';
import { RequirePermissions } from '../../common/rbac.js';

@ApiTags('bureau-analytics')
@ApiBearerAuth()
@Controller('bureau/analytics')
export class BureauController {
  constructor(private prisma: PrismaService) {}

  @Get('overview')
  @RequirePermissions('bureau.analytics.read')
  async overview(@Query('schoolId') schoolId: string | undefined, @Query('from') from: string | undefined, @Query('to') to: string | undefined, @Req() req: any) {
    // Summarize purchase amounts and dining counts within date range
    const where: any = { deletedAt: null };
    if (schoolId) where.orgId = schoolId;
    if (from || to) where.createdAt = { gte: from ? new Date(from) : undefined, lte: to ? new Date(to) : undefined };
    const orders = await this.prisma.purchaseOrder.findMany({ where, include: { lines: true } });
    const totalPurchase = orders.reduce((s, o) => s + o.lines.reduce((ss, l) => ss + Number(l.quantity) * Number(l.unitPrice), 0), 0);
    const dining = await this.prisma.diningRegistration.count({ where: { orgId: schoolId || undefined } });
    const perCapita = dining ? totalPurchase / dining : 0;
    return { code: 0, message: 'ok', data: { totalPurchase, dining, perCapita }, requestId: null };
  }
}

