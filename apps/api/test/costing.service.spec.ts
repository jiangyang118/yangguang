import { Test } from '@nestjs/testing';
import { InventoryService } from '../src/modules/school/services/inventory.service.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

describe('InventoryService costing', () => {
  it('approves issue with WMA costing', async () => {
    const module = await Test.createTestingModule({ providers: [InventoryService, PrismaService] }).compile();
    const prisma = module.get(PrismaService);
    const svc = module.get(InventoryService);
    // mocks
    jest.spyOn(prisma.inventoryIssue, 'findFirst').mockResolvedValue({ id: 'iss1', orgId: 'o1', status: 'PENDING', lines: [{ id: 'l1', itemId: 'it1', quantity: 2 }] } as any);
    jest.spyOn(prisma.org, 'findUnique').mockResolvedValue({ id: 'o1', costMethod: 'WMA' } as any);
    jest.spyOn(prisma.itemAverageCost, 'findUnique').mockResolvedValue({ orgId: 'o1', itemId: 'it1', avgCost: 50, quantity: 10 } as any);
    jest.spyOn(prisma.itemAverageCost, 'update').mockResolvedValue({} as any);
    jest.spyOn(prisma.inventoryIssueLine, 'update').mockResolvedValue({} as any);
    jest.spyOn(prisma.inventoryIssue, 'update').mockResolvedValue({} as any);
    jest.spyOn(prisma.period, 'findFirst').mockResolvedValue({ id: 'p1' } as any);
    jest.spyOn(prisma.voucher, 'create').mockResolvedValue({ id: 'v1', lines: [] } as any);
    const res = await svc.approveIssue('u1', 'o1', 'iss1');
    expect(res.id).toBe('v1');
  });
});

