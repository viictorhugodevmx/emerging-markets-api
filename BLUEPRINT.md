# Emerging Markets Trading Lab
## Backend Technical Blueprint v1.0

## 1. Project Overview

Repository: emerging-markets-api
Application: Emerging Markets Trading Lab
Owner: Victor Hugo Segundo Aguilar
Runtime: Node.js 22.19.0

Build an independent educational financial trading simulator
focused on Emerging Markets Rates.

The primary objective is to support a realistic enterprise
frontend laboratory using React, TypeScript, Docker and
Webpack Module Federation.

The backend must provide persistent financial data,
authentication, authorization, market information, simulated
trading operations, portfolio analytics and real-time events.

Mexico is the initial market.

The architecture must accommodate additional Latin American
markets without redesigning the application.

This is not a banking system or a real investment platform.
All market data and financial operations are simulated.

Read and follow AGENTS.md before implementation.

## 2. Mandatory Technology Stack

- Node.js exactly 22.19.0
- npm
- TypeScript with strict mode
- NestJS
- Fastify HTTP adapter
- PostgreSQL 16
- Prisma ORM and migrations
- JWT access tokens
- Rotating refresh tokens
- Role-based access control
- Socket.IO
- Swagger / OpenAPI
- Jest
- Supertest
- Docker
- Docker Compose
- GitHub Actions

Select stable and mutually compatible dependency versions.

Verify Node.js compatibility before installing dependencies.

Maintain package-lock.json and document resolved versions.

Use npm ci for reproducible installations.

Include .nvmrc containing 22.19.0.

## 3. Architecture

Implement a modular monolith.

Suggested repository structure:

src/
  main.ts
  app.module.ts
  config/
  common/
    decorators/
    filters/
    guards/
    interceptors/
    pipes/
    types/
  database/
  modules/
    auth/
    users/
    markets/
    instruments/
    quotes/
    counterparties/
    portfolios/
    trades/
    positions/
    risk/
    dashboard/
    audit/
    simulator/
    health/

prisma/
  schema.prisma
  migrations/
  seed/

scripts/
test/
docs/
.github/workflows/

The exact internal file organization may be refined when
necessary without changing the approved architecture.

Keep responsibilities separated between controllers,
services, DTOs, guards and persistence concerns.

Do not create unnecessary repository wrappers or abstractions
around Prisma.

Controllers must remain focused on transport concerns.

Business rules must live in appropriate domain services.

## 4. Runtime Configuration

Default local development API:

http://localhost:3100/api/v1

Swagger development documentation:

http://localhost:3100/docs

All regular REST endpoints must use /api/v1.

API host port must be configurable.

Use environment variables for:

- Application environment
- API port
- Database connection
- Access token secret
- Refresh token secret
- Token expiration settings
- Allowed frontend origins
- Logging configuration
- Simulation settings
- Demo seed credentials

Provide:

- .env.example
- Configuration validation
- Development defaults where safe
- A documented setup process

Do not commit actual secrets.

Production-like environments must reject missing or
insecure authentication configuration.

## 5. Financial Business Domain

The financial domain represents a simplified interest-rate
trading environment.

Supported instrument types:

- CETES
- GOVERNMENT_BOND
- INTEREST_RATE_SWAP
- RATE_FUTURE
- RATE_FORWARD
- RATE_OPTION

Initial reference rate:

- MXN overnight funding TIIE

Supported market currencies:

- MXN
- BRL
- COP
- CLP

Mexico must be the initially active simulated market.

Brazil, Colombia and Chile must exist in the market model
and be available for future configuration.

### 5.1 Tradable Instruments

Implement simulated execution for:

- CETES
- Government bonds
- Interest rate swaps

Other instrument types must support catalog information
and simulated quotations but are not executable in v1.0.

Reject trading requests for unsupported instrument types.

Document this limitation clearly.

### 5.2 Financial Conventions

Represent monetary amounts using exact decimal arithmetic.

Represent percentage rates consistently.

For example:

7.250000 means 7.25 percent.

One basis point equals 0.01 percentage points.

For example:

A rate moving from 7.25 to 7.30 changes by +5 bps.

