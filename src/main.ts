import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { FastifyAdapter, NestFastifyApplication } from '@nestjs/platform-fastify';
import { ValidationPipe } from '@nestjs/common';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import cookie from '@fastify/cookie';
import rateLimit from '@fastify/rate-limit';
import { documentResponses } from './common/openapi';
import { AppModule } from './app.module';
import { config } from './config';
import { Errors } from './common/http';
import { Simulator } from './modules/simulator/simulator';
export async function createApp() {
    const c = config();
    const app = await NestFactory.create<NestFastifyApplication>(AppModule, new FastifyAdapter({ bodyLimit: 32768, logger: false }), { logger: c.logLevels });
    await app.register(cookie);
    await app.register(rateLimit, { global: true, max: 120, timeWindow: 60000, allowList: (r) => r.url.startsWith('/api/v1/health'), keyGenerator: r => r.ip });
    const fastify = app.getHttpAdapter().getInstance();
    const attempts = new Map<string, {
        count: number;
        until: number;
    }>();
    fastify.addHook('onRequest', async (req, reply) => {
        if (req.url.startsWith('/api/v1/auth/login')) {
            const now = Date.now();
            let entry = attempts.get(req.ip);
            if (!entry || entry.until < now) {
                entry = { count: 0, until: now + 60000 };
                attempts.set(req.ip, entry);
            }
            if (++entry.count > 10)
                return reply.status(429).send({ error: { code: 'RATE_LIMIT', message: 'Too many login attempts', details: [], requestId: req.id } });
            if (attempts.size > 10000)
                for (const [k, v] of attempts)
                    if (v.until < now)
                        attempts.delete(k);
        }
        if (req.url.startsWith('/api/v1/quotes/') || /^\/api\/v1\/instruments\/[^/]+\/quotes\//.test(req.url)) {
            const s = app.get(Simulator);
            if (c.simulation) {
                if (s.settings.latencyMs)
                    await new Promise(r => setTimeout(r, s.settings.latencyMs));
                if (s.settings.failQuotes)
                    return reply.status(503).send({ error: { code: 'SIMULATED_FAILURE', message: 'Synthetic quote interruption', details: [], requestId: req.id } });
            }
        }
    });
    app.setGlobalPrefix('api/v1');
    app.useGlobalPipes(new ValidationPipe({ transform: true, whitelist: true, forbidNonWhitelisted: true }));
    app.useGlobalFilters(new Errors());
    app.enableCors({ origin: c.origins, credentials: true });
    app.enableShutdownHooks();
    if (['development', 'test'].includes(c.environment)) {
        const document = SwaggerModule.createDocument(app, new DocumentBuilder().setTitle('Emerging Markets Trading Lab — synthetic data').setVersion('1.0').addBearerAuth().build());
        SwaggerModule.setup('docs', app, documentResponses(document));
    }
    return app;
}
if (require.main === module)
    void createApp().then(app => app.listen(config().port, '0.0.0.0')).catch(() => { console.error('Startup failed; verify configuration and database availability'); process.exitCode = 1; });
