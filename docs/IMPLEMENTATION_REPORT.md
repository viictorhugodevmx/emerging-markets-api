# Implementation report

Implementation date: 2026-12-21. Educational synthetic backend delivered for independent owner audit. Development-profile validation has passed the checks below; realistic/stress runtime behavior and benchmarks have **not** been validated. No final owner acceptance is implied.

## Implemented features

- Versioned NestJS/Fastify REST API; DTO validation, bounded pagination, stable sorting, structured errors, OpenAPI and readiness.
- Password hashing, JWT access tokens, HttpOnly rotating refresh cookies, digest-only session persistence, logout, current-user endpoint and audited user administration.
- ADMIN/TRADER/ANALYST server policies and trader portfolio/entity ownership checks.
- Four Latin American market configurations, six instrument classes, fictional counterparties and single-currency portfolios. Mexico is active. Three executable instrument classes; others catalog/quotes only.
- Immutable historical quotes, efficient current snapshots, per-user idempotent pending trades, conditional terminal transitions and atomic audit entries.
- SQL-derived confirmed positions, weighted execution values, estimated valuation/P&L/sensitivity, currency-separated risk and dashboard aggregations.
- Configurable deterministic batched CLI data generation for all specified profiles; refuses populated databases and requires explicit authorization flags for large profiles.
- Stopped-by-default bounded simulator; persisted quote updates, authenticated instrument subscriptions, token-expiry socket disconnection and restricted development failure controls.
- Docker, isolated PostgreSQL test service, Jest/Supertest/Socket.IO tests, smoke/performance scripts, CI configuration and required technical/domain documentation.

## Architecture decisions

Single modular monolith with domain services and direct Prisma persistence. PostgreSQL numeric calculations and Decimal types preserve financial precision. PositionView derives financial effects from confirmed source trades; no separately maintained balances can duplicate on concurrent confirmation. Unique actor/request keys plus payload comparison implement idempotency. Conditional PENDING updates and their audit records share transactions. Historical quotes have an immutability trigger; latest snapshots reference history and are updated atomically.

One application/simulator instance is supported. No frontend, external financial integration, money movement, currency conversion, full cashflow/settlement engine or professional risk model was added. See ARCHITECTURE.md and BUSINESS_DOMAIN.md for assumptions.

## Exact resolved versions

| Component | Version |
|---|---|
| Node.js / npm | 22.19.0 / 10.9.3 |
| NestJS core/common/platform/testing | 11.2.14 |
| Fastify (adapter dependency) | 5.12.8 |
| PostgreSQL image | postgres:16.10-bookworm |
| Prisma CLI / client | 6.19.3 |
| TypeScript | 5.9.2 |
| Socket.IO server/client | 4.8.1 |
| Swagger integration | 11.4.8 |
| JWT integration | 11.0.0 |
| Decimal.js | 10.6.0 |
| Jest / ts-jest | 30.5.2 / 29.4.4 |
| Supertest | 7.1.4 |
| ESLint / typescript-eslint | 9.35.0 / 8.77.0 |
| Docker / Compose available | 28.0.4 / 2.34.0 |

All direct versions are pinned in package.json; package-lock.json records transitive resolutions. Runtime engine/peer requirements were queried from npm before installation and patch updates. Actual builds used Node.js 22.19.0. Docker successfully retrieved the exact Node.js tag and PostgreSQL 16 tag. OpenSSL is installed inside the image for Prisma; host global configuration was unchanged.

## Database and generation

`20261221000000_initial` was generated from the schema and augmented with financial constraints, quote immutability/latest-consistency triggers and PositionView. `prisma migrate deploy` succeeded independently on development `em_lab` and isolated `em_lab_test`.

Development seed command: `npm run seed -- --profile=dev --seed=42 --as-of=2026-12-21T00:00:00Z`. The isolated fixture used the same default reference date. Both seed runs succeeded with:

| Entity | Generated rows |
|---|---:|
| Users | 10 |
| Counterparties | 20 |
| Instruments | 100 |
| Portfolios | 25 |
| Trades | 1,000 |
| Historical quotes | 10,000 |
| Audit logs | 5,000 |
| Markets (auxiliary) | 4 |
| Latest snapshots (auxiliary) | 100 |