Use UTC timestamps in persistence and API responses.

Support ISO 4217 currency codes.

Return monetary amounts and high-precision decimal values
as decimal strings in the API.

Do not aggregate monetary values across currencies without
an explicit conversion model.

Currency conversion is outside the initial scope.

### 5.3 Simplified Valuation

CETES may use a simplified discount pricing convention
with a nominal redemption value of 100 and a 360-day basis.

Government bond quotations may use a documented simplified
price model correlated with simulated interest-rate changes.

For cash debt instruments, market value is calculated
using the instrument price per 100 of face amount.

Interest rate swaps use a simplified sensitivity model.

For an illustrative receive-fixed swap:

estimated value =
notional * (fixed rate - current market rate)
* approximate remaining year fraction

Convert percentage rates to decimal fractions before
performing calculations.

Pay-fixed swaps apply the opposite sign.

These estimates are educational approximations.

Do not claim accurate discounted cash flow valuation,
professional swap pricing or regulatory risk calculations.

Maintain explicit documentation of assumptions.

## 6. Database Model

Use UUID primary keys where appropriate.

Use foreign keys, uniqueness constraints and indexes.

Use PostgreSQL decimal columns with precision and scale
defined according to each financial field.

The following entities represent the minimum domain model.

### 6.1 User

Fields:

- id
- email
- passwordHash
- firstName
- lastName
- role
- isActive
- createdAt
- updatedAt

Email must be unique and normalized.

User roles:

- ADMIN
- TRADER
- ANALYST

Never expose passwordHash through API responses.

### 6.2 RefreshSession

Fields:

- id
- userId
- tokenDigest
- expiresAt
- revokedAt
- createdAt
- lastUsedAt

Store only a secure digest of the refresh token.

Support token rotation and revocation.

### 6.3 Market

Fields:

- id
- countryCode
- countryName
- currencyCode
- marketName
- referenceRateName
- timezone
- isActive
- createdAt
- updatedAt

Country code must be unique.

### 6.4 Instrument

Fields:

- id
- marketId
- symbol
- name
- instrumentType
- currencyCode
- referenceRateName
- issueDate
- maturityDate
- fixedCouponRate
- tenor
- isTradable
- isActive
- createdAt
- updatedAt

Symbol must be unique.

Optional fields must reflect instrument type.

Examples of instrument-specific metadata include:

- Coupon frequency
- Underlying reference rate
- Strike rate
- Expiration date
- Option type

Validate applicable fields according to instrument type.

Maturity must be later than issue date.

### 6.5 Quote

Fields:

- id
- instrumentId
- quotedAt
- quoteType
- bid
- ask
- mid
- yieldPercent
- source

Supported quote types:

- PRICE_PER_100
- RATE_PERCENT
- PREMIUM_PER_100

Cash debt instruments use PRICE_PER_100.

Interest rate swaps and rate forwards use RATE_PERCENT.

Rate futures and options use explicitly documented
educational quotation conventions.

A price quotation must not be confused with an interest
rate quotation.

Enforce bid <= mid <= ask.

Quote source must identify synthetic data.

Create a unique constraint or equivalent mechanism for
instrument and quotation timestamp.

Historical quote records are immutable.

### 6.6 LatestQuote

Maintain an efficient current quote representation.

It may be implemented as a dedicated snapshot table or
another documented efficient persistence strategy.

The latest quote must remain consistent with quote history.

Do not retrieve the complete historical quotation table
to construct the market watch screen.

### 6.7 Counterparty

Fields:

- id
- code
- name
- countryCode
- counterpartyType
- riskCategory
- isActive
- createdAt
- updatedAt

All counterparties must be fictional.

Counterparty types may include:

- BANK
- ASSET_MANAGER
- CORPORATE
- BROKER
- GOVERNMENT_ENTITY

### 6.8 Portfolio

Fields:

- id
- ownerId
- code
- name
- baseCurrency
- description
- isActive
- createdAt
- updatedAt

Portfolio code must be unique.

A portfolio belongs to a user.

Use one currency per portfolio in the initial implementation.

### 6.9 Trade

Fields:

