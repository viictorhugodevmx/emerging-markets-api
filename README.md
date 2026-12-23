# Emerging Markets Trading Lab API

Independent educational Emerging Markets Rates backend. All accounts, counterparties, quotes and trades are synthetic. No real execution, money, institution affiliation, banking security claim or regulatory valuation.

Node.js **22.19.0**, npm, NestJS with Fastify, PostgreSQL 16, Prisma, JWT, Socket.IO, Swagger, Jest and Supertest. Exact direct versions are in `package.json`, transitive resolutions in `package-lock.json`, and validation outcomes in [the implementation report](docs/IMPLEMENTATION_REPORT.md).

Prerequisites: Docker with Compose v2; Node.js 22.19.0 and npm for host tooling. No global npm tools are required. Work from this repository.

```bash
cp .env.example .env
# Edit .env: set distinct random secrets (32+ characters), DEMO_PASSWORD (12+), and POSTGRES_PASSWORD.
# Secrets must not contain the example's replace-with placeholders.
npm ci
npm run db:generate
docker compose config --quiet
docker compose build api
docker compose up -d postgres api
# API startup applies versioned migrations, never seed data.
docker compose exec api npm run db:migrate
docker compose exec api npm run seed -- --profile=dev --seed=42 --as-of=2026-12-21T00:00:00Z
```

API: http://localhost:3100/api/v1 ; Swagger: http://localhost:3100/docs ; OpenAPI: http://localhost:3100/docs-json . Set `PORT` in `.env` to change the host binding. PostgreSQL has no host port. Container API port remains 3100.

The seed refuses populated databases and never resets data. A failed partial seed requires a new database or a separately authorized owner reset. Data profile counts (users / counterparties / instruments / portfolios / trades / quotes / audit logs):

| Profile | Counts |
|---|---|
| dev | 10 / 20 / 100 / 25 / 1,000 / 10,000 / 5,000 |
| realistic | 100 / 100 / 1,000 / 250 / 100,000 / 1,000,000 / 250,000 |
| stress | 500 / 500 / 5,000 / 1,000 / 1,000,000 / 10,000,000 / 2,500,000 |

`--batch=500`, `--seed=42`, and `--as-of=2026-12-21T00:00:00Z` control generation. Large profiles additionally require explicit owner approval and `--authorize-large=true`; do not run during normal setup. Values, identifiers and financial timestamps are deterministic; salted password hashes and database auxiliary metadata are exceptions. No seed runs during API startup.

Demo accounts: `admin@em-lab.example`, `trader@em-lab.example`, `analyst@em-lab.example`; all use the configured `DEMO_PASSWORD`. They are local simulation accounts. No public registration exists.

```bash
# Interactive login; replace the password locally, never store returned tokens in Git.
curl -i -X POST http://localhost:3100/api/v1/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"trader@em-lab.example","password":"YOUR_LOCAL_DEMO_PASSWORD"}'
# Use data.accessToken in Authorization: Bearer ... for protected endpoints.
docker compose exec api npm run smoke
docker compose exec api npm run perf
```

Performance uses three warm-ups and 30 sequential samples per endpoint by default. Set `PERF_SAMPLES` between 5 and 1000. It prints observed median, p95, errors, actual counts and a quote-history EXPLAIN ANALYZE. Run with the simulator stopped. Measurements are local observations, not service guarantees.

```bash
npm run lint
npm run typecheck
npm run test:unit
npm run build
# Dedicated ephemeral database; never resets development data.
docker compose --profile test up -d postgres-test
docker compose --profile test build test
docker compose --profile test run --rm test
# A subsequent run against the same populated test DB should omit seed:
docker compose --profile test run --rm test npm run test:e2e
```

Host tests require `NODE_ENV=test` and a PostgreSQL URL with database name exactly `em_lab_test`. The test suite fails closed for other targets. Compose test PostgreSQL uses tmpfs. Do not run tests against `em_lab`.

```bash
# Development hot reload requires an explicitly reachable PostgreSQL DATABASE_URL.
npm run start:dev
npm run start:prod
# Persistent normal restart; simulator always starts stopped.
docker compose restart api postgres
# Shutdown preserves the named development volume. Do not add -v.
docker compose --profile test stop test postgres-test
docker compose stop api postgres
docker compose up -d postgres api
```

Simulator: ADMIN only, development with `SIMULATION_ENABLED=true`; `GET /simulator/status`, `POST /simulator/start`, `POST /simulator/stop`, `PATCH /simulator/settings`. Use a bearer access token. Stop it before measuring or handing off.

```typescript
import { io } from 'socket.io-client';
const socket = io('http://localhost:3100/market', { auth: { token: accessToken } });
socket.on('quotes.updated', event => console.log(event));
socket.emit('quotes.subscribe', [instrumentId], ack => console.log(ack));
```

Start frontend work with `/auth/login`, `/auth/me`, `/markets`, `/instruments` and `/quotes/latest`. Keep access tokens in memory; send refresh requests with credentials. Restore quotes through REST after socket reconnects. Use paginated endpoints for tables.

Read [architecture](docs/ARCHITECTURE.md), [domain and Spanish glossary](docs/BUSINESS_DOMAIN.md), [database](docs/DATA_MODEL.md), [API](docs/API_REFERENCE.md), [simulator](docs/MARKET_SIMULATOR.md), [tests](docs/TESTING.md), and [security](docs/SECURITY.md). Known limitations and remaining verification are recorded in the implementation report; do not infer complete acceptance from generated files.

Resolved principal versions: NestJS **11.2.14**, Fastify **5.12.8**, Prisma/client **6.19.3**, TypeScript **5.9.2**, Socket.IO **4.8.1**, Swagger integration **11.4.8**, Jest **30.5.2**, Supertest **7.1.4**, PostgreSQL image **16.10-bookworm**. The runtime image additionally installs OpenSSL for Prisma. npm **10.9.3** was used for this implementation. Runtime compatibility was checked using npm engine/peer metadata and actual Node 22.19.0 builds; NestJS 11's documented floor is Node 20: [NestJS version compatibility](https://docs.nestjs.com/faq/versions).
