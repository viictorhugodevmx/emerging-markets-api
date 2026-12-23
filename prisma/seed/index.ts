import 'dotenv/config';
import { PrismaClient, Prisma, InstrumentType, Side, TradeStatus } from '@prisma/client';
import { createHash } from 'node:crypto';
import { hashPassword } from '../../src/common/security';
import { quoteValues } from '../../src/common/finance';
export const profiles = { dev: [10, 20, 100, 25, 1000, 10000, 5000], realistic: [100, 100, 1000, 250, 100000, 1000000, 250000], stress: [500, 500, 5000, 1000, 1000000, 10000000, 2500000] } as const;
const args = Object.fromEntries(process.argv.slice(2).map(x => x.replace(/^--/, '').split('=')));
async function main() {
    if (!['development', 'test'].includes(process.env.NODE_ENV ?? 'development'))
        throw new Error('Seed restricted to development/test');
    const profile = args.profile ?? 'dev';
    if (!(profile in profiles))
        throw new Error('Unknown profile');
    if (profile !== 'dev' && args['authorize-large'] !== 'true')
        throw new Error('Large profile requires owner authorization and --authorize-large=true');
    const counts = profiles[profile as keyof typeof profiles];
    const [users, parties, instruments, portfolios, trades, quotes, audits] = counts;
    const asOf = new Date(args['as-of'] ?? '2026-12-21T00:00:00Z');
    if (!Number.isFinite(asOf.getTime()))
        throw new Error('Invalid reference date');
    const seed = Number(args.seed ?? 42);
    if (!Number.isSafeInteger(seed))
        throw new Error('Invalid seed');
    const batch = Number(args.batch ?? 500);
    if (!Number.isInteger(batch) || batch < 1 || batch > 5000)
        throw new Error('Batch must be 1..5000');
    let state = seed >>> 0;
    const random = () => { state = (Math.imul(state, 1664525) + 1013904223) >>> 0; return state / 4294967296; };
    const id = (entity: string, n: number) => { const h = createHash('sha256').update(`${seed}:${entity}:${n}`).digest('hex'); return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-8${h.slice(17, 20)}-${h.slice(20, 32)}`; };
    const date = (days: number) => new Date(asOf.getTime() + days * 86400000);
    const db = new PrismaClient();
    try {
        await db.$connect();
        await db.$executeRaw `SELECT pg_advisory_lock(720261221)`;
        const existing = await db.user.count() + await db.market.count();
        if (existing)
            throw new Error('Database populated: seed refuses to overwrite. Use a new isolated database; no reset provided.');
        const password = process.env.DEMO_PASSWORD;
        if (!password || password.length < 12)
            throw new Error('DEMO_PASSWORD must contain at least 12 characters');
        const passwordHash = await hashPassword(password);
        async function batches<T>(name: string, count: number, make: (n: number) => T, insert: (data: T[]) => Promise<unknown>) { for (let start = 0; start < count; start += batch) {
            await insert(Array.from({ length: Math.min(batch, count - start) }, (_, j) => make(start + j)));
        } console.log(`${name}: ${count}`); }
        await db.market.createMany({ data: [['MX', 'Mexico', 'MXN', 'America/Mexico_City'], ['BR', 'Brazil', 'BRL', 'America/Sao_Paulo'], ['CO', 'Colombia', 'COP', 'America/Bogota'], ['CL', 'Chile', 'CLP', 'America/Santiago']].map((m, n) => ({ id: id('market', n), countryCode: m[0], countryName: m[1], currencyCode: m[2], timezone: m[3], marketName: `Synthetic ${m[1]} Rates`, referenceRateName: n === 0 ? 'MXN overnight funding TIIE' : 'Synthetic reference', isActive: n === 0, createdAt: asOf, updatedAt: asOf })) });
        await batches<Prisma.UserCreateManyInput>('users', users, n => ({ id: id('user', n), email: n < 3 ? ['admin', 'trader', 'analyst'][n] + '@em-lab.example' : `user${n}@em-lab.example`, passwordHash, firstName: 'Synthetic', lastName: `User ${n}`, role: n === 0 ? 'ADMIN' : n === 2 ? 'ANALYST' : 'TRADER', createdAt: date(-730), updatedAt: asOf }), data => db.user.createMany({ data }));
        await batches<Prisma.CounterpartyCreateManyInput>('counterparties', parties, n => ({ id: id('party', n), code: `SYN-${n}`, name: `Fictional Counterparty ${n}`, countryCode: 'MX', counterpartyType: ['BANK', 'ASSET_MANAGER', 'CORPORATE', 'BROKER', 'GOVERNMENT_ENTITY'][n % 5] as 'BANK', riskCategory: ['LOW', 'MEDIUM', 'HIGH'][n % 3], createdAt: date(-730), updatedAt: asOf }), data => db.counterparty.createMany({ data }));
        const types = Object.values(InstrumentType);
        const maturity = (n: number) => date(n % 20 === 19 ? -1 : 365 * (1 + n % 10));
        await batches<Prisma.InstrumentCreateManyInput>('instruments', instruments, n => ({ id: id('instrument', n), marketId: id('market', 0), symbol: `MXN-${types[n % 6]}-${n}`, name: `Synthetic ${types[n % 6]} ${n}`, instrumentType: types[n % 6], currencyCode: 'MXN', referenceRateName: 'MXN overnight funding TIIE', issueDate: date(-730), maturityDate: maturity(n), fixedCouponRate: n % 6 === 1 ? '7.250000' : null, tenor: `${1 + n % 10}Y`, isTradable: n % 6 < 3, isActive: n % 20 !== 19, metadata: n % 6 === 5 ? { strikeRate: '7.25', expirationDate: maturity(n).toISOString(), optionType: 'CALL' } : n % 6 === 1 ? { couponFrequency: 'SEMIANNUAL' } : {}, createdAt: date(-730), updatedAt: asOf }), data => db.instrument.createMany({ data }));
        await batches<Prisma.PortfolioCreateManyInput>('portfolios', portfolios, n => ({ id: id('portfolio', n), ownerId: id('user', n % users === 0 || n % users === 2 ? 1 : n % users), code: `SIM-P-${n}`, name: `Synthetic Rates Portfolio ${n}`, baseCurrency: 'MXN', createdAt: date(-60), updatedAt: asOf }), data => db.portfolio.createMany({ data }));
        const rounds = quotes / instruments;
        let rates = Array.from({ length: instruments }, () => new Prisma.Decimal('7.25'));
        const snapshot = new Map<number, {
            id: string;
            bid: string;
            ask: string;
            date: Date;
        }>();
        for (let r = 0; r < rounds; r++) {
            const data: Prisma.QuoteCreateManyInput[] = [];
            for (let n = 0; n < instruments; n++) {
                rates[n] = rates[n].plus(new Prisma.Decimal(Math.floor(random() * 11) - 5).div(1000)).clamp(5, 12);
                const timestamp = new Date(Math.min(asOf.getTime(), maturity(n).getTime() - 3600000) - (rounds - 1 - r) * 3600000);
                const v = quoteValues(types[n % 6], rates[n].toString(), Math.max(1, Math.ceil((maturity(n).getTime() - timestamp.getTime()) / 86400000)));
                const q = { id: id('quote', r * instruments + n), instrumentId: id('instrument', n), quotedAt: timestamp, ...v, createdAt: timestamp };
                data.push(q);
                if (r === rounds - 2)
                    snapshot.set(n, { id: q.id, bid: v.bid, ask: v.ask, date: timestamp });
            }
            for (let start = 0; start < data.length; start += batch)
                await db.quote.createMany({ data: data.slice(start, start + batch) });
            if (r === rounds - 1)
                await batches<Prisma.LatestQuoteCreateManyInput>('latest quotes', instruments, n => ({ id: id('latest', n), instrumentId: id('instrument', n), quoteId: id('quote', r * instruments + n), changeBps: '0', createdAt: asOf, updatedAt: asOf }), data => db.latestQuote.createMany({ data }));
        }
        console.log(`quotes: ${quotes}`);
        rates = [];
        await batches<Prisma.TradeCreateManyInput>('trades', trades, n => { let i = (Math.floor(n / 3) * 6 + n % 3) % instruments; if (i % 6 > 2)
            i = 0; if (i % 20 === 19)
            i = 0; const p = n % portfolios; const owner = p % users === 0 || p % users === 2 ? 1 : p % users; const side = (i % 6 === 2 ? (n % 2 ? 'PAY_FIXED' : 'RECEIVE_FIXED') : (n % 2 ? 'BUY' : 'SELL')) as Side; const quote = snapshot.get(i)!; const status = ['CONFIRMED', 'PENDING', 'CANCELLED'][Math.floor(n / 3) % 3] as TradeStatus; return { id: id('trade', n), tradeReference: `SIM-${seed}-${n}`, portfolioId: id('portfolio', p), instrumentId: id('instrument', i), counterpartyId: id('party', n % parties), createdById: id('user', owner), clientRequestId: `seed-${n}`, side, status, currencyCode: 'MXN', notional: String((1 + n % 100) * 100000), executionPrice: i % 6 === 2 ? null : ['BUY'].includes(side) ? quote.ask : quote.bid, executionRate: i % 6 === 2 ? (side === 'PAY_FIXED' ? quote.ask : quote.bid) : null, executedQuoteId: quote.id, tradeDate: quote.date, settlementDate: quote.date, confirmedAt: status === 'CONFIRMED' ? quote.date : null, cancelledAt: status === 'CANCELLED' ? quote.date : null, createdAt: quote.date, updatedAt: quote.date }; }, data => db.trade.createMany({ data }));
        await batches<Prisma.AuditLogCreateManyInput>('audit logs', audits, n => ({ id: id('audit', n), actorId: id('user', 1), action: n < trades ? 'TRADE_SEEDED' : 'SYNTHETIC_SEED_EVENT', entityType: n < trades ? 'Trade' : 'Seed', entityId: n < trades ? id('trade', n) : `seed-${n}`, metadata: { synthetic: true }, correlationId: id('correlation', n), createdAt: asOf }), data => db.auditLog.createMany({ data }));
        console.log(JSON.stringify({ profile, seed, asOf: asOf.toISOString(), counts }));
    }
    finally {
        await db.$executeRaw `SELECT pg_advisory_unlock(720261221)`;
        await db.$disconnect();
    }
}
if (require.main === module)
    void main().catch(e => { console.error(e instanceof Error ? e.message : 'Seed failed'); process.exitCode = 1; });
