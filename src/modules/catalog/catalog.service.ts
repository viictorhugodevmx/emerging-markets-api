import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { Database } from '../../database/database.service';
import { Actor, ownership } from '../../common/http';
import { QueryDto, UserPatchDto } from '../../common/dto';
export type Resource = 'markets' | 'instruments' | 'counterparties' | 'portfolios' | 'trades' | 'audit' | 'users' | 'latest' | 'history';
export const safeUser = { id: true, email: true, firstName: true, lastName: true, role: true, isActive: true, createdAt: true, updatedAt: true };
@Injectable()
export class CatalogService {
    constructor(private db: Database) { }
    async list(resource: Resource, q: QueryDto, actor: Actor, instrumentId?: string) {
        const filters:Record<Resource,string[]>={markets:['countryCode','currencyCode','isActive','search'],instruments:['marketId','instrumentType','currencyCode','isActive','isTradable','maturityFrom','maturityTo','search'],counterparties:['countryCode','counterpartyType','riskCategory','isActive','search'],portfolios:['portfolioId','search'],trades:['portfolioId','instrumentId','counterpartyId','marketId','instrumentType','currencyCode','side','status','dateFrom','dateTo','search'],audit:['actorId','action','entityType','dateFrom','dateTo'],users:[],latest:['marketId','instrumentType','instrumentId','search'],history:['from','to']};
        const allowedFilters=new Set(['page','pageSize','sortBy','sortOrder',...filters[resource]]);
        for(const [key,value]of Object.entries(q))if(value!==undefined&&!allowedFilters.has(key))throw new BadRequestException(`Unsupported filter: ${key}`);
        if (resource === 'trades' && q.status && !['PENDING', 'CONFIRMED', 'CANCELLED'].includes(q.status))
            throw new BadRequestException('Invalid trade status');
        for (const [from, to] of [[q.from, q.to], [q.dateFrom, q.dateTo], [q.maturityFrom, q.maturityTo]])
            if (from && to && new Date(from) > new Date(to))
                throw new BadRequestException('Reversed date range');
        if (q.pageSize > (resource === 'history' ? 500 : 100))
            throw new BadRequestException('Page size exceeds maximum');
        const where: Record<string, unknown> = {};
        const text = q.search ? { contains: q.search, mode: 'insensitive' } : undefined;
        const direct: Partial<Record<Resource, string[]>> = { markets: ['countryCode', 'currencyCode', 'isActive'], instruments: ['marketId', 'instrumentType', 'currencyCode', 'isActive', 'isTradable'], counterparties: ['countryCode', 'counterpartyType', 'riskCategory', 'isActive'], trades: ['portfolioId', 'instrumentId', 'counterpartyId', 'currencyCode', 'side', 'status'], audit: ['actorId', 'action', 'entityType'] };
        for (const k of direct[resource] ?? []) {
            const v = q[k as keyof QueryDto];
            if (v !== undefined)
                where[k] = k.startsWith('is') ? v === 'true' : v;
        }
        if (resource === 'instruments') {
            if (text)
                where.OR = [{ symbol: text }, { name: text }];
            if (q.maturityFrom || q.maturityTo)
                where.maturityDate = { gte: q.maturityFrom ? new Date(q.maturityFrom) : undefined, lte: q.maturityTo ? new Date(q.maturityTo) : undefined };
        }
        if (resource === 'markets' && text)
            where.OR = [{ countryName: text }, { marketName: text }];
        if (resource === 'counterparties' && text)
            where.OR = [{ code: text }, { name: text }];
        if (resource === 'portfolios') {
            if (actor.role === 'TRADER')
                where.ownerId = actor.id;
            if (q.portfolioId)
                where.id = q.portfolioId;
            if (text)
                where.OR = [{ code: text }, { name: text }];
        }
        if (resource === 'trades') {
            if (actor.role === 'TRADER')
                where.portfolio = { ownerId: actor.id };
            if (text)
                where.tradeReference = text;
            if (q.marketId || q.instrumentType)
                where.instrument = { marketId: q.marketId, instrumentType: q.instrumentType };
        }
        if (resource === 'trades' || resource === 'audit') {
            if (q.dateFrom || q.dateTo)
                where[resource === 'trades' ? 'tradeDate' : 'createdAt'] = { gte: q.dateFrom ? new Date(q.dateFrom) : undefined, lte: q.dateTo ? new Date(q.dateTo) : undefined };
        }
        if (resource === 'history') {
            where.instrumentId = instrumentId;
            where.quotedAt = { gte: q.from ? new Date(q.from) : undefined, lte: q.to ? new Date(q.to) : undefined };
        }
        if (resource === 'latest') {
            if (instrumentId || q.instrumentId)
                where.instrumentId = instrumentId ?? q.instrumentId;
            where.instrument = { marketId: q.marketId, instrumentType: q.instrumentType, ...text ? { OR: [{ symbol: text }, { name: text }] } : {} };
        }
        const allowed = resource === 'history' ? ['quotedAt'] : resource === 'trades' ? ['tradeDate', 'notional', 'createdAt'] : resource === 'latest' ? ['createdAt'] : ['createdAt', 'id', ...resource === 'instruments' ? ['symbol', 'maturityDate'] : []];
        const sort = q.sortBy ?? allowed[0];
        if (!allowed.includes(sort))
            throw new BadRequestException('Unsupported sort field');
        const args = { where, skip: (q.page - 1) * q.pageSize, take: q.pageSize, orderBy: [{ [sort]: q.sortOrder }, { id: 'asc' as const }] };
        // Each branch keeps Prisma's domain types at the persistence boundary.
        let data: unknown[], total: number;
        switch (resource) {
            case 'markets':
                [data, total] = await this.db.$transaction([this.db.market.findMany(args), this.db.market.count({ where })]);
                break;
            case 'instruments':
                [data, total] = await this.db.$transaction([this.db.instrument.findMany(args), this.db.instrument.count({ where })]);
                break;
            case 'counterparties':
                [data, total] = await this.db.$transaction([this.db.counterparty.findMany(args), this.db.counterparty.count({ where })]);
                break;
            case 'portfolios':
                [data, total] = await this.db.$transaction([this.db.portfolio.findMany(args), this.db.portfolio.count({ where })]);
                break;
            case 'trades':
                [data, total] = await this.db.$transaction([this.db.trade.findMany(args), this.db.trade.count({ where })]);
                break;
            case 'audit':
                [data, total] = await this.db.$transaction([this.db.auditLog.findMany(args), this.db.auditLog.count({ where })]);
                break;
            case 'users':
                [data, total] = await this.db.$transaction([this.db.user.findMany({ ...args, select: safeUser }), this.db.user.count({ where })]);
                break;
            case 'history':
                [data, total] = await this.db.$transaction([this.db.quote.findMany(args), this.db.quote.count({ where })]);
                break;
            case 'latest': {
                const [rows, count] = await this.db.$transaction([this.db.latestQuote.findMany({ ...args, include: { quote: true, instrument: { select: { id: true, symbol: true, name: true, instrumentType: true, currencyCode: true } } } }), this.db.latestQuote.count({ where })]);
                data = rows.map(r => ({ ...r.quote, changeBps: r.changeBps, instrument: r.instrument }));
                total = count;
                break;
            }
        }
        return { data, meta: { page: q.page, pageSize: q.pageSize, total, totalPages: Math.ceil(total / q.pageSize) } };
    }
    async detail(resource: Exclude<Resource, 'latest' | 'history'>, id: string, actor: Actor) {
        let row;
        switch (resource) {
            case 'users':
                row = await this.db.user.findUnique({ where: { id }, select: safeUser });
                break;
            case 'markets':
                row = await this.db.market.findUnique({ where: { id } });
                break;
            case 'instruments':
                row = await this.db.instrument.findUnique({ where: { id } });
                break;
            case 'counterparties':
                row = await this.db.counterparty.findUnique({ where: { id } });
                break;
            case 'audit':
                row = await this.db.auditLog.findUnique({ where: { id } });
                break;
            case 'portfolios':
                row = await this.db.portfolio.findUnique({ where: { id } });
                if (row)
                    ownership(actor, row.ownerId);
                break;
            case 'trades':
                row = await this.db.trade.findUnique({ where: { id }, include: { portfolio: { select: { ownerId: true } } } });
                if (row)
                    ownership(actor, row.portfolio.ownerId);
                break;
        }
        if (!row)
            throw new NotFoundException();
        return { data: row };
    }
    async patchUser(id: string, b: UserPatchDto, actor: Actor, correlationId: string) { return this.db.$transaction(async (tx) => { const user = await tx.user.update({ where: { id }, data: b, select: safeUser }); await tx.refreshSession.updateMany({ where: { userId: id, revokedAt: null }, data: { revokedAt: new Date() } }); await tx.auditLog.create({ data: { actorId: actor.id, action: 'USER_UPDATED', entityType: 'User', entityId: id, metadata: b as Prisma.InputJsonObject, correlationId } }); return { data: user }; }); }
}
