import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service.js';
import { parse } from '@fast-csv/parse';
import ExcelJS from 'exceljs';

@Injectable()
export class InventoryService {
  constructor(private prisma: PrismaService) {}

  async approveReceipt(userId: string, orgId: string, id: string) {
    const receipt = await this.prisma.inventoryReceipt.findFirst({ where: { id, orgId, deletedAt: null }, include: { lines: true } });
    if (!receipt) throw new NotFoundException('receipt not found');
    if (receipt.status === 'APPROVED') return receipt;
    const updated = await this.prisma.$transaction(async (tx) => {
      await tx.inventoryReceipt.update({ where: { id }, data: { status: 'APPROVED', approvedBy: userId, approvedAt: new Date() } });
      // Update cost layers (FIFO) and moving average caches
      for (const l of receipt.lines) {
        // create FIFO layer per line
        await tx.inventoryCostLayer.create({ data: { orgId, itemId: l.itemId, quantity: l.quantity, unitCost: l.unitPrice } });
        // update moving average
        const existing = await tx.itemAverageCost.findUnique({ where: { orgId_itemId: { orgId, itemId: l.itemId } } });
        const qty = Number(l.quantity);
        const cost = Number(l.unitPrice) * qty;
        if (!existing) {
          await tx.itemAverageCost.create({ data: { orgId, itemId: l.itemId, quantity: qty, avgCost: l.unitPrice } });
        } else {
          const newQty = Number(existing.quantity) + qty;
          const newCostTotal = Number(existing.avgCost) * Number(existing.quantity) + cost;
          const newAvg = newQty > 0 ? newCostTotal / newQty : 0;
          await tx.itemAverageCost.update({ where: { orgId_itemId: { orgId, itemId: l.itemId } }, data: { quantity: newQty, avgCost: newAvg } });
        }
      }
      // Generate voucher: Dr Inventory, Cr Accounts Payable
      const voucher = await tx.voucher.create({
        data: {
          orgId,
          periodId: await this.resolveOpenPeriodId(tx, orgId),
          createdBy: userId,
          status: 'POSTED',
          lines: {
            create: [
              { accountCode: '1401', debit: receipt.totalAmount, credit: 0 },
              { accountCode: '2202', debit: 0, credit: receipt.totalAmount },
            ],
          },
        },
        include: { lines: true },
      });
      return voucher;
    });
    return updated;
  }

  private async resolveOpenPeriodId(tx: PrismaService, orgId: string) {
    let p = await tx.period.findFirst({ where: { orgId, closed: false }, orderBy: { startDate: 'desc' } });
    if (!p) {
      const start = new Date(); start.setDate(1);
      const end = new Date(start); end.setMonth(end.getMonth() + 1); end.setDate(0);
      p = await tx.period.create({ data: { orgId, code: `${start.getFullYear()}-${String(start.getMonth() + 1).padStart(2, '0')}`, startDate: start, endDate: end, closed: false } });
    }
    return p.id;
  }

  async createIssue(userId: string, orgId: string, body: any) {
    const { lines } = body;
    const issue = await this.prisma.inventoryIssue.create({ data: { orgId, status: 'PENDING', lines: { create: lines.map((l: any) => ({ itemId: l.itemId, quantity: l.quantity })) } } , include: { lines: true }});
    await this.prisma.workflowInstance.create({ data: { orgId, entity: 'InventoryIssue', entityId: issue.id, status: 'DRAFT' } });
    return issue;
  }

