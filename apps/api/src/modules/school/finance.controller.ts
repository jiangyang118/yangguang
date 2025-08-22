import { Controller, Get, Query, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { FinanceService } from './services/finance.service.js';
import { RequirePermissions } from '../../common/rbac.js';

@ApiTags('school-finance')
@ApiBearerAuth()
@Controller('school/fin')
export class FinanceController {
  constructor(private service: FinanceService) {}

  @Get('ledgers/trial-balance')
  @RequirePermissions('school.fin.ledger.read')
  async trialBalance(@Query('period') period: string, @Req() req: any) {
    const data = await this.service.trialBalance(req.user.orgId, period);
    return { code: 0, message: 'ok', data, requestId: null };
  }
}

