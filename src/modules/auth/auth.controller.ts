import { Body, Controller, Get, Post, Req, Res } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { FastifyReply } from 'fastify';
import { LoginDto } from '../../common/dto';
import { Public, Request } from '../../common/http';
import { config } from '../../config';
import { AuthService } from './auth.service';
@ApiTags('Authentication')
@Controller('auth')
export class AuthController {
    constructor(private auth: AuthService) { }
    private cookie(reply: FastifyReply, token: string) { reply.setCookie('refresh', token, { httpOnly: true, secure: !['development', 'test'].includes(config().environment), sameSite: 'strict', path: '/api/v1/auth', maxAge: config().refreshSeconds }); }
    @Public()
    @Post('login')
    async login(
    @Body()
    body: LoginDto,
    @Req()
    req: Request,
    @Res({ passthrough: true })
    reply: FastifyReply) { this.auth.origin(req.headers.origin); const result = await this.auth.login(body.email, body.password); this.cookie(reply, result.refresh); return { data: result.data }; }
    @Public()
    @Post('refresh')
    async refresh(
    @Req()
    req: Request,
    @Res({ passthrough: true })
    reply: FastifyReply) { this.auth.origin(req.headers.origin); const result = await this.auth.refresh(req.cookies.refresh); this.cookie(reply, result.refresh); return { data: result.data }; }
    @Public()
    @Post('logout')
    async logout(
    @Req()
    req: Request,
    @Res({ passthrough: true })
    reply: FastifyReply) { this.auth.origin(req.headers.origin); reply.clearCookie('refresh', { path: '/api/v1/auth' }); return this.auth.logout(req.cookies.refresh); }
    @Get('me')
    async me(
    @Req()
    req: Request) { return { data: await this.auth.me(req.user.id) }; }
}
