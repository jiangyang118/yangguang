import { Injectable, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class WorkflowService {
  constructor(private prisma: PrismaService) {}

  async submit(orgId: string, entity: string, entityId: string) {
    const inst = await this.prisma.workflowInstance.findFirst({ where: { orgId, entity, entityId } });
    if (!inst) throw new BadRequestException('workflow not found');
    if (inst.status !== 'DRAFT') throw new BadRequestException('invalid state');
    return this.prisma.workflowInstance.update({ where: { id: inst.id }, data: { status: 'REVIEW', history: { ...(inst.history as any), submitAt: new Date() } } });
  }

  async approve(orgId: string, entity: string, entityId: string) {
    const inst = await this.prisma.workflowInstance.findFirst({ where: { orgId, entity, entityId } });
    if (!inst) throw new BadRequestException('workflow not found');
    if (inst.status !== 'REVIEW') throw new BadRequestException('invalid state');
    return this.prisma.workflowInstance.update({ where: { id: inst.id }, data: { status: 'APPROVED', history: { ...(inst.history as any), approveAt: new Date() } } });
  }

  async reject(orgId: string, entity: string, entityId: string, reason?: string) {
    const inst = await this.prisma.workflowInstance.findFirst({ where: { orgId, entity, entityId } });
    if (!inst) throw new BadRequestException('workflow not found');
    if (inst.status !== 'REVIEW') throw new BadRequestException('invalid state');
    return this.prisma.workflowInstance.update({ where: { id: inst.id }, data: { status: 'REJECTED', history: { ...(inst.history as any), rejectAt: new Date(), reason } } });
  }
}

