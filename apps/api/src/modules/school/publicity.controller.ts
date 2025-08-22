import { Body, Controller, Get, Param, Post, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { PrismaService } from '../../prisma/prisma.service.js';
import { RequirePermissions } from '../../common/rbac.js';
import { ReportQueue } from '../../queue/report.queue.js';

@ApiTags('school-publicity')
@ApiBearerAuth()
@Controller('school/publicity')
export class PublicityController {
  constructor(private prisma: PrismaService, private rq: ReportQueue) {}

  @Post('reports')
  @RequirePermissions('school.publicity.reports.create')
  async createReport(@Body() body: any, @Req() req: any) {
    const report = await this.prisma.publicityReport.create({ data: { orgId: req.user.orgId, title: body.title || '公示报表', format: (body.format || 'PDF').toUpperCase() } });
    await this.rq.enqueueReport(report.id, { orgId: req.user.orgId, title: report.title, format: report.format });
    return { code: 0, message: 'ok', data: report, requestId: null };
  }

  @Get('reports/:id')
  @RequirePermissions('school.publicity.reports.read')
  async getReport(@Param('id') id: string) {
    const report = await this.prisma.publicityReport.findUnique({ where: { id }, include: { attachment: true } });
    return { code: 0, message: 'ok', data: report, requestId: null };
  }
}

