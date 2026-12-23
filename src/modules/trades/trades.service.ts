import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma, Trade } from '@prisma/client';
import { randomUUID } from 'node:crypto';
import { Database } from '../../database/database.service';
import { Actor, ownership } from '../../common/http';
import { TradeDto } from '../../common/dto';
export function equivalent(t: Trade, b: TradeDto) { return t.portfolioId === b.portfolioId && t.instrumentId === b.instrumentId && t.counterpartyId === b.counterpartyId && t.side === b.side && t.notional.equals(b.notional); }
export function validSide(type: string, side: string) { return type === 'INTEREST_RATE_SWAP' ? ['PAY_FIXED', 'RECEIVE_FIXED'].includes(side) : ['CETES', 'GOVERNMENT_BOND'].includes(type) && ['BUY', 'SELL'].includes(side); }
export function assertPending(status: string) { if (status !== 'PENDING')
    throw new ConflictException('Trade is terminal'); }
@Injectable()
export class TradesService {
    constructor(private db: Database) { }
    async create(actor: Actor, b: TradeDto, correlationId: string) {
        const key = { createdById_clientRequestId: { createdById: actor.id, clientRequestId: b.clientRequestId } };
        const existing = await this.db.trade.findUnique({ where: key });
        if (existing) {
            if (!equivalent(existing, b))
                throw new ConflictException('Idempotency payload differs');
            return existing;
        }
        try {
            return await this.db.$transaction(async (tx) => {
                const [p, i, c] = await Promise.all([tx.portfolio.findUnique({ where: { id: b.portfolioId } }), tx.instrument.findUnique({ where: { id: b.instrumentId }, include: { market: true, latestQuote: { include: { quote: true } } } }), tx.counterparty.findUnique({ where: { id: b.counterpartyId } })]);
                if (!p || !i || !c)
                    throw new NotFoundException();
                ownership(actor, p.ownerId);
                if (!p.isActive || !c.isActive || !i.isActive || !i.market.isActive || !i.isTradable || i.maturityDate <= new Date() || !validSide(i.instrumentType, b.side) || p.baseCurrency !== i.currencyCode)
                    throw new BadRequestException('Invalid simulated trade');
                const quote = i.latestQuote?.quote;
                if (!quote)
                    throw new ConflictException('Synthetic quote unavailable');
                const swap = i.instrumentType === 'INTEREST_RATE_SWAP';
                const execution = ['BUY', 'PAY_FIXED'].includes(b.side) ? quote.ask : quote.bid;
                const now = new Date();
                const trade = await tx.trade.create({ data: { ...b, createdById: actor.id, currencyCode: i.currencyCode, tradeReference: `SIM-${randomUUID()}`, executedQuoteId: quote.id, executionPrice: swap ? null : execution, executionRate: swap ? execution : null, tradeDate: now, settlementDate: now } });
                await tx.auditLog.create({ data: { actorId: actor.id, action: 'TRADE_CREATED', entityType: 'Trade', entityId: trade.id, correlationId } });
                return trade;
            });
        }
        catch (e) {
            if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') {
                const t = await this.db.trade.findUniqueOrThrow({ where: key });
                if (equivalent(t, b))
                    return t;
                throw new ConflictException('Idempotency payload differs');
            }
            throw e;
        }
    }
    async transition(actor: Actor, id: string, status: 'CONFIRMED' | 'CANCELLED', correlationId: string) {
        return this.db.$transaction(async (tx) => {
            const t = await tx.trade.findUnique({ where: { id }, include: { portfolio: true, instrument: true } });
            if (!t)
                throw new NotFoundException();
            ownership(actor, t.portfolio.ownerId);
            assertPending(t.status);
            if (status === 'CONFIRMED' && t.instrument.maturityDate <= new Date())
                throw new BadRequestException('Instrument matured');
            const result = await tx.trade.updateMany({ where: { id, status: 'PENDING' }, data: { status, ...status === 'CONFIRMED' ? { confirmedAt: new Date() } : { cancelledAt: new Date() } } });
            if (result.count !== 1)
                throw new ConflictException('Trade is terminal');
            await tx.auditLog.create({ data: { actorId: actor.id, action: `TRADE_${status}`, entityType: 'Trade', entityId: id, correlationId } });
            return tx.trade.findUniqueOrThrow({ where: { id } });
        });
    }
}
