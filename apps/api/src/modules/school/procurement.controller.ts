import { Controller, Get, Query, Post, Body, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { RequirePermissions } from '../../common/rbac.js';
import { ProcurementService } from './services/procurement.service.js';

@ApiTags('school-procurement')
@ApiBearerAuth()
@Controller('school/procurement')
export class ProcurementController {
  constructor(private service: ProcurementService) {}

  @Get('items')
  @RequirePermissions('school.procurement.items.read')
  async listItems(@Query('source') source = 'pool', @Query('keyword') keyword = '', @Req() req: any) {
    const data = await this.service.listItems(req.user.orgId, source, keyword);
    return { code: 0, message: 'ok', data, requestId: null };
  }

  @Post('orders')
  @RequirePermissions('school.procurement.orders.create')
  async createOrder(@Body() body: any, @Req() req: any) {
    const data = await this.service.createOrder(req.user.sub, req.user.orgId, body);
    return { code: 0, message: 'ok', data, requestId: null };
  }
}