- id
- tradeReference
- portfolioId
- instrumentId
- counterpartyId
- createdById
- clientRequestId
- side
- status
- currencyCode
- notional
- executionPrice
- executionRate
- executedQuoteId
- tradeDate
- settlementDate
- createdAt
- updatedAt
- confirmedAt
- cancelledAt

Trade reference must be unique.

Use clientRequestId to support idempotent trade creation
within the authenticated user's scope.

Supported trade sides:

- BUY
- SELL
- PAY_FIXED
- RECEIVE_FIXED

Supported trade statuses:

- PENDING
- CONFIRMED
- CANCELLED

Store a positive notional amount.

Trade currency must match instrument and portfolio currency.

Execution price applies to cash debt instruments.

Execution rate applies to interest rate swaps.

### 6.10 Position

A position represents the aggregation of confirmed trades
by portfolio, instrument and side.

Positions may be implemented as efficient derived views
or transactionally maintained records.

Required output fields:

- id or stable composite identifier
- portfolioId
- instrumentId
- side
- currencyCode
- totalNotional
- weightedAverageExecutionPrice
- weightedAverageExecutionRate
- currentMarketPrice
- currentMarketRate
- estimatedMarketValue
- unrealizedPnl
- estimatedRateSensitivity
- status

Position statuses:

- OPEN
- CLOSED

A position becomes CLOSED when its instrument matures.

The initial version does not implement FIFO cost accounting,
trade netting, physical delivery or settlement processing.

Opposing trade directions remain separately identifiable.

Closed positions remain visible as historical information.

Do not report realized P&L for positions without a
documented realized settlement model.

### 6.11 AuditLog

Fields:

- id
- actorId
- action
- entityType
- entityId
- metadata
- correlationId
- createdAt

Audit relevant financial and authentication actions.

Never include passwords, tokens or confidential credentials
in audit metadata.

Audit records must not be editable through the public API.

## 7. Authentication and Authorization

Implement:

- Login
- Logout
- Current authenticated user
- Access token renewal
- Refresh token rotation
- Session revocation

Use short-lived JWT access tokens.

Default access token lifetime: 15 minutes.

Default refresh session lifetime: 7 days.

Allow expiration settings to be configured.

Use Authorization: Bearer access token for protected APIs.

Return the refresh token using an HttpOnly cookie.

Configure appropriate SameSite, Secure and Path attributes.

Allow local HTTP development without representing this
configuration as production security.

Enforce allowed browser origins for cookie-authenticated
session mutations.

Do not expose refresh tokens to frontend JavaScript.

Do not implement public user registration.

Include login rate limiting.

### 7.1 Permissions

ADMIN:

- Read all market and financial data.
- Manage user activation and roles.
- Read all portfolios and trades.
- Create and manage simulated trades.
- View audit records.
- Control the market simulator.

TRADER:

- Read markets, instruments and quotes.
- Read counterparties.
- Read and operate owned portfolios.
- Create, confirm and cancel permitted simulated trades.
- Read portfolio positions, risk and dashboard information.
- Cannot manage users or the simulator.

ANALYST:

- Read market information.
- Read portfolios, trades and positions.
- Read risk and dashboard information.
- Cannot create, confirm or cancel trades.
- Cannot manage users or the simulator.

Enforce permissions on the server.

Do not rely on frontend route protection for authorization.

Enforce ownership restrictions at the entity level.

### 7.2 Demo Users

Generate identifiable synthetic accounts:

- admin@em-lab.example
- trader@em-lab.example
- analyst@em-lab.example

Read demo passwords from documented seed configuration.

Demo credentials must only be usable in intended local
simulation environments.

Create portfolios assigned to the demo trader.

Ensure generated data is usable through all three roles.

## 8. REST API Contract

Base prefix:

/api/v1

Use consistent JSON responses.

Example successful resource response:

{
  "data": {
    "id": "example-id"
  }
}

Example paginated response:

{
  "data": [],
  "meta": {
    "page": 1,
    "pageSize": 25,
    "total": 1000,
    "totalPages": 40
  }
}

Example error response:

{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid request",
    "details": [],
    "requestId": "example-request-id"
  }
}

Use appropriate HTTP status codes.

