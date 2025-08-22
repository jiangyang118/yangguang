import { Controller, Post, Param, Get, Body, ApiBearerAuth, ApiTags, Req, UploadedFile, UseInterceptors, Res, Query } from '@nestjs/common';
import { InventoryService } from './services/inventory.service.js';
import { RequirePermissions } from '../../common/rbac.js';
import { FileInterceptor } from '@nestjs/platform-express';
import { Response } from 'express';

@ApiTags('school-inventory')
@ApiBearerAuth()
@Controller('school/inventory')
export class InventoryController {
  constructor(private service: InventoryService) {}

  @Post('receipts/:id/approve')
  @RequirePermissions('school.inventory.receipts.approve')
  async approveReceipt(@Param('id') id: string, @Req() req: any) {
    const data = await this.service.approveReceipt(req.user.sub, req.user.orgId, id);
    return { code: 0, message: 'ok', data, requestId: null };
  }

  @Post('issues')
  @RequirePermissions('school.inventory.issues.create')
  async createIssue(@Body() body: any, @Req() req: any) {
    const data = await this.service.createIssue(req.user.sub, req.user.orgId, body);
    return { code: 0, message: 'ok', data, requestId: null };
  }

  @Post('issues/:id/approve')
  @RequirePermissions('school.inventory.issues.approve')
  async approveIssue(@Param('id') id: string, @Req() req: any) {
    const data = await this.service.approveIssue(req.user.sub, req.user.orgId, id);
    return { code: 0, message: 'ok', data, requestId: null };
  }

  @Post('import')
  @UseInterceptors(FileInterceptor('file'))
  @RequirePermissions('school.inventory.import')
  async importCsv(@UploadedFile() file: Express.Multer.File, @Req() req: any) {
    const count = await this.service.importInitialStockCsv(req.user.orgId, file);
    return { code: 0, message: 'ok', data: { count }, requestId: null };
  }

  @Get('stats/export')
  @RequirePermissions('school.inventory.export')
  async exportCsv(@Res() res: Response, @Req() req: any, @Query('format') format = 'csv') {
    const { buffer, mime, name } = await this.service.exportInventoryStats(req.user.orgId, format);
    res.setHeader('Content-Type', mime);
    res.setHeader('Content-Disposition', `attachment; filename=${name}`);
    res.end(buffer);
  }
}
