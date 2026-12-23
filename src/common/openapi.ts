import { Prisma } from '@prisma/client';
import { OpenAPIObject } from '@nestjs/swagger';
import { SchemaObject } from '@nestjs/swagger/dist/interfaces/open-api-spec.interface';
export function documentResponses(document: OpenAPIObject) {
    const schemas = document.components!.schemas!;
    for (const model of Prisma.dmmf.datamodel.models) {
        const properties: Record<string, SchemaObject> = {};
        for (const f of model.fields) {
            if (f.kind === 'object' || f.name === 'passwordHash' || f.name === 'tokenDigest')
                continue;
            properties[f.name] = f.kind === 'enum' ? { type: 'string', enum: Prisma.dmmf.datamodel.enums.find(e => e.name === f.type)?.values.map(v => v.name) } : f.type === 'Decimal' ? { type: 'string', example: '1000000.00', description: 'Exact decimal string' } : f.type === 'DateTime' ? { type: 'string', format: 'date-time' } : f.type === 'Boolean' ? { type: 'boolean' } : f.type === 'Json' ? { type: 'object', additionalProperties: true } : { type: 'string' };
            if (!f.isRequired)
                properties[f.name].nullable = true;
        }
        schemas[model.name] = { type: 'object', properties };
    }
    const reference = (name: string) => ({ $ref: `#/components/schemas/${name}` });
    const quote = { allOf: [reference('Quote'), { type: 'object' as const, properties: { changeBps: { type: 'string' as const, nullable: true }, instrument: reference('Instrument') } }] };
    const positionFields = ['id', 'portfolioId', 'instrumentId', 'side', 'currencyCode', 'totalNotional', 'weightedAverageExecutionPrice', 'weightedAverageExecutionRate', 'currentMarketPrice', 'currentMarketRate', 'estimatedMarketValue', 'unrealizedPnl', 'estimatedRateSensitivity', 'status'];
    schemas.Position = { type: 'object', properties: Object.fromEntries(positionFields.map(k => [k, { type: 'string', nullable: k.includes('Price') || k.includes('Rate') }])) };
    const auth: SchemaObject = { type: 'object', properties: { accessToken: { type: 'string' }, expiresIn: { type: 'integer' }, user: reference('User') } };
    const error = { description: 'Request rejected', content: { 'application/json': { schema: { type: 'object', properties: { error: { type: 'object', properties: { code: { type: 'string' }, message: { type: 'string' }, details: {}, requestId: { type: 'string' } } } } } } } };
    const models: Record<string, string> = { users: 'User', markets: 'Market', instruments: 'Instrument', counterparties: 'Counterparty', portfolios: 'Portfolio', trades: 'Trade', audit: 'AuditLog', positions: 'Position' };
    for (const [path, item] of Object.entries(document.paths))
        for (const method of ['get', 'post', 'patch'] as const) {
            const operation = item[method];
            if (!operation)
                continue;
            const section = path.split('/')[3];
            const history = path.endsWith('/quotes/history');
            const latest = path.endsWith('/quotes/latest');
            const positions = path.endsWith('/positions');
            const list = method === 'get' && (history || positions || latest && !path.includes('{') || Boolean(models[section]) && !path.includes('{'));
            let resource: SchemaObject | {
                $ref: string;
            } = history ? reference('Quote') : latest ? quote : positions ? reference('Position') : path.endsWith('/auth/login') || path.endsWith('/auth/refresh') ? auth : path.endsWith('/auth/me') ? reference('User') : models[section] ? reference(models[section]) : { type: 'object', additionalProperties: true };
            if (path.includes('/risk') || path.includes('/dashboard') || path.includes('/simulator'))
                resource = { type: 'object', additionalProperties: true, description: 'Aggregate/control contract documented with examples in docs/API_REFERENCE.md and docs/MARKET_SIMULATOR.md' };
            const properties: Record<string, SchemaObject | {
                $ref: string;
            }> = { data: list ? { type: 'array', items: resource } : resource };
            if (list)
                properties.meta = { type: 'object', properties: { page: { type: 'integer' }, pageSize: { type: 'integer' }, total: { type: 'integer' }, totalPages: { type: 'integer' } } };
            operation.responses[method === 'post' ? '201' : '200'] = { description: 'Synthetic resource. Financial decimals are strings; timestamps are UTC.', content: { 'application/json': { schema: { type: 'object', properties } } } };
            for (const code of ['400', '401', '403', '404', '409', '429'])
                operation.responses[code] = error;
        }
    return document;
}