Common expected status codes:

- 200 OK
- 201 Created
- 204 No Content
- 400 Bad Request
- 401 Unauthorized
- 403 Forbidden
- 404 Not Found
- 409 Conflict
- 429 Too Many Requests

Support stable sorting with a deterministic tie-breaker.

Validate all filters and allowed sorting fields.

Default page size: 25.

Maximum regular page size: 100.

Maximum historical quote page size: 500.

Do not provide unbounded list responses.

### 8.1 Health

GET /health
GET /health/ready

The liveness endpoint must report application availability.

Readiness must verify required database connectivity.

Do not expose credentials in health responses.

### 8.2 Authentication

POST /auth/login
POST /auth/refresh
POST /auth/logout
GET  /auth/me

Login request:

{
  "email": "trader@em-lab.example",
  "password": "configured-demo-password"
}

Login and refresh must return access token information
and the safe authenticated user representation.

Logout must revoke the relevant refresh session.

### 8.3 Users

GET   /users
GET   /users/:id
PATCH /users/:id

User administration is restricted to ADMIN.

Do not permit unrestricted modification of user properties.

### 8.4 Markets

GET /markets
GET /markets/:id

Supported filters:

- countryCode
- currencyCode
- isActive
- search

### 8.5 Instruments

GET /instruments
GET /instruments/:id

Supported filters:

- marketId
- instrumentType
- currencyCode
- isActive
- isTradable
- maturityFrom
- maturityTo
- search

Search by symbol and name.

### 8.6 Quotes

GET /quotes/latest
GET /instruments/:id/quotes/latest
GET /instruments/:id/quotes/history

The latest quotes endpoint must support market watch use.

Include instrument identification and current quote values.

Support market, instrument type and search filters.

Historical quotes must support:

- from
- to
- page
- pageSize
- sortOrder

Return quotation timestamps and explicit units.

Include previous-tick basis point change where meaningful.

For cash debt, basis point changes refer to quoted yields,
not changes in price.

### 8.7 Counterparties

GET /counterparties
GET /counterparties/:id

Supported filters:

- countryCode
- counterpartyType
- riskCategory
- isActive
- search

### 8.8 Portfolios

GET /portfolios
GET /portfolios/:id

Support pagination and ownership-aware filtering.

### 8.9 Trades

GET  /trades
GET  /trades/:id
POST /trades
POST /trades/:id/confirm
POST /trades/:id/cancel

Supported list filters:

- portfolioId
- instrumentId
- counterpartyId
- marketId
- instrumentType
- currencyCode
- side
- status
- dateFrom
- dateTo
- search

Example trade creation request:

{
  "portfolioId": "portfolio-uuid",
  "instrumentId": "instrument-uuid",
  "counterpartyId": "counterparty-uuid",
  "side": "BUY",
  "notional": "1000000.00",
  "clientRequestId": "unique-client-request-id"
}

Execution prices and rates must be determined by the
backend from the current synthetic quote.

Do not accept client-supplied financial calculations as
authoritative.

### 8.10 Positions

GET /positions
GET /portfolios/:id/positions

Support:

- portfolioId
- instrumentId
- instrumentType
- currencyCode
- side
- status
- search

Return paginated position aggregates.

### 8.11 Risk

GET /risk/summary
GET /portfolios/:id/risk

Return simplified educational risk indicators:

- Gross notional
- Net signed notional
- Exposure by instrument type
- Exposure by counterparty
- Estimated sensitivity to a +1 bp rate move

Group monetary metrics by currency.

Document the simplified sensitivity formula and sign
convention for each supported tradable instrument.

Do not claim professional DV01 or VaR accuracy.

### 8.12 Dashboard

GET /dashboard/summary
GET /dashboard/trade-activity
GET /dashboard/exposure

Provide frontend-friendly aggregated data.

Include:

- Active instruments
- Open positions
- Trade counts by status
- Recent trade activity
- Total notional by currency
- Estimated unrealized P&L by currency
- Exposure breakdown by instrument type

Support relevant date, market and portfolio filters.

Do not invent daily or realized P&L metrics when the
underlying financial model does not support them.

