import { Injectable, NestMiddleware } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class AuditMiddleware implements NestMiddleware {
  constructor(private prisma: PrismaService) {}
  async use(req: Request, res: Response, next: NextFunction) {
    const start = Date.now();
    const end = () => {
      const ms = Date.now() - start;
      const userId = (req as any).user?.sub || null;
      this.prisma.auditLog
        .create({
          data: {
            userId,
            orgId: (req as any).user?.orgId || null,
            action: `${req.method} ${req.path}`,
            ip: req.ip,
            ua: req.headers['user-agent'] || null,
            status: res.statusCode,
            durationMs: ms,
          },
        })
        .catch(() => undefined);
    };
    res.on('finish', end);
    next();
  }
}

