import { ArgumentsHost, Catch, ExceptionFilter, HttpException, Injectable, CanActivate, ExecutionContext, SetMetadata, ForbiddenException, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { FastifyRequest, FastifyReply } from 'fastify';
import { Prisma, Role } from '@prisma/client';
import { Database } from '../database/database.service';
import { config } from '../config';
export type Actor = {
    id: string;
    role: Role;
};
export type Request = FastifyRequest & {
    user: Actor;
};
export const Public = () => SetMetadata('public', true);
export const Roles = (...roles: Role[]) => SetMetadata('roles', roles);
@Injectable()
export class AccessGuard implements CanActivate {
    constructor(private reflector: Reflector, private jwt: JwtService, private db: Database) { }
    async canActivate(context: ExecutionContext) {
        if (this.reflector.getAllAndOverride<boolean>('public', [context.getHandler(), context.getClass()]))
            return true;
        const request = context.switchToHttp().getRequest<Request>();
        const token = request.headers.authorization?.match(/^Bearer (.+)$/)?.[1];
        const user = await this.authenticate(token);
        request.user = user;
        const roles = this.reflector.getAllAndOverride<Role[]>('roles', [context.getHandler(), context.getClass()]);
        if (roles && !roles.includes(user.role))
            throw new ForbiddenException();
        return true;
    }
    async authenticate(token: unknown): Promise<Actor> {
        try {
            if (typeof token !== 'string')
                throw new Error();
            const claims = await this.jwt.verifyAsync<{
                sub: string;
                kind: string;
            }>(token, { secret: config().access, algorithms: ['HS256'], issuer: 'em-lab', audience: 'em-lab-api' });
            if (claims.kind !== 'access')
                throw new Error();
            const user = await this.db.user.findUnique({ where: { id: claims.sub } });
            if (!user?.isActive)
                throw new Error();
            return { id: user.id, role: user.role };
        }
        catch {
            throw new UnauthorizedException();
        }
    }
}
@Catch()
export class Errors implements ExceptionFilter {
    catch(exception: unknown, host: ArgumentsHost) { const req = host.switchToHttp().getRequest<FastifyRequest>(); const reply = host.switchToHttp().getResponse<FastifyReply>(); const status = exception instanceof HttpException ? exception.getStatus() : exception instanceof Prisma.PrismaClientKnownRequestError && exception.code === 'P2025' ? 404 : 500; const response = exception instanceof HttpException ? exception.getResponse() : undefined; reply.status(status).send({ error: { code: status === 400 ? 'VALIDATION_ERROR' : `HTTP_${status}`, message: status === 500 ? 'Internal server error' : exception instanceof Error ? exception.message : 'Request failed', details: typeof response === 'object' ? response : [], requestId: req.id } }); }
}
export function ownership(actor: Actor, ownerId: string) { if (actor.role === 'TRADER' && actor.id !== ownerId)
    throw new ForbiddenException(); }
