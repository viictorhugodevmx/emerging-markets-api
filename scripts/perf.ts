import { performance } from 'node:perf_hooks';
import { PrismaClient } from '@prisma/client';
import { login, get } from './client';
async function main() { const db = new PrismaClient(); try {
    const token = await login();
    const instrument = (await get('/instruments', token)).data[0];
    const portfolio = (await get('/portfolios', token)).data[0];
    const paths = ['/quotes/latest', '/trades', '/trades?status=CONFIRMED', `/instruments/${instrument.id}/quotes/history`, `/portfolios/${portfolio.id}/positions`, '/dashboard/summary'];
    const samples = Number(process.env.PERF_SAMPLES ?? 30);
    if (!Number.isInteger(samples) || samples < 5 || samples > 1000)
        throw new Error('PERF_SAMPLES 5..1000');
    const counts = await db.$queryRaw `SELECT 'User' entity,count(*)::text count FROM "User" UNION ALL SELECT 'Instrument',count(*)::text FROM "Instrument" UNION ALL SELECT 'Trade',count(*)::text FROM "Trade" UNION ALL SELECT 'Quote',count(*)::text FROM "Quote" UNION ALL SELECT 'AuditLog',count(*)::text FROM "AuditLog" UNION ALL SELECT 'Portfolio',count(*)::text FROM "Portfolio" UNION ALL SELECT 'Counterparty',count(*)::text FROM "Counterparty" UNION ALL SELECT 'Market',count(*)::text FROM "Market" UNION ALL SELECT 'LatestQuote',count(*)::text FROM "LatestQuote"`;
    console.log(JSON.stringify({ profile: process.env.DATA_PROFILE ?? 'dev', counts, samples, warmup: 3, concurrency: 1 }));
    for (const path of paths) {
        for (let n = 0; n < 3; n++)
            await get(path, token);
        const times: number[] = [];
        let errors = 0;
        const errorDetails: Record<string, number> = {};
        for (let n = 0; n < samples; n++) {
            const start = performance.now();
            try {
                await get(path, token);
            }
            catch (e) {
                errors++;
                const message = e instanceof Error ? e.message : 'Unknown failure';
                errorDetails[message] = (errorDetails[message] ?? 0) + 1;
            }
            times.push(performance.now() - start);
            await new Promise(r => setTimeout(r, 750));
        }
        times.sort((a, b) => a - b);
        console.log(JSON.stringify({ path, samples, medianMs: times[Math.floor(samples / 2)], p95Ms: times[Math.ceil(samples * .95) - 1], errors, errorDetails }));
    }
    console.log(JSON.stringify({ scriptMemory: process.memoryUsage(), note: 'Client process only; obtain container stats separately' }));
    console.log(await db.$queryRaw `EXPLAIN (ANALYZE, BUFFERS) SELECT * FROM "Quote" WHERE "instrumentId"=${String(instrument.id)}::uuid ORDER BY "quotedAt" DESC LIMIT 25`);
}
finally {
    await db.$disconnect();
} }
void main().catch(e => { console.error(e.message); process.exitCode = 1; });
