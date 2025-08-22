import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { JwtService } from '@nestjs/jwt';
import argon2 from 'argon2';

@Injectable()
export class AuthService {
  constructor(private prisma: PrismaService, private jwt: JwtService) {}

  async validateAndLogin(username: string, password: string) {
    const user = await this.prisma.user.findFirst({ where: { username, deletedAt: null }, include: { org: true, roles: { include: { permissions: true } } } });
    if (!user) throw new UnauthorizedException('Invalid credentials');
    const ok = await argon2.verify(user.passwordHash, password);
    if (!ok) throw new UnauthorizedException('Invalid credentials');
    const payload = { sub: user.id, orgId: user.orgId, roles: user.roles.map(r => r.key) };
    const accessToken = await this.jwt.signAsync(payload);
    return {
      accessToken,
      user: { id: user.id, username: user.username, orgId: user.orgId, orgType: user.org.type, roles: user.roles.map(r => r.key) },
      permissions: [...new Set(user.roles.flatMap(r => r.permissions.map(p => p.key)))],
    };
  }
}

