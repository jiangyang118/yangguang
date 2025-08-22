import { PrismaClient } from '@prisma/client';
import argon2 from 'argon2';

const prisma = new PrismaClient();

async function main() {
  // Orgs: Bureau A, Schools S1 S2, Supplier V1
  const bureau = await prisma.org.upsert({ where: { id: 'bureau-a' }, update: {}, create: { id: 'bureau-a', name: '教育局A', type: 'BUREAU' } });
  const s1 = await prisma.org.upsert({ where: { id: 'school-s1' }, update: {}, create: { id: 'school-s1', name: '学校S1', type: 'SCHOOL', parentId: bureau.id } });
  const s2 = await prisma.org.upsert({ where: { id: 'school-s2' }, update: {}, create: { id: 'school-s2', name: '学校S2', type: 'SCHOOL', parentId: bureau.id } });
  const v1 = await prisma.org.upsert({ where: { id: 'supplier-v1' }, update: {}, create: { id: 'supplier-v1', name: '供应商V1', type: 'SUPPLIER', parentId: bureau.id } });

  // Permissions
  const permKeys = [
    'school.procurement.items.read', 'school.procurement.orders.create',
    'school.inventory.receipts.approve', 'school.fin.ledger.read',
    'school.inventory.issues.create','school.inventory.issues.approve','school.inventory.import','school.inventory.export',
    'school.publicity.reports.create','school.publicity.reports.read',
    'workflow.submit','workflow.approve','workflow.reject',
    'bureau.analytics.read', 'supplier.quotations.upsert'
  ];
  await Promise.all(permKeys.map((key) => prisma.permission.upsert({ where: { key }, update: {}, create: { key, name: key } })));

  // Roles with permissions
  const schoolAdmin = await prisma.role.upsert({ where: { orgId_key: { orgId: s1.id, key: 'school-admin' } }, update: {}, create: { orgId: s1.id, key: 'school-admin', name: '学校管理员' } });
  const bureauAdmin = await prisma.role.upsert({ where: { orgId_key: { orgId: bureau.id, key: 'bureau-admin' } }, update: {}, create: { orgId: bureau.id, key: 'bureau-admin', name: '教育局管理员' } });
  const supplierAdmin = await prisma.role.upsert({ where: { orgId_key: { orgId: v1.id, key: 'supplier-admin' } }, update: {}, create: { orgId: v1.id, key: 'supplier-admin', name: '供应商管理员' } });

  const [p1, p2, p3, p4, p5, p6] = await prisma.permission.findMany({ where: { key: { in: permKeys } }, orderBy: { key: 'asc' } });
  const permsAll = await prisma.permission.findMany({});
  const connectSchool = permsAll.filter(p => p.key.startsWith('school.') || p.key.startsWith('workflow.')).map(p => ({ id: p.id }));
  await prisma.$transaction([
    prisma.role.update({ where: { id: schoolAdmin.id }, data: { permissions: { set: [], connect: connectSchool } } }),
    prisma.role.update({ where: { id: bureauAdmin.id }, data: { permissions: { set: [], connect: permsAll.filter(p => p.key.startsWith('bureau.')).map(p => ({ id: p.id })) } } }),
    prisma.role.update({ where: { id: supplierAdmin.id }, data: { permissions: { set: [], connect: permsAll.filter(p => p.key.startsWith('supplier.')).map(p => ({ id: p.id })) } } }),
  ]);

  // Users
  const pass = await argon2.hash('123456');
  await prisma.user.upsert({ where: { username: 's1admin' }, update: {}, create: { username: 's1admin', passwordHash: pass, displayName: 'S1 管理员', orgId: s1.id } });
  await prisma.user.upsert({ where: { username: 'bureau' }, update: {}, create: { username: 'bureau', passwordHash: pass, displayName: '教育局', orgId: bureau.id } });
  await prisma.user.upsert({ where: { username: 'v1' }, update: {}, create: { username: 'v1', passwordHash: pass, displayName: '供应商V1', orgId: v1.id } });
  const [u1, ub, uv] = await Promise.all([
    prisma.user.findUnique({ where: { username: 's1admin' } }),
    prisma.user.findUnique({ where: { username: 'bureau' } }),
    prisma.user.findUnique({ where: { username: 'v1' } }),
  ]);
  await prisma.$transaction([
    prisma.role.update({ where: { id: schoolAdmin.id }, data: { users: { connect: [{ id: u1!.id }] } } }),
    prisma.role.update({ where: { id: bureauAdmin.id }, data: { users: { connect: [{ id: ub!.id }] } } }),
    prisma.role.update({ where: { id: supplierAdmin.id }, data: { users: { connect: [{ id: uv!.id }] } } }),
  ]);

  // Supplier entity for supplier org
  const supV1 = await prisma.supplier.upsert({ where: { id: 'sup-v1' }, update: {}, create: { id: 'sup-v1', orgId: v1.id, name: '供应商V1' } });

  // Pool items (bureau)
  const poolItems = await prisma.$transaction(
    Array.from({ length: 10 }).map((_, i) =>
      prisma.item.upsert({
        where: { id: `item-${i + 1}` },
        update: {},
        create: { id: `item-${i + 1}`, orgId: null, code: `I${i + 1}`, name: `食材${i + 1}`, unit: 'kg', shelfLife: 365 },
      }),
    ),
  );

  // Supplier quotations for S1 (org = supplier org for price record)
  await prisma.$transaction(
    poolItems.slice(0, 10).map((it, i) =>
      prisma.itemPrice.upsert({
        where: { orgId_supplierId_itemId: { orgId: v1.id, supplierId: supV1.id, itemId: it.id } },
        update: { price: (i + 1) * 10 },
        create: { orgId: v1.id, supplierId: supV1.id, itemId: it.id, price: (i + 1) * 10 },
      }),
    ),
  );

  // Simple dining registrations for chart
  await prisma.$transaction(
    Array.from({ length: 7 }).map((_, i) =>
      prisma.diningRegistration.create({ data: { orgId: s1.id, date: new Date(Date.now() - i * 86400000) } }),
    ),
  );

  // Example receipt for approve flow
  const rec = await prisma.inventoryReceipt.create({
    data: {
      orgId: s1.id,
      totalAmount: 1000,
      lines: { create: [{ itemId: poolItems[0].id, quantity: 10, unitPrice: 100 }] },
    },
  });
  console.log('Seed InventoryReceipt ID:', rec.id);

  // Minimal ledger accounts for display and costing
  await prisma.ledgerAccount.upsert({ where: { id: 'acc-1401' }, update: {}, create: { id: 'acc-1401', orgId: s1.id, code: '1401', name: '库存物资' } });
  await prisma.ledgerAccount.upsert({ where: { id: 'acc-2202' }, update: {}, create: { id: 'acc-2202', orgId: s1.id, code: '2202', name: '应付账款' } });
  await prisma.ledgerAccount.upsert({ where: { id: 'acc-5601' }, update: {}, create: { id: 'acc-5601', orgId: s1.id, code: '5601', name: '营业成本' } });

  // Set cost method
  await prisma.org.update({ where: { id: s1.id }, data: { costMethod: 'WMA' } });

  console.log('Seed completed');
}

main().finally(async () => await prisma.$disconnect());