### 8.13 Audit

GET /audit
GET /audit/:id

Restricted to ADMIN.

Support filtering by actor, action, entity type and date.

### 8.14 Simulator

GET   /simulator/status
POST  /simulator/start
POST  /simulator/stop
PATCH /simulator/settings

Restricted to ADMIN and enabled development environments.

Document request and response contracts for simulator controls.

## 9. Trade Lifecycle and Business Rules

Supported state transitions:

PENDING -> CONFIRMED
PENDING -> CANCELLED

CONFIRMED and CANCELLED are terminal states in v1.0.

Do not allow arbitrary status changes.

Trade creation must validate:

- Authenticated user permissions
- Portfolio ownership or administrative privileges
- Active portfolio
- Active counterparty
- Active and tradable instrument
- Instrument maturity
- Valid trade side
- Positive notional
- Matching currency
- Available synthetic quotation
- Idempotency key

Cash debt trades support BUY and SELL.

Interest rate swaps support PAY_FIXED and RECEIVE_FIXED.

For each new pending trade, store the execution quotation
snapshot.

For cash debt:

- BUY uses the ask price.
- SELL uses the bid price.

For swaps, use a documented consistent simulated
pay-fixed and receive-fixed quotation convention.

Confirmation must validate the current trade status
and ensure the instrument has not matured.

The stored pending execution quotation is retained.

Only confirmed trades affect positions and risk.

Trade state changes and relevant audit entries must be
atomic.

Concurrent confirmation requests must not duplicate
financial effects.

Repeated creation with the same idempotency key and
equivalent payload must not create duplicate trades.

Reject reuse of an idempotency key with a different payload.

All operations are simulated.

No real money balances or external execution systems exist.

## 10. Synthetic Data Generation

Provide a CLI-based deterministic database seed generator.

Support a configurable random seed and reference date.

Equivalent seed parameters must produce equivalent
financial datasets, excluding security hashes and other
explicitly documented nondeterministic metadata.

Suggested command:

npm run seed -- --profile=dev --seed=42

Also support a documented --as-of parameter.

Use the selected reference date when generating
historical quotations and trade timelines.

### 10.1 Data Profiles

Development:

- Users: 10
- Counterparties: 20
- Instruments: 100
- Portfolios: 25
- Trades: 1000
- Historical quotes: 10000
- Audit logs: 5000

Realistic:

- Users: 100
- Counterparties: 100
- Instruments: 1000
- Portfolios: 250
- Trades: 100000
- Historical quotes: 1000000
- Audit logs: 250000

Stress:

- Users: 500
- Counterparties: 500
- Instruments: 5000
- Portfolios: 1000
- Trades: 1000000
- Historical quotes: 10000000
- Audit logs: 2500000

These counts exclude auxiliary tables, market records,
refresh sessions, current quote snapshots and derived
position representations.

### 10.2 Data Integrity

Generate plausible simulated instrument symbols.

Use coherent issue, maturity, quotation and trade dates.

Ensure historical trade execution values correspond to
synthetic quotations available at the simulated trade date.

Portfolio, counterparty and instrument relationships
must remain valid.

Ensure a useful distribution of trade statuses and sides.

Generate historical market movements using a seeded
bounded stochastic process.

Keep generated bid, ask and mid values internally consistent.

Include instruments from all agreed instrument types
and useful active and matured examples.

Initial financial activity must focus on Mexico.

Use fictional names and reserved example email domains.

### 10.3 Operational Requirements

Generate records in configurable batches.

Avoid excessive memory consumption.

Use efficient bulk database insertion strategies.

Provide progress reporting and final per-entity counts.

Do not seed large datasets on every application startup.

Do not silently overwrite existing financial data.

Running against populated data must either safely detect
the existing seed state or require an explicit reset.

Destructive resets require explicit authorization and
environment safeguards.

Never automatically execute the stress profile.

Validate the development profile first.

The realistic profile must be supported and measured.
Its actual execution is subject to available local resources
and owner approval during the independent audit.

## 11. Real-Time Market Simulator

Implement a controlled synthetic market event generator.

The simulator must be stopped by default.

Required capabilities:

