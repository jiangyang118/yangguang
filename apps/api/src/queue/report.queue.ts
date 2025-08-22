import { Injectable, OnModuleInit } from '@nestjs/common';
import { Queue, Worker, JobsOptions } from 'bullmq';
import { createWriteStream, mkdirSync } from 'fs';
import { PrismaService } from '../prisma/prisma.service.js';
import ExcelJS from 'exceljs';
import PDFDocument from 'pdfkit';

@Injectable()
export class ReportQueue implements OnModuleInit {
  queue: Queue;
  constructor(private prisma: PrismaService) {
    this.queue = new Queue('reports', { connection: { url: process.env.REDIS_URL || 'redis://localhost:6379' } });
  }
  async onModuleInit() {
    mkdirSync('storage', { recursive: true });
    new Worker('reports', async (job) => {
      const { orgId, title, format } = job.data as { orgId: string; title: string; format: 'PDF' | 'XLSX' };
      if (format === 'XLSX') {
        const wb = new ExcelJS.Workbook();
        const ws = wb.addWorksheet('Report');
        ws.addRow(['标题', title]);
        ws.addRow(['时间', new Date().toISOString()]);
        const file = `storage/report-${job.id}.xlsx`;
        await wb.xlsx.writeFile(file);
        const att = await this.prisma.attachment.create({ data: { orgId, url: `/files/${file.split('/').pop()}`, name: `report-${job.id}.xlsx`, mime: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' } });
        await this.prisma.publicityReport.update({ where: { id: job.name }, data: { status: 'DONE', attachmentId: att.id } });
      } else {
        const file = `storage/report-${job.id}.pdf`;
        const doc = new PDFDocument();
        doc.pipe(createWriteStream(file));
        doc.fontSize(18).text(title);
        doc.text(`生成时间: ${new Date().toISOString()}`);
        doc.end();
        const att = await this.prisma.attachment.create({ data: { orgId, url: `/files/${file.split('/').pop()}`, name: `report-${job.id}.pdf`, mime: 'application/pdf' } });
        await this.prisma.publicityReport.update({ where: { id: job.name }, data: { status: 'DONE', attachmentId: att.id } });
      }
    }, { connection: { url: process.env.REDIS_URL || 'redis://localhost:6379' } });
  }

  async enqueueReport(reportId: string, data: any, opts?: JobsOptions) {
    return this.queue.add(reportId, data, { removeOnComplete: 100, removeOnFail: 100, ...opts });
  }
}