Subsequent login/smoke actions append audit records. The final performance sample counted 5,004 audits, with the original financial entity counts unchanged. Normal API/PostgreSQL restart preserved all financial rows. Integration tests add their own trades/quotes only in `em_lab_test`.

Realistic counts are 100 / 100 / 1,000 / 250 / 100,000 / 1,000,000 / 250,000 and stress counts 500 / 500 / 5,000 / 1,000 / 1,000,000 / 10,000,000 / 2,500,000 (same entity ordering as the blueprint). Profiles are implemented but were not executed, as separately authorized runtime measurements are required. Batches default to 500, bounded 1..5,000. Financial values/identifiers/timelines are deterministic for fixed inputs; password salt is intentionally random. No reset was performed or provided.

## Commands executed and actual outcomes

| Command or command family | Actual result |
|---|---|
| Read specifications; inspect files, git status, node/npm/docker versions | Passed; original repository contained only approved documents |
| npm view engines/peer dependencies | Passed with external-access approval |
| npm install --save-exact; subsequent compatible patch updates | Passed; lockfile maintained |
| npm ci in Docker builds | Passed repeatedly with the resolved lockfile |
| npm run db:generate | Passed after scoped engine/cache permission; client 6.19.3 |
| prisma migrate diff --from-empty --to-schema-datamodel ... --script | Passed; initial migration generated |
| docker compose config --quiet | Passed |
| docker compose pull postgres postgres-test | Passed; one shared image retrieval |
| docker compose up -d postgres postgres-test | Passed; separate services and storage |
| docker compose build api test | Passed; exact Node runtime, non-root application |
| npm run db:migrate in development/test | Passed; complete migration applied |
| npm run seed (dev) in development/test | Passed; exact required profile counts |
| npm run lint | Passed |
| npm run typecheck | Passed |
| npm run test:unit | Passed: 12 tests, 1 suite |
| npm run test:e2e | Passed: 1 multi-step workflow, real PostgreSQL/HTTP/Socket.IO |
| npm run build | Passed |
| npm run smoke | Passed: 12 health/auth/catalog/financial/simulator-status checks |
| docker compose restart api postgres | Passed; counts persisted and smoke passed afterward |
| npm run perf | Final run passed: six endpoints, 30 samples each, zero errors |
| GET /docs-json | Passed; 36 paths and 16 schemas |
| Simulator status inspection | running=false; events=0 on development instance |
| docker compose ps / stats --no-stream | Development API/PostgreSQL and test PostgreSQL healthy; observations below |
| git diff --check; source/ignore/secret-pattern inspection | Passed; required sources/lockfile visible, .env/node_modules/dist ignored, no candidate private keys/JWTs/cloud/GitHub tokens found |

The E2E workflow verifies liveness/readiness, valid/invalid login, unauthenticated access, refresh rotation/replay, logout revocation, Origin enforcement, role restrictions, portfolio ownership, instrument/quote queries, pagination/sorting/enum rejection, invalid/unsupported trades, equivalent idempotent retry and changed-payload rejection, concurrent confirmation (one success/one 409), cancellation and terminal rejection, exact confirmed-notional agreement for positions/risk/dashboard, immutable quote rejection, audit creation, simulator settings/permissions, authenticated quote delivery, failure scope and latest/history consistency.

## Failures observed and corrections

- Initial Prisma generation/migration-diff attempts failed with sandbox DNS denial; generation also encountered read-only engine-cache metadata after patching. Scoped engine access unblocked generation. No blocked check was counted as passed.
- Initial audit found 30 dependency vulnerabilities including one critical. Compatible NestJS/Swagger/Prisma/testing patch updates removed the critical and affected runtime dependency findings; remaining tooling findings are below.
- Initial image lacked OpenSSL. Added the runtime library to the shared base stage and rebuilt.
- First application start used an incorrect emitted entry path. Set explicit TypeScript rootDir so `dist/src/main.js` exists; rebuilt and started successfully.
- Jest could not require ESM dependencies in the patched Fastify adapter. The integration suite now starts the compiled application as a child Node process, preserving full HTTP/socket assertions and the approved runtime.
- Swagger required an optional static-files peer. npm rejected an incompatible older major; installed the adapter's required @fastify/static 10.1.12 without bypassing peer checks.
- Some seed/smoke attempts during the failed startup returned `service api is not running`; retried successfully after correcting startup.
- First performance run recorded two history-query errors (details were not captured), with zero errors elsewhere. Preserved locally as `artifacts/performance-dev-initial.log`. Added error details and increased pacing from 550 to 750 ms; the complete repeated run reported zero errors. The initial cause was not conclusively established.