- Start and stop simulation.
- Configure tick interval.
- Configure number of instruments updated per tick.
- Generate bounded quotation movements.
- Persist historical quotations.
- Maintain current quote snapshots.
- Emit real-time quote updates.
- Report simulator status and event counts.

Suggested default tick interval:

1000 milliseconds.

Allow bounded intervals between 250 and 5000 milliseconds.

Use manageable event batches.

Avoid broadcasting the complete quote database.

Stop background tasks cleanly during application shutdown.

### 11.1 WebSocket Contract

Use Socket.IO with a documented market namespace.

Suggested namespace:

/market

Authenticate connections using an access token supplied
through Socket.IO handshake authentication.

Do not transmit access tokens in URL query parameters.

Support authorized instrument subscriptions.

Client events:

- quotes.subscribe
- quotes.unsubscribe

Server events:

- quotes.updated
- simulator.status
- market.error

Example update event:

{
  "streamId": "simulator-instance-id",
  "sequence": 125,
  "emittedAt": "2026-12-19T18:00:00Z",
  "quotes": [
    {
      "instrumentId": "instrument-uuid",
      "symbol": "MXN-IRS-5Y",
      "quoteType": "RATE_PERCENT",
      "bid": "7.240000",
      "ask": "7.260000",
      "mid": "7.250000",
      "changeBps": "1.00",
      "quotedAt": "2026-12-19T18:00:00Z"
    }
  ]
}

Document event ordering and reconnection behavior.

Sequence numbers must be interpretable within a stream.

Clients must be able to restore current market state
through REST after disconnecting or detecting a gap.

Expire or disconnect sessions according to the
documented access token policy.

### 11.2 Failure Simulation

Provide development-only controlled simulation of:

- API latency
- Temporary quote service failures
- Socket disconnection or interruption

Restrict failure controls to ADMIN.

Scope artificial failures to explicitly documented
simulation endpoints or event streams.

Do not deliberately disable authentication or health checks.

Do not enable these controls in production-like environments.

## 12. Performance and Database Indexing

Optimize the database for:

- Instrument catalog search
- Latest quotations
- Time-based quotation history
- Trade filtering by portfolio and date
- Trade filtering by market, instrument and status
- Audit history
- Position and portfolio aggregates

Expected indexes include appropriate combinations of:

- Instrument and quotation timestamp
- Portfolio and trade date
- Instrument and trade date
- Trade status and date
- Audit entity and event timestamp
- Audit actor and event timestamp

Choose actual indexes according to implemented queries.

Use server-side aggregation where appropriate.

Do not process entire large tables in JavaScript memory.

Prevent avoidable N+1 query patterns.

Provide a reproducible performance script measuring:

- Market watch query
- Paginated trades query
- Filtered trades query
- Historical quotations query
- Portfolio positions query
- Dashboard summary query

Report:

- Dataset profile
- Actual database record counts
- Query sample count
- Median observed latency
- p95 observed latency
- Errors
- Relevant resource observations

Use warm-up requests and document the test methodology.

Provide representative EXPLAIN ANALYZE evidence
for important database queries where practical.

Performance targets are educational objectives, not
guaranteed service-level agreements.

Do not invent performance results.

## 13. Docker Infrastructure

Provide:

- Dockerfile
- .dockerignore
- Docker Compose configuration
- Persistent PostgreSQL volume
- Health checks
- Reproducible dependency installation
- Documented database initialization and migrations
- Graceful application shutdown

Use a Node.js 22.19.0 application image.

Use a PostgreSQL 16 database image.

Verify availability of the selected image tags.

Docker Compose must define at least:

- api
- postgres

Provide an isolated test database and test execution
mechanism.

Development and test databases must not share destructive
migration or reset targets.

Do not bind PostgreSQL publicly to the host by default.

Publish the development API on loopback port 3100.

Use configurable port bindings.

Do not use fixed globally conflicting container names.

Keep containers and volumes scoped to this Compose project.

Use a production build stage and a non-root application
runtime where practical.

Provide a lightweight development workflow suitable for
approximately 8 GB RAM and 4 logical processors.

## 14. Automated Testing

Use Jest and Supertest.

