import { login, get } from './client';
async function main() { const token = await login(); for (const path of ['/health', '/health/ready', '/auth/me', '/markets', '/instruments', '/quotes/latest', '/portfolios', '/trades', '/positions', '/risk/summary', '/dashboard/summary', '/simulator/status']) {
    await get(path, token);
    console.log(`PASS ${path}`);
} }
void main().catch(e => { console.error(e.message); process.exitCode = 1; });
