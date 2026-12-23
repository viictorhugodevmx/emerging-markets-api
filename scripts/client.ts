import 'dotenv/config';
export const base = process.env.API_URL ?? 'http://localhost:3100/api/v1';
export async function login() { const response = await fetch(base + '/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: 'admin@em-lab.example', password: process.env.DEMO_PASSWORD }) }); if (!response.ok)
    throw new Error(`Login HTTP ${response.status}`); const json = await response.json() as {
    data: {
        accessToken: string;
    };
}; return json.data.accessToken; }
export async function get(path: string, token: string) { const r = await fetch(base + path, { headers: { Authorization: 'Bearer ' + token } }); if (!r.ok)
    throw new Error(`${path}: HTTP ${r.status}`); return r.json() as Promise<{
    data: Record<string, unknown>[];
}>; }
