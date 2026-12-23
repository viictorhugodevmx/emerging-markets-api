# Independent Backend Validation

## Project

Emerging Markets Trading Lab — Backend v1.0

This project is an independent educational laboratory.
All financial data is synthetic.

## Infrastructure

- Ubuntu 22.04.5 LTS
- Node.js 22.19.0
- npm 10.9.3
- Docker 28.0.4
- PostgreSQL 16.10
- Development API bound to localhost
- Isolated development, test and realistic environments
- Non-root API container user

## Automated Validation

- ESLint: PASS
- TypeScript type checking: PASS
- Production build: PASS
- Unit tests: 12/12 PASS
- End-to-end workflow: PASS
- API smoke tests: 12/12 PASS
- Unauthorized access rejection: PASS
- Authenticated WebSocket workflow: PASS
- OpenAPI contract: 36 paths and 16 schemas

## Data Validation

| Entity | Development | Realistic |
|---|---:|---:|
| Users | 10 | 100 |
| Counterparties | 20 | 100 |
| Instruments | 100 | 1000 |
| Portfolios | 25 | 250 |
| Trades | 1000 | 100000 |
| Historical quotes | 10000 | 1000000 |
| Initial audit logs | 5000 | 250000 |
| Total primary seed records | 16155 | 1351450 |

Realistic dataset generation completed in 94.636 seconds.
Database size measured after generation: 350 MB.

Development data persistence and restoration were verified.
The realistic database volume was retained independently.
The realistic environment is stopped by default after validation.

## Realistic Performance Benchmark

30 measured samples per endpoint.
3 warmup requests per endpoint.
Concurrency: 1.
Total measured requests: 180.
Recorded errors: 0.

| Endpoint | Median (ms) | P95 (ms) |
|---|---:|---:|
| Latest quotes | 14.64 | 17.21 |
| Trades | 56.54 | 127.08 |
| Confirmed trades | 37.60 | 45.83 |
| Historical quotes | 11.12 | 12.52 |
| Portfolio positions | 18.34 | 20.76 |
| Dashboard summary | 630.27 | 904.67 |

Historical quote query execution time: 0.170 ms.
PostgreSQL index usage was verified using the query plan.

The benchmark measures sequential request latency.
Concurrent load and production capacity are not certified.
Dashboard aggregation is a candidate for optimization.

The benchmark defaults to DATA_PROFILE=dev when the
environment variable is absent. The actual realistic database
counts independently confirmed the tested dataset.

## Dependency Security

Full dependency audit:

- Critical: 0
- High: 4
- Moderate: 18

Production dependency audit (--omit=dev):

- Critical: 0
- High: 4
- Moderate: 0

Outstanding findings involve Prisma CLI transitive dependencies
and Jest development dependency chains.

No forced dependency upgrades were applied.
Major Prisma migration remains deferred.

The local runtime image includes development tooling.
A production-specific image and dependency remediation
remain outstanding before external deployment.

The dependency findings are unresolved and their application-level
exploitability has not been independently established.

## Repository Security

- Environment files excluded from Git.
- Environment files excluded from Docker build context.
- Example environment file available for configuration.
- Preliminary credential pattern scan returned no matches.
- API container runs as non-root.
- No application .env file found inside the API container.

The preliminary credential scan is not exhaustive.

## Acceptance

Accepted for local educational frontend development
with the documented limitations.

Not approved for public production deployment,
real financial transactions or real customer data.