## Development performance observations

Three warm-ups per endpoint, 30 sequential measured requests per endpoint, 750 ms pacing, concurrency one, simulator stopped. HTTP/auth/database work is included. Dataset: 10 users, 20 counterparties, 100 instruments, 25 portfolios, 1,000 trades, 10,000 history quotes, 100 snapshots, four markets and 5,004 audit entries at measurement start.

| Query | Median ms | p95 ms | Errors |
|---|---:|---:|---:|
| Market watch | 14.37 | 17.04 | 0 |
| Paginated trades | 13.33 | 15.52 | 0 |
| Confirmed trades filter | 13.07 | 14.51 | 0 |
| Instrument quote history | 10.71 | 13.22 | 0 |
| Portfolio positions | 12.67 | 18.76 | 0 |
| Dashboard summary | 28.48 | 43.39 | 0 |

EXPLAIN ANALYZE for quote history used a backward index scan on `Quote_instrumentId_quotedAt_key`, returned 25 rows, shared buffers hit 27, planning 0.190 ms, execution 0.076 ms. Local raw output is in ignored `artifacts/performance-dev.log`; rerun to reproduce independent observations.

One observed container snapshot: API 172.4 MiB / 768 MiB and 3.57% CPU; development PostgreSQL 44.1 MiB / 1 GiB and 0.20%; test PostgreSQL 62.91 MiB / 768 MiB and 0.00%. These are momentary observations, not peak usage or capacity guarantees. Measurement client RSS was 123,101,184 bytes. Realistic/stress measurements: NOT RUN, requiring separate owner approval/resources.

## Acceptance matrix

PASS means the stated criterion was evaluated with the evidence listed; profile-specific limits still apply. Source/configuration inspection is distinguished from executed runtime checks. Owner acceptance remains separate.

| Criterion | Status | Evidence |
|---|---|---|
| AC-01 | PASS | Node 22.19.0 host/container production builds passed |
| AC-02 | PASS | Compose config validation and image builds passed |
| AC-03 | PASS | API/PostgreSQL started; healthy services observed |
| AC-04 | PASS | Health/readiness passed in E2E and smoke |
| AC-05 | PASS | Full initial migration applied to both databases |
| AC-06 | PASS | Both dev seeds produced exact specified counts |
| AC-07 | PASS | Normal container restart retained 1,000 trades/10,000 quotes and other financial rows |
| AC-08 | PASS | Login, invalid login, refresh rotation/replay and logout tested |
| AC-09 | PASS | ADMIN/TRADER/ANALYST reads and denied mutations tested |
| AC-10 | PASS | Owned lists and foreign entity/trade rejection tested |
| AC-11 | PASS | Markets/instruments/latest/history in E2E and smoke |
| AC-12 | PASS | Bounded pages, filters and stable server sorting; invalid values rejected in E2E; per-resource filter allowlists inspected |
| AC-13 | PASS | Cash BUY/SELL, government bond BUY, swap PAY_FIXED/RECEIVE_FIXED create/confirm exercised in isolated E2E |
| AC-14 | PASS | Negative notional, unsupported type, terminal and invalid state operations rejected |
| AC-15 | PASS | Equivalent retry shares id, conflicting payload 409; concurrent confirmation yields exactly one success |
| AC-16 | PASS | Position/risk/dashboard gross totals compared to confirmed source trades |
| AC-17 | PASS | Trade audit count verified, session/admin audit transactions inspected |
| AC-18 | PASS | Immutable history write rejected; no latest/history inconsistency after simulator updates |
| AC-19 | PASS | Simulator starts/stops, persists updates and reports event counts in E2E |
| AC-20 | PASS | Authenticated Socket.IO subscription receives matching instrument update |
| AC-21 | PASS | ADMIN restrictions and quote-only artificial failure tested; production environment gate unit-tested |
| AC-22 | PASS | All profile counts/batching and explicit large-profile gate implemented; realistic/stress execution NOT RUN by authorization boundary |
| AC-23 | PASS | Reproducible paced measurements, actual counts, six queries, median/p95/errors and EXPLAIN evidence |
| AC-24 | PASS | 12 unit tests and full isolated E2E workflow passed; earlier failures retained above |
| AC-25 | PASS | Lint/typecheck/production build passed |
| AC-26 | PASS | Swagger request DTOs, resource/envelope/error schemas; /docs-json returns 36 paths/16 schemas; aggregate/control shapes documented in API reference |
| AC-27 | PASS | GitHub Actions file configured for Node 22.19.0, npm ci and isolated PostgreSQL checks; hosted workflow itself NOT RUN |
| AC-28 | PASS | All nine required documents present, with domain formulas, ER diagram, commands and Spanish glossary |
| AC-29 | PASS | No commits made; candidate source scan clean; private .env ignored/excluded from build context |
| AC-30 | PASS | This report records actual outcomes, failures, limitations and reproduction steps |

