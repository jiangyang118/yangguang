import { Test } from '@nestjs/testing';
import { FinanceService } from '../src/modules/school/services/finance.service.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

describe('FinanceService', () => {
  it('aggregates voucher lines by account', async () => {
    const module = await Test.createTestingModule({
      providers: [FinanceService, PrismaService],
    }).compile();
    const prisma = module.get(PrismaService);
    const service = module.get(FinanceService);
    // Mock prisma calls
    const period = { id: 'p1' } as any;
    jest.spyOn(prisma.period, 'findFirst').mockResolvedValue(period);
    jest.spyOn(prisma.voucherLine, 'findMany').mockResolvedValue([
      { accountCode: '1401', debit: 100, credit: 0 } as any,
      { accountCode: '1401', debit: 0, credit: 50 } as any,
      { accountCode: '2202', debit: 0, credit: 100 } as any,
    ]);
    const res = await service.trialBalance('org1', '2025-08');
    expect(res.find((r: any) => r.accountCode === '1401')!.debit).toBe(100);
    expect(res.find((r: any) => r.accountCode === '1401')!.credit).toBe(50);
    expect(res.find((r: any) => r.accountCode === '2202')!.credit).toBe(100);
  });
});

