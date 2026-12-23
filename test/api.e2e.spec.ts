import 'dotenv/config';
import supertest from 'supertest';
import { io, Socket } from 'socket.io-client';
import { spawn, ChildProcess } from 'node:child_process';
import { PrismaClient } from '@prisma/client';
import { TradeDto } from '../src/common/dto';
let child: ChildProcess, db: PrismaClient;
const serverUrl = 'http://127.0.0.1:3199';
const url = new URL(process.env.DATABASE_URL ?? 'postgresql://invalid/invalid');
beforeAll(async () => { if (process.env.NODE_ENV !== 'test' || url.pathname !== '/em_lab_test')
    throw new Error('Tests require NODE_ENV=test and database em_lab_test; development targets forbidden'); db = new PrismaClient(); child = spawn(process.execPath, ['dist/src/main.js'], { env: { ...process.env, PORT: '3199' }, stdio: 'inherit' }); let ready = false; for (let n = 0; n < 100; n++) {
    try {
        const r = await fetch(serverUrl + '/api/v1/health/ready');
        if (r.ok) {
            ready = true;
            break;
        }
    }
    catch { /* Wait for startup. */ }
    await new Promise(r => setTimeout(r, 100));
} if (!ready)
    throw new Error('Test API failed to start'); });
afterAll(async () => { if (child) {
    await new Promise<void>(resolve => { child.once('exit', () => resolve()); child.kill('SIGTERM'); });
} if (db)
    await db.$disconnect(); });
