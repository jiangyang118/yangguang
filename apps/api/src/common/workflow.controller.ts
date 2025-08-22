import { Body, Controller, Param, Post, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { WorkflowService } from './workflow.service.js';
import { RequirePermissions } from './rbac.js';

@ApiTags('workflow')
@ApiBearerAuth()
@Controller('workflows')
export class WorkflowController {
  constructor(private wf: WorkflowService) {}

  @Post(':entity/:entityId/submit')
  @RequirePermissions('workflow.submit')
  async submit(@Param('entity') entity: string, @Param('entityId') entityId: string, @Req() req: any) {
    const data = await this.wf.submit(req.user.orgId, entity, entityId);
    return { code: 0, message: 'ok', data, requestId: null };
  }
  @Post(':entity/:entityId/approve')
  @RequirePermissions('workflow.approve')
  async approve(@Param('entity') entity: string, @Param('entityId') entityId: string, @Req() req: any) {
    const data = await this.wf.approve(req.user.orgId, entity, entityId);
    return { code: 0, message: 'ok', data, requestId: null };
  }
  @Post(':entity/:entityId/reject')
  @RequirePermissions('workflow.reject')
  async reject(@Param('entity') entity: string, @Param('entityId') entityId: string, @Req() req: any, @Body() body: any) {
    const data = await this.wf.reject(req.user.orgId, entity, entityId, body?.reason);
    return { code: 0, message: 'ok', data, requestId: null };
  }
}

