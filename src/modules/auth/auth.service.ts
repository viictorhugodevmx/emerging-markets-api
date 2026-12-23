import { Injectable, UnauthorizedException, ForbiddenException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { randomUUID } from 'node:crypto';
import { Database } from '../../database/database.service';
import { digest, verifyPassword } from '../../common/security';
import { config } from '../../config';
const safe = { id: true, email: true, firstName: true, lastName: true, role: true, isActive: true } as const;
@Injectable()
export class AuthService {
    constructor(private db: Database, private jwt: JwtService) { }
    async login(email: string, password: string) { if (!['development', 'test'].includes(config().environment) && ['admin@em-lab.example', 'trader@em-lab.example', 'analyst@em-lab.example'].includes(email.trim().toLowerCase()))
        throw new UnauthorizedException('Demo login disabled'); const user = await this.db.user.findUnique({ where: { email: email.trim().toLowerCase() } }); if (!user?.isActive || !await verifyPassword(password, user.passwordHash))
        throw new UnauthorizedException('Invalid credentials'); return this.issue(user.id); }
    async issue(userId: string, previous?: string) {
        const c = config();
        const id = randomUUID();
        const refresh = await this.jwt.signAsync({ sub: userId, kind: 'refresh', jti: id }, { secret: c.refresh, expiresIn: c.refreshSeconds, issuer: 'em-lab', audience: 'em-lab-session' });
        const user = await this.db.$transaction(async (tx) => { if (previous) {
            const changed = await tx.refreshSession.updateMany({ where: { tokenDigest: digest(previous), revokedAt: null, expiresAt: { gt: new Date() } }, data: { revokedAt: new Date(), lastUsedAt: new Date() } });
            if (changed.count !== 1)
                throw new UnauthorizedException();
        } const user = await tx.user.findUnique({ where: { id: userId }, select: safe }); if (!user?.isActive)
            throw new UnauthorizedException(); await tx.refreshSession.create({ data: { id, userId, tokenDigest: digest(refresh), expiresAt: new Date(Date.now() + c.refreshSeconds * 1000) } }); await tx.auditLog.create({ data: { actorId: userId, action: previous ? 'AUTH_REFRESH' : 'AUTH_LOGIN', entityType: 'RefreshSession', entityId: id, correlationId: randomUUID() } }); return user; });
        const accessToken = await this.jwt.signAsync({ sub: user.id, kind: 'access' }, { secret: c.access, expiresIn: c.accessSeconds, issuer: 'em-lab', audience: 'em-lab-api' });
        return { refresh, data: { accessToken, expiresIn: c.accessSeconds, user } };
    }
    async refresh(token?: string) { try {
        if (!token)
            throw new Error();
        const claims = await this.jwt.verifyAsync<{
            sub: string;
            kind: string;
        }>(token, { secret: config().refresh, algorithms: ['HS256'], issuer: 'em-lab', audience: 'em-lab-session' });
        if (claims.kind !== 'refresh')
            throw new Error();
        return await this.issue(claims.sub, token);
    }
    catch {
        throw new UnauthorizedException();
    } }
    async logout(token?: string) { if (token)
        await this.db.$transaction(async (tx) => { const session = await tx.refreshSession.findUnique({ where: { tokenDigest: digest(token) } }); if (session && !session.revokedAt) {
            await tx.refreshSession.update({ where: { id: session.id }, data: { revokedAt: new Date() } });
            await tx.auditLog.create({ data: { actorId: session.userId, action: 'AUTH_LOGOUT', entityType: 'RefreshSession', entityId: session.id, correlationId: randomUUID() } });
        } }); return { data: { revoked: true } }; }
    origin(origin?: string) { if (origin && !config().origins.includes(origin))
        throw new ForbiddenException('Origin not allowed'); }
    me(id: string) { return this.db.user.findUniqueOrThrow({ where: { id }, select: safe }); }
}