Support independent unit and end-to-end test execution.

Use isolated PostgreSQL integration and test data.

### 14.1 Unit Test Coverage

Include meaningful tests for:

- Basis point calculations
- Decimal financial calculations
- Trade validation
- Trade state transitions
- Position aggregation
- Simplified risk calculations
- Quote generation
- Authorization policies

### 14.2 Integration and End-to-End Coverage

Verify:

- Health and readiness
- Successful login
- Invalid login
- Access token authorization
- Refresh token rotation
- Logout and session revocation
- Role-based access
- Portfolio ownership restrictions
- Instrument and quotation queries
- Pagination, filtering and sorting
- Valid trade creation
- Invalid or unsupported trade rejection
- Idempotency
- Trade confirmation
- Trade cancellation
- Invalid state transitions
- Concurrent confirmation protection
- Position effects of confirmed trades
- Audit record creation
- Simulator control permissions
- Authenticated WebSocket subscriptions
- Quote event delivery
- Data generation integrity

Use deterministic fixtures where practical.

Do not rely on external financial APIs.

### 14.3 Test Safety

Tests must never truncate or reset the development
database.

Fail safely when test database configuration is invalid.

Do not execute destructive operations against ambiguous
database connection targets.

Do not remove failing tests merely to obtain a green result.

## 15. Operational Scripts

Provide documented npm scripts for:

- Development server
- Production build
- Production start
- Lint
- Type checking
- Unit tests
- End-to-end tests
- Database migrations
- Prisma generation
- Synthetic data seed
- API smoke tests
- Performance tests

Prefer conventional script names.

Suggested commands:

npm run start:dev
npm run build
npm run start:prod
npm run lint
npm run typecheck
npm run test:unit
npm run test:e2e
npm run db:migrate
npm run db:generate
npm run seed
npm run smoke
npm run perf

Provide exact Docker-based equivalents in README.md.

Smoke tests must support the running local API.

Performance scripts must report actual measured results.

Do not require global framework or ORM installations.

## 16. Continuous Integration

Provide a GitHub Actions workflow.

The workflow must use Node.js 22.19.0.

Validate reproducibility using npm ci.

Execute:

- Prisma client generation
- Lint
- Type checking
- Unit tests
- Isolated PostgreSQL integration and end-to-end tests
- Production build

Use ephemeral CI database services and test credentials.

Do not require real financial service credentials.

Do not run the realistic or stress data profiles in
every CI execution.

Do not deploy the application automatically.

## 17. Documentation Deliverables

Required files:

README.md
docs/ARCHITECTURE.md
docs/BUSINESS_DOMAIN.md
docs/DATA_MODEL.md
docs/API_REFERENCE.md
docs/MARKET_SIMULATOR.md
docs/TESTING.md
docs/SECURITY.md
docs/IMPLEMENTATION_REPORT.md

README.md must include:

- Project purpose
- Educational disclaimer
- Technology stack and exact resolved versions
- Prerequisites
- Environment setup
- Docker startup
- Database migration commands
- Seed commands and data profiles
- Demo user configuration
- API and Swagger URLs
- WebSocket connection example
- Testing commands
- Simulator controls
- Performance measurement commands
- Shutdown and restart procedures
- Known limitations

BUSINESS_DOMAIN.md must explain:

- Emerging Markets Rates
- Interest rates
- CETES
- Government bonds
- Interest rate swaps
- Futures
- Forwards
- Options
- Basis points
- Notional
- Maturity
- Bid and ask
- Portfolio
- Counterparty
- Positions
- Exposure
- Unrealized P&L
- Simplified rate sensitivity

Include a Spanish glossary for the owner's learning.

Clearly distinguish implemented behavior from real-world
financial processes and unsupported features.

DATA_MODEL.md must include a readable entity relationship
diagram and describe financial precision choices.

API_REFERENCE.md must document representative request
and response examples for frontend consumption.

MARKET_SIMULATOR.md must explain event contracts,
subscriptions, controls and reconnection behavior.

IMPLEMENTATION_REPORT.md must record actual completed work,
commands, tests, failures, corrections and remaining limits.

## 18. Acceptance Criteria

