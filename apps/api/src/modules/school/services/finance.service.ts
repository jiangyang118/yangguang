import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service.js';

@Injectable()
export class FinanceService {
  constructor(private prisma: PrismaService) {}

  async trialBalance(orgId: string, periodCode: string) {
    const period = await this.prisma.period.findFirst({ where: { orgId, code: periodCode } });
    if (!period) return [];
    const lines = await this.prisma.voucherLine.findMany({
      where: { voucher: { orgId, periodId: period.id } },
    });
    const byAcc = new Map<string, { accountCode: string; debit: number; credit: number }>();
    for (const l of lines) {
      const o = byAcc.get(l.accountCode) || { accountCode: l.accountCode, debit: 0, credit: 0 };
      o.debit += Number(l.debit);
      o.credit += Number(l.credit);
      byAcc.set(l.accountCode, o);
    }
    return Array.from(byAcc.values());
  }
}