  async approveIssue(userId: string, orgId: string, id: string) {
    const issue = await this.prisma.inventoryIssue.findFirst({ where: { id, orgId }, include: { lines: true, } });
    if (!issue) throw new NotFoundException('issue not found');
    if (issue.status === 'APPROVED') return issue;
    const org = await this.prisma.org.findUnique({ where: { id: orgId } });
    const method = org?.costMethod || 'WMA';
    const voucher = await this.prisma.$transaction(async (tx) => {
      let total = 0;
      for (const l of issue.lines) {
        const qty = Number(l.quantity);
        if (method === 'FIFO') {
          let remain = qty;
          let costSum = 0;
          const layers = await tx.inventoryCostLayer.findMany({ where: { orgId, itemId: l.itemId }, orderBy: { createdAt: 'asc' } });
          for (const layer of layers) {
            if (remain <= 0) break;
            const layerQty = Number(layer.quantity);
            const take = Math.min(remain, layerQty);
            costSum += take * Number(layer.unitCost);
            remain -= take;
            await tx.inventoryCostLayer.update({ where: { id: layer.id }, data: { quantity: layerQty - take } });
          }
          if (remain > 0) throw new NotFoundException('insufficient stock');
          total += costSum;
          await tx.inventoryIssueLine.update({ where: { id: l.id }, data: { unitCost: costSum / qty, amount: costSum } });
        } else {
          // WMA
          const avg = await tx.itemAverageCost.findUnique({ where: { orgId_itemId: { orgId, itemId: l.itemId } } });
          const unit = Number(avg?.avgCost || 0);
          const costSum = unit * qty;
          total += costSum;
          await tx.inventoryIssueLine.update({ where: { id: l.id }, data: { unitCost: unit, amount: costSum } });
          if (avg) await tx.itemAverageCost.update({ where: { orgId_itemId: { orgId, itemId: l.itemId } }, data: { quantity: Number(avg.quantity) - qty } });
        }
      }
      await tx.inventoryIssue.update({ where: { id }, data: { status: 'APPROVED', approvedBy: userId, approvedAt: new Date() } });
      // Voucher: Dr Expense 5601 (or cost of goods sold), Cr Inventory 1401
      const voucher = await tx.voucher.create({ data: { orgId, periodId: await this.resolveOpenPeriodId(tx, orgId), status: 'POSTED', createdBy: userId, lines: { create: [ { accountCode: '5601', debit: total, credit: 0 }, { accountCode: '1401', debit: 0, credit: total } ] } }, include: { lines: true } });
      return voucher;
    });
    return voucher;
  }

  async importInitialStockCsv(orgId: string, file: Express.Multer.File) {
    const records: { itemId: string; quantity: number; unitCost: number }[] = [];
    await new Promise<void>((resolve, reject) => {
      parse({ headers: true })
        .on('error', reject)
        .on('data', (row: any) => records.push({ itemId: row.itemId, quantity: Number(row.quantity), unitCost: Number(row.unitCost) }))
        .on('end', () => resolve())
        .write(file.buffer)
        .end();
    });
    await this.prisma.$transaction(async (tx) => {
      for (const r of records) {
        await tx.inventoryCostLayer.create({ data: { orgId, itemId: r.itemId, quantity: r.quantity, unitCost: r.unitCost } });
        const avg = await tx.itemAverageCost.findUnique({ where: { orgId_itemId: { orgId, itemId: r.itemId } } });
        if (!avg) await tx.itemAverageCost.create({ data: { orgId, itemId: r.itemId, quantity: r.quantity, avgCost: r.unitCost } });
        else {
          const newQty = Number(avg.quantity) + r.quantity;
          const newCostTotal = Number(avg.avgCost) * Number(avg.quantity) + r.unitCost * r.quantity;
          const newAvg = newQty ? newCostTotal / newQty : 0;
          await tx.itemAverageCost.update({ where: { orgId_itemId: { orgId, itemId: r.itemId } }, data: { quantity: newQty, avgCost: newAvg } });
        }
      }
    });
    return records.length;
  }

  async exportInventoryStats(orgId: string, format: string) {
    // simple totals by item from average store
    const rows = await this.prisma.itemAverageCost.findMany({ where: { orgId }, include: { item: true } });
    if (format.toLowerCase() === 'xlsx') {
      const wb = new ExcelJS.Workbook();
      const ws = wb.addWorksheet('库存');
      ws.addRow(['ItemId', 'Name', 'Qty', 'AvgCost']);
      rows.forEach(r => ws.addRow([r.itemId, r.item?.name, String(r.quantity), String(r.avgCost)]));
      const buf = await wb.xlsx.writeBuffer();
      return { buffer: Buffer.from(buf), mime: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', name: 'inventory.xlsx' };
    }
    const header = 'ItemId,Name,Qty,AvgCost\n';
    const csv = header + rows.map(r => `${r.itemId},${r.item?.name},${r.quantity},${r.avgCost}`).join('\n');
    return { buffer: Buffer.from(csv), mime: 'text/csv', name: 'inventory.csv' };
  }
}