The implementation must satisfy the following criteria.

AC-01:
The application builds using Node.js 22.19.0.

AC-02:
Docker Compose configuration is valid and reproducible.

AC-03:
The API and PostgreSQL services start successfully.

AC-04:
Health and readiness endpoints respond correctly.

AC-05:
Database migrations create the complete required schema.

AC-06:
Development seed generation produces the expected counts.

AC-07:
Data persists after normal container restart.

AC-08:
Authentication, token rotation and logout work correctly.

AC-09:
All three user roles are enforced on the server.

AC-10:
Portfolio ownership restrictions are enforced.

AC-11:
Market, instrument and quotation queries function.

AC-12:
List endpoints provide bounded pagination, filters and
stable sorting.

AC-13:
Supported simulated trades can be created and confirmed.

AC-14:
Invalid trades and state transitions are rejected.

AC-15:
Trade idempotency and concurrency protections function.

AC-16:
Confirmed trades are reflected consistently in positions,
risk and dashboard data.

AC-17:
Relevant financial operations create audit records.

AC-18:
Historical and current quotation data remain consistent.

AC-19:
The market simulator starts, stops and updates quotations.

AC-20:
Authorized WebSocket subscribers receive quote events.

AC-21:
Development-only failure controls are safely restricted.

AC-22:
Realistic and stress generation profiles are implemented
without automatic stress execution.

AC-23:
Performance measurement scripts are reproducible.

AC-24:
Unit and end-to-end tests pass, or genuine blockers are
documented without claiming successful completion.

AC-25:
Lint, type checking and production build pass.

AC-26:
OpenAPI documents the implemented REST contracts.

AC-27:
GitHub Actions workflow is configured for validation.

AC-28:
Technical and financial documentation is complete.

AC-29:
No real secrets or confidential information are committed.

AC-30:
The implementation report accurately describes actual
validation results and remaining limitations.

Final owner acceptance is a separate independent audit.

## 19. Out of Scope

Do not implement:

- Real trading execution
- Real money transfers
- Banking account integration
- Live financial exchange integrations
- Professional derivatives valuation
- Regulatory compliance engines
- Regulatory VaR models
- Full settlement and accounting engines
- Currency conversion
- Blockchain
- Backend microservices
- Kafka
- RabbitMQ
- Kubernetes
- Cloud infrastructure
- Frontend applications

Preserve the educational scope.

Do not introduce unnecessary external services.

## 20. Implementation Strategy

When the owner authorizes construction:

1. Read AGENTS.md and this blueprint completely.
2. Inspect the local repository.
3. Verify runtime and dependency compatibility.
4. Plan the implementation internally.
5. Scaffold the NestJS and TypeScript application.
6. Implement database schema and migrations.
7. Implement authentication and authorization.
8. Implement market and instrument modules.
9. Implement quotation and portfolio modules.
10. Implement trading rules and state transitions.
11. Implement positions, risk and dashboard queries.
12. Implement audit logging.
13. Implement deterministic synthetic data generation.
14. Implement the real-time market simulator.
15. Implement Docker infrastructure.
16. Implement automated tests.
17. Configure GitHub Actions.
18. Execute available validation commands.
19. Resolve observed implementation failures.
20. Complete documentation and the implementation report.

Implement autonomously within the approved scope.

Respect AGENTS.md execution boundaries.

Do not modify unrelated repositories.

Do not perform unauthorized publication or destructive
operations.

If permissions prevent any validation, report the exact
blocked command and the remaining validation requirement.

Do not claim that blocked checks passed.

## 21. Final Objective

Deliver a locally reproducible, documented and thoroughly
tested synthetic financial backend.

The application must provide a reliable foundation for a
frontend laboratory involving:

- React
- TypeScript
- Docker
- Webpack
- Module Federation
- Microfrontends
- Authentication
- Server state
- Shared client state
- Real-time data
- Virtualized tables
- Large datasets
- Filtering and pagination
- Dashboard analytics
- Frontend performance

The frontend will be developed separately.

Backend delivery must prioritize reliability, maintainability,
educational clarity and efficient implementation.

END OF BLUEPRINT v1.0