test('persistent authentication, permissions, trading, analytics and socket workflow', async () => {
    const api = supertest(serverUrl);
    const base = '/api/v1';
    await api.get(base + '/health').expect(200);
    await api.get(base + '/health/ready').expect(200);
    await api.get(base + '/trades').expect(401);
    await api.post(base + '/auth/login').send({ email: 'trader@em-lab.example', password: 'invalid' }).expect(401);
    const login = async (role: string) => { const r = await api.post(base + '/auth/login').send({ email: role + '@em-lab.example', password: process.env.DEMO_PASSWORD }).expect(201); expect(r.body.data.user.passwordHash).toBeUndefined(); return r; };
    const admin = await login('admin'), trader = await login('trader'), analyst = await login('analyst');
    const token = trader.body.data.accessToken as string;
    const auth = { Authorization: 'Bearer ' + token };
    const adminAuth = { Authorization: 'Bearer ' + admin.body.data.accessToken };
    const analystAuth = { Authorization: 'Bearer ' + analyst.body.data.accessToken };
    const cookie = (trader.headers['set-cookie'] as unknown as string[])[0].split(';')[0];
    const refresh = await api.post(base + '/auth/refresh').set('Cookie', cookie).expect(201);
    await api.post(base + '/auth/refresh').set('Cookie', cookie).expect(401);
    const next = (refresh.headers['set-cookie'] as unknown as string[])[0].split(';')[0];
    await api.post(base + '/auth/logout').set('Cookie', next).expect(201);
    await api.post(base + '/auth/refresh').set('Cookie', next).expect(401);
    await api.post(base + '/auth/refresh').set('Origin', 'https://untrusted.example').set('Cookie', cookie).expect(403);
    await api.get(base + '/users').set(auth).expect(403);
    await api.get(base + '/audit').set(analystAuth).expect(403);
    await api.get(base + '/users').set(adminAuth).expect(200);
    const portfolios = await api.get(base + '/portfolios').set(auth).expect(200);
    const portfolio = portfolios.body.data[0];
    expect(portfolio.ownerId).toBe(trader.body.data.user.id);
    const foreign = await db.portfolio.findFirstOrThrow({ where: { ownerId: { not: portfolio.ownerId } } });
    await api.get(base + '/portfolios/' + foreign.id).set(auth).expect(403);
    await api.get(base + '/markets').set(auth).expect(200);
    await api.get(base + '/instruments?pageSize=101').set(auth).expect(400);
    await api.get(base + '/trades?sortBy=bad').set(auth).expect(400);
    await api.get(base + '/trades?status=INVALID').set(auth).expect(400);
    const instruments = await api.get(base + '/instruments?instrumentType=CETES&isActive=true').set(auth).expect(200);
    const instrument = instruments.body.data[0];
    const party = await db.counterparty.findFirstOrThrow();
    const payload: TradeDto = { portfolioId: portfolio.id, instrumentId: instrument.id, counterpartyId: party.id, side: 'BUY', notional: '1000000.00', clientRequestId: 'e2e-' + Date.now() };
    await api.post(base + '/trades').set(analystAuth).send(payload).expect(403);
    await api.post(base + '/trades').set(auth).send({ ...payload, notional: '-1' }).expect(400);
    await api.post(base + '/trades').set(auth).send({ ...payload, portfolioId: foreign.id }).expect(403);
    const option = await db.instrument.findFirstOrThrow({ where: { instrumentType: 'RATE_OPTION' } });
    await api.post(base + '/trades').set(auth).send({ ...payload, instrumentId: option.id }).expect(400);
    const created = await api.post(base + '/trades').set(auth).send(payload).expect(201);
    const trade = created.body.data;
    const repeated = await api.post(base + '/trades').set(auth).send({ ...payload, notional: '1000000' }).expect(201);
    expect(repeated.body.data.id).toBe(trade.id);
    await api.post(base + '/trades').set(auth).send({ ...payload, notional: '2000000' }).expect(409);
    const quote = await db.quote.findUniqueOrThrow({ where: { id: trade.executedQuoteId } });
    expect(quote.ask.equals(trade.executionPrice)).toBe(true);
    const confirmed = await Promise.all([api.post(base + `/trades/${trade.id}/confirm`).set(auth), api.post(base + `/trades/${trade.id}/confirm`).set(auth)]);
    expect(confirmed.map(x => x.status).sort()).toEqual([201, 409]);
    await api.post(base + `/trades/${trade.id}/cancel`).set(auth).expect(409);
    const cancel = await api.post(base + '/trades').set(auth).send({ ...payload, clientRequestId: payload.clientRequestId + '-cancel' }).expect(201);
    await api.post(base + `/trades/${cancel.body.data.id}/cancel`).set(auth).expect(201);
    await api.post(base + `/trades/${cancel.body.data.id}/confirm`).set(auth).expect(409);
    for (const [instrumentType, side] of [['CETES','SELL'],['GOVERNMENT_BOND','BUY'],['INTEREST_RATE_SWAP','PAY_FIXED'],['INTEREST_RATE_SWAP','RECEIVE_FIXED']] as const) {
        const supported=await db.instrument.findFirstOrThrow({where:{instrumentType,isActive:true,isTradable:true,maturityDate:{gt:new Date()}}});
        const executed=await api.post(base+'/trades').set(auth).send({...payload,instrumentId:supported.id,side,clientRequestId:payload.clientRequestId+'-'+instrumentType+'-'+side}).expect(201);
        expect(executed.body.data.executionPrice===null).toBe(instrumentType==='INTEREST_RATE_SWAP');
        await api.post(base+'/trades/'+executed.body.data.id+'/confirm').set(auth).expect(201);
    }
    const positions = await api.get(base + '/positions?portfolioId=' + portfolio.id).set(auth).expect(200);
    expect(positions.body.data.length).toBeGreaterThan(0);
    expect(typeof positions.body.data[0].totalNotional).toBe('string');
    const actual = await api.get(base + `/positions?portfolioId=${portfolio.id}&instrumentId=${instrument.id}&side=BUY`).set(auth).expect(200);
    const sum = await db.trade.aggregate({ where: { portfolioId: portfolio.id, instrumentId: instrument.id, side: 'BUY', status: 'CONFIRMED' }, _sum: { notional: true } });
    expect(sum._sum.notional!.equals(actual.body.data[0].totalNotional)).toBe(true);
    await expect(db.quote.update({ where: { id: quote.id }, data: { mid: '1' } })).rejects.toThrow();
    const rows = await db.$queryRaw<{
        n: bigint;
    }[]> `SELECT count(*) n FROM "Trade" WHERE notional<=0`;
    expect(Number(rows[0].n)).toBe(0);
    const audits = await db.auditLog.count({ where: { entityId: trade.id, action: 'TRADE_CONFIRMED' } });
    expect(audits).toBe(1);
    const risk = await api.get(base + '/risk/summary?portfolioId=' + portfolio.id).set(auth).expect(200);
    const gross = await db.trade.aggregate({ where: { portfolioId: portfolio.id, status: 'CONFIRMED' }, _sum: { notional: true } });
    expect(gross._sum.notional!.equals(risk.body.data.byCurrency[0].grossNotional)).toBe(true);
    const dashboard = await api.get(base + '/dashboard/summary?portfolioId=' + portfolio.id).set(auth).expect(200);
    expect(gross._sum.notional!.equals(dashboard.body.data.totalNotionalByCurrency[0]._sum.notional)).toBe(true);
    await api.get(base + '/quotes/latest').set(auth).expect(200);
    await api.get(base + `/instruments/${instrument.id}/quotes/history?pageSize=500`).set(auth).expect(200);
    await api.post(base + '/simulator/start').set(auth).expect(403);
    await api.patch(base + '/simulator/settings').set(adminAuth).send({ intervalMs: 1 }).expect(400);
    let socket: Socket | undefined;
    try {
        socket = io(serverUrl + '/market', { auth: { token }, transports: ['websocket'], forceNew: true, reconnection: false });
        const client = socket;
        await new Promise<void>((resolve, reject) => { client.on('connect', () => resolve()); client.on('connect_error', reject); setTimeout(() => reject(new Error('Socket connection timeout')), 5000).unref(); });
        await new Promise<void>(resolve => client.emit('quotes.subscribe', [instrument.id], (ack: {
            ok: boolean;
        }) => { expect(ack.ok).toBe(true); resolve(); }));
        const event = new Promise<{
            quotes: {
                instrumentId: string;
            }[];
        }>((resolve, reject) => { client.once('quotes.updated', resolve); setTimeout(() => reject(new Error('Quote timeout')), 8000).unref(); });
        await api.patch(base + '/simulator/settings').set(adminAuth).send({ intervalMs: 250, instrumentsPerTick: 100 }).expect(200);
        await api.post(base + '/simulator/start').set(adminAuth).expect(201);
        expect((await event).quotes[0].instrumentId).toBe(instrument.id);
        await api.post(base + '/simulator/stop').set(adminAuth).expect(201);
    }
    finally {
        socket?.disconnect();
        await api.post(base + '/simulator/stop').set(adminAuth);
    }
    await api.patch(base + '/simulator/settings').set(adminAuth).send({ failQuotes: true }).expect(200);
    await api.get(base + '/quotes/latest').set(auth).expect(503);
    await api.get(base + '/health').expect(200);
    await api.patch(base + '/simulator/settings').set(adminAuth).send({ failQuotes: false }).expect(200);
    const inconsistent = await db.$queryRaw<{
        n: bigint;
    }[]> `SELECT count(*) n FROM "LatestQuote" l JOIN "Quote" q ON q.id=l."quoteId" WHERE EXISTS(SELECT 1 FROM "Quote" h WHERE h."instrumentId"=l."instrumentId" AND h."quotedAt">q."quotedAt")`;
    expect(Number(inconsistent[0].n)).toBe(0);
});
