import 'dotenv/config';
export function config() {
    const environment = process.env.NODE_ENV ?? 'development';
    const access = process.env.ACCESS_TOKEN_SECRET ?? '';
    const refresh = process.env.REFRESH_TOKEN_SECRET ?? '';
    if (access.length < 32 || refresh.length < 32 || access === refresh || /replace-with/.test(access + refresh))
        throw new Error('Configure distinct random authentication secrets (32+ characters)');
    if (!process.env.DATABASE_URL)
        throw new Error('DATABASE_URL required');
    const integer = (key: string, fallback: number, min: number, max: number) => { const n = Number(process.env[key] ?? fallback); if (!Number.isInteger(n) || n < min || n > max)
        throw new Error(`Invalid ${key}`); return n; };
    const levels = ['error','warn','log','debug','verbose'] as const;
    const logLevel=process.env.LOG_LEVEL??'warn';
    const levelIndex=levels.findIndex(level=>level===logLevel);
    if(levelIndex<0)throw new Error('Invalid LOG_LEVEL');
    return { logLevels:levels.slice(0,levelIndex+1), environment, access, refresh, port: integer('PORT', 3100, 1, 65535), accessSeconds: integer('ACCESS_TOKEN_SECONDS', 900, 30, 3600), refreshSeconds: integer('REFRESH_TOKEN_SECONDS', 604800, 60, 2592000), origins: (process.env.ALLOWED_ORIGINS ?? 'http://localhost:3000').split(','), simulation: ['development', 'test'].includes(environment) && process.env.SIMULATION_ENABLED === 'true' };
}