## Known limitations and remaining issues

- npm audit still reports **22 findings: 18 moderate and four high**, in Jest/glob/minimatch and Prisma CLI configuration/effect/deepmerge dependency chains. No critical finding remains in the observed audit. No forced major migration was attempted. These unresolved findings require review before external exposure; development tooling is included in this local audit image.
- Realistic/stress generation and performance are implemented but unexecuted. No claim of tested million-row capacity, peak resource bounds or throughput is made. Hosted GitHub Actions was not run or published.
- Some aggregate/control OpenAPI schemas remain extensible objects; precise aggregate field contracts/examples are in API_REFERENCE.md. Generated resource schemas should be reviewed before automatic frontend SDK generation.
- Risk counterparty breakdown currently supports portfolio/market scope; other position filters apply to currency/type aggregates. Dashboard trade dates scope activity/counts/notional while positions represent the current snapshot. No date-specific historical valuation exists.
- Financial formulas intentionally omit professional cashflows, coupons, accrual, settlement/netting and realized P&L. Closed position value/P&L/sensitivity are zero by explicit educational display convention.
- Access tokens remain valid after logout until expiry. Existing sockets observe deactivation on their next subscription or token expiry, not immediately on every delivery. Single-process rate limits/simulator are not distributed.
- Current quote snapshot initial changeBps uses zero as its seed baseline. Live ticks use actual rate/yield changes. Quote history continues to grow while the simulator runs; no retention job exists.
- A failed partial seed refuses subsequent overwrites. No destructive recovery/reset operation is authorized or automated. Use a fresh database or an independently approved recovery plan.
- Development was initially seeded before a subsequent chronology refinement for matured-instrument quote timestamps and user/counterparty creation metadata; the final generator includes the refinement. Persisted financial amounts/counts were preserved, and no development reset was performed.

## Reproduction and handover

Follow README.md for `.env`, `npm ci`, exact Node version, `docker compose build api`, `docker compose up -d postgres api`, migrations and initial dev seed. Existing development data is already seeded: **do not seed it again**. Use:

```bash
npm run lint
npm run typecheck
npm run test:unit
npm run build
docker compose config --quiet
docker compose exec api npm run smoke
docker compose --profile test run --rm test npm run test:e2e
docker compose exec api npm run perf
```

A new independent test database needs migrations and dev fixtures first; use the default Compose test command documented in README. Existing seeded test databases should execute only test:e2e to avoid the intentional populated-seed refusal.

Development API/PostgreSQL and isolated test PostgreSQL are left available. API URL `http://localhost:3100/api/v1`, Swagger `/docs`. The market simulator is stopped. `docker compose stop api postgres` stops development services without deleting the named volume; `docker compose --profile test stop postgres-test` stops the test database. Do not add `-v` or run global Docker cleanup.

Frontend starting point: login/current-user flow, paginated instrument catalog and latest market watch; then portfolio/trade lifecycle and dashboard; finally authenticated `/market` subscriptions with REST recovery. No frontend was created. No Git commits, remotes, pushes, publication or unrelated workspace changes were performed.
