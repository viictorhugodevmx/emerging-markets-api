import { Body, Controller, ForbiddenException, Get, Injectable, OnModuleDestroy, Patch, Post } from '@nestjs/common';
import { WebSocketGateway, WebSocketServer, SubscribeMessage, ConnectedSocket, MessageBody, OnGatewayConnection } from '@nestjs/websockets';
import { ApiPropertyOptional, ApiTags } from '@nestjs/swagger';
import { IsBoolean, IsInt, IsOptional, Min, Max, isUUID } from 'class-validator';
import { Namespace, Socket } from 'socket.io';
import { randomUUID } from 'node:crypto';
import Decimal from 'decimal.js';
import { Database } from '../../database/database.service';
import { AccessGuard, Roles } from '../../common/http';
import { config } from '../../config';
import { bps, quoteValues } from '../../common/finance';
export class SettingsDto {
    @ApiPropertyOptional()
    @IsOptional()
    @IsInt()
    @Min(250)
    @Max(5000)
    intervalMs?: number;
    @ApiPropertyOptional()
    @IsOptional()
    @IsInt()
    @Min(1)
    @Max(100)
    instrumentsPerTick?: number;
    @ApiPropertyOptional()
    @IsOptional()
    @IsInt()
    @Min(0)
    @Max(3000)
    latencyMs?: number;
    @ApiPropertyOptional()
    @IsOptional()
    @IsBoolean()
    failQuotes?: boolean;
    @ApiPropertyOptional()
    @IsOptional()
    @IsBoolean()
    disconnectSockets?: boolean;
}
@WebSocketGateway({ namespace: '/market', cors: { origin: (process.env.ALLOWED_ORIGINS ?? 'http://localhost:3000').split(','), credentials: true } })
export class MarketGateway implements OnGatewayConnection, OnModuleDestroy {
    @WebSocketServer()
    server!: Namespace;
    private timers = new Map<string, NodeJS.Timeout>();
    constructor(private guard: AccessGuard, private db: Database) { }
    async handleConnection(socket: Socket) { try {
        if (socket.handshake.headers.origin && !config().origins.includes(socket.handshake.headers.origin))
            throw new Error();
        await this.guard.authenticate(socket.handshake.auth.token);
        const payload = JSON.parse(Buffer.from(String(socket.handshake.auth.token).split('.')[1], 'base64url').toString()) as {
            exp: number;
        };
        this.timers.set(socket.id, setTimeout(() => socket.disconnect(true), Math.max(0, payload.exp * 1000 - Date.now())));
        socket.on('disconnect', () => { clearTimeout(this.timers.get(socket.id)); this.timers.delete(socket.id); });
        socket.data.authorized = true;
    }
    catch {
        socket.emit('market.error', { code: 'UNAUTHORIZED' });
        socket.disconnect(true);
    } }
    @SubscribeMessage('quotes.subscribe')
    async subscribe(
    @ConnectedSocket()
    s: Socket,
    @MessageBody()
    ids: unknown) { return this.rooms(s, ids, true); }
    @SubscribeMessage('quotes.unsubscribe')
    async unsubscribe(
    @ConnectedSocket()
    s: Socket,
    @MessageBody()
    ids: unknown) { return this.rooms(s, ids, false); }
    private async rooms(s: Socket, ids: unknown, join: boolean) { try {
        await this.guard.authenticate(s.handshake.auth.token);
        if (!Array.isArray(ids) || ids.length > 100 || !ids.every(x => typeof x === 'string' && isUUID(x)))
            throw new Error();
        const count = await this.db.instrument.count({ where: { id: { in: ids } } });
        if (count !== new Set(ids).size)
            throw new Error();
        if (join && s.rooms.size + ids.length > 101)
            throw new Error();
        for (const id of ids)
            if (join)
                await s.join(id);
            else
                await s.leave(id);
        return { ok: true };
    }
    catch {
        s.emit('market.error', { code: 'INVALID_SUBSCRIPTION' });
        return { ok: false };
    } }
    emit(instrumentId: string, event: unknown) { this.server.to(instrumentId).emit('quotes.updated', event); }
    onModuleDestroy() { for (const timer of this.timers.values())
        clearTimeout(timer); this.timers.clear(); }
}
@Injectable()
export class Simulator implements OnModuleDestroy {
    private timer?: NodeJS.Timeout;
    private busy = false;
    private sequence = 0;
    private events = 0;
    private errors = 0;
    private offset = 0;
    readonly streamId = randomUUID();
    settings = { intervalMs: 1000, instrumentsPerTick: 10, latencyMs: 0, failQuotes: false, disconnectSockets: false };
    constructor(private db: Database, private gateway: MarketGateway) { }
    enabled() { if (!config().simulation)
        throw new ForbiddenException('Development simulation disabled'); }
    status() { return { running: !!this.timer, streamId: this.streamId, sequence: this.sequence, events: this.events, errors: this.errors, settings: this.settings }; }
    start() { this.enabled(); if (!this.timer)
        this.timer = setInterval(() => void this.tick(), this.settings.intervalMs); this.gateway.server.emit('simulator.status', this.status()); return { data: this.status() }; }
    stop() { if (this.timer)
        clearInterval(this.timer); this.timer = undefined; return { data: this.status() }; }
    update(b: SettingsDto) { this.enabled(); const running = !!this.timer; this.stop(); Object.assign(this.settings, b); if (b.disconnectSockets)
        this.gateway.server.disconnectSockets(true); if (running)
        this.start(); return { data: this.status() }; }
    async tick() { if (this.busy)
        return; this.busy = true; try {
        const instruments = await this.db.instrument.findMany({ where: { isActive: true, market: { isActive: true }, maturityDate: { gt: new Date() } }, include: { latestQuote: { include: { quote: true } } }, orderBy: { id: 'asc' }, take: this.settings.instrumentsPerTick, skip: this.offset });
        this.offset = instruments.length < this.settings.instrumentsPerTick ? 0 : this.offset + instruments.length;
        for (const i of instruments) {
            const old = i.latestQuote?.quote;
            if (!old)
                continue;
            const rate = new Decimal(old.yieldPercent ?? old.mid).plus(new Decimal(Math.floor(Math.random() * 11) - 5).div(1000)).clamp(1, 25);
            const values = quoteValues(i.instrumentType, rate, Math.max(1, Math.ceil((i.maturityDate.getTime() - Date.now()) / 86400000)));
            const quotedAt = new Date(Math.max(Date.now(), old.quotedAt.getTime() + 1));
            const change = bps(rate, old.yieldPercent ?? old.mid);
            const quote = await this.db.$transaction(async (tx) => { const quote = await tx.quote.create({ data: { instrumentId: i.id, quotedAt, ...values } }); await tx.latestQuote.upsert({ where: { instrumentId: i.id }, create: { instrumentId: i.id, quoteId: quote.id, changeBps: change.toFixed(6) }, update: { quoteId: quote.id, changeBps: change.toFixed(6) } }); return quote; });
            this.sequence++;
            this.events++;
            this.gateway.emit(i.id, { streamId: this.streamId, sequence: this.sequence, emittedAt: new Date().toISOString(), quotes: [{ ...quote, symbol: i.symbol, changeBps: change.toFixed(6) }] });
        }
    }
    catch {
        this.errors++;
    }
    finally {
        this.busy = false;
    } }
    async onModuleDestroy() { this.stop(); while (this.busy)
        await new Promise(r => setTimeout(r, 10)); }
}
@ApiTags('Simulator')
@Roles('ADMIN')
@Controller('simulator')
export class SimulatorController {
    constructor(private simulator: Simulator) { }
    @Get('status')
    status() { this.simulator.enabled(); return { data: this.simulator.status() }; }
    @Post('start')
    start() { return this.simulator.start(); }
    @Post('stop')
    stop() { this.simulator.enabled(); return this.simulator.stop(); }
    @Patch('settings')
    settings(
    @Body()
    b: SettingsDto) { return this.simulator.update(b); }
}
