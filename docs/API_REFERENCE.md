# REST API

Base `/api/v1`. Swagger `/docs` and `/docs-json` are enabled in development/test. Bearer access token required except health, login, refresh and logout. Full route inventory is generated from controllers; DTO validation rejects extra payload/query properties.

Responses: `{ "data": resource }`; lists add `meta: {page,pageSize,total,totalPages}`. Errors: `{ "error": { "code":"VALIDATION_ERROR", "message":"Bad Request Exception", "details":{}, "requestId":"server-id" } }`. Regular maximum pageSize 100, history 500, default 25. Page starts at 1. Deterministic id tie-breaker. Default list sort is createdAt descending; trades use tradeDate, history quotedAt. Allowed sort fields are checked by endpoint; instrument lists also accept symbol and maturityDate.

`POST /auth/login` body `{ "email":"trader@em-lab.example", "password":"configured-locally" }` returns `{ "data": { "accessToken":"...", "expiresIn":900, "user": { "id":"...", "email":"...", "role":"TRADER" } } }` and an HttpOnly refresh cookie. `/auth/refresh` rotates the cookie; `/auth/logout` revokes its session. Both use POST with credentials, without a refresh token JSON body. `GET /auth/me` returns safe user properties. Access tokens remain usable until expiry following logout; user deactivation takes effect on REST immediately.

| Routes | Filters and access |
|---|---|
| GET /health, /health/ready | Public; readiness checks PostgreSQL |
| GET /users, /users/:id; PATCH /users/:id | ADMIN; only role/isActive can change |
| GET /markets, /markets/:id | countryCode, currencyCode, isActive, search |
| GET /instruments, /instruments/:id | marketId, instrumentType, currencyCode, isActive, isTradable, maturityFrom/To, search |
| GET /quotes/latest | marketId, instrumentType, instrumentId, search; efficient snapshots |
| GET /instruments/:id/quotes/latest | Single snapshot or null |
| GET /instruments/:id/quotes/history | from/to, page/pageSize, sortOrder; immutable |
| GET /counterparties, /counterparties/:id | countryCode, counterpartyType, riskCategory, isActive, search |
| GET /portfolios, /portfolios/:id | portfolioId, search; TRADER owns only |
| GET /trades, /trades/:id | portfolioId, instrumentId, counterpartyId, marketId, instrumentType, currencyCode, side, status, dateFrom/To, search |
| POST /trades; POST /trades/:id/confirm or /cancel | ADMIN/TRADER, ownership checked |
| GET /positions; /portfolios/:id/positions | portfolioId, instrumentId, instrumentType, currencyCode, marketId, side, OPEN/CLOSED status, search |
| GET /risk/summary; /portfolios/:id/risk | Currency-separated exposure and sensitivity |
| GET /dashboard/summary, /trade-activity, /exposure | Portfolio and market scope; dateFrom/To apply to trade counts/activity/notional |
| GET /audit, /audit/:id | ADMIN; actorId, action, entityType, dateFrom/To |
| GET /simulator/status; POST /start or /stop; PATCH /settings | ADMIN and explicitly enabled development/test only |

Example create trade:

```json
{"portfolioId":"portfolio-uuid","instrumentId":"instrument-uuid","counterpartyId":"counterparty-uuid","side":"BUY","notional":"1000000.00","clientRequestId":"client-generated-key"}
```

The response contains PENDING status, server-selected executionPrice or executionRate, executedQuoteId and a simulated reference. Equivalent retries with the same user/key return the same trade; differing financial payload returns 409. Confirm/cancel terminal retries return 409. Unsupported types, invalid side, currency or maturity return 400; ownership/role violations return 403. Unknown UUID records return 404. DTO failures return 400. Trade creation/transition responses use 201.

Quotes identify `quoteType`, source `SYNTHETIC`, instrument and quotedAt with decimal string bid/mid/ask/yieldPercent. changeBps refers to yield for cash and rate for swaps; seeded snapshots currently use zero as the initial display baseline.

Positions expose stable portfolio:instrument:side id, notional, weighted executions, current quotes, estimatedMarketValue, unrealizedPnl, estimatedRateSensitivity and OPEN/CLOSED status. Risk groups by currency and instrument type and includes counterparty exposure. ANALYST can read financial data but cannot mutate it. No realized or daily P&L is reported.

Representative aggregate response (all amounts stay separated by currency):

```json
{"data":{"byCurrency":[{"currencyCode":"MXN","grossNotional":"1000000.00","netSignedNotional":"1000000.00","estimatedRateSensitivity":"-100.00","unrealizedPnl":"0.00"}],"exposureByInstrumentType":[{"currencyCode":"MXN","instrumentType":"CETES","notional":"1000000.00"}],"exposureByCounterparty":[{"currencyCode":"MXN","counterpartyId":"synthetic-uuid","notional":"1000000.00"}]}}
```

Dashboard summary adds `activeInstruments` and `openPositions` integer counts, `tradeCounts` (`status`, `_count`), `recentTradeActivity` (at most 10 trades), and `totalNotionalByCurrency` (`currencyCode`, `_sum.notional`). `/dashboard/trade-activity` currently returns this full summary envelope. These are illustrative shapes, not measured balances. Risk currency/type groups apply position filters; counterparty exposure currently supports portfolio and market scope. Dashboard date filters apply to trades, while position valuation is a current snapshot.

```json
{"data":{"running":false,"streamId":"process-uuid","sequence":0,"events":0,"errors":0,"settings":{"intervalMs":1000,"instrumentsPerTick":10,"latencyMs":0,"failQuotes":false,"disconnectSockets":false}}}
```

Instrument types: CETES, GOVERNMENT_BOND, INTEREST_RATE_SWAP, RATE_FUTURE, RATE_FORWARD, RATE_OPTION. Sides: BUY, SELL, PAY_FIXED, RECEIVE_FIXED. Trade statuses: PENDING, CONFIRMED, CANCELLED. Boolean list filters use literal `true`/`false` strings. Countries: MX, BR, CO, CL. Currencies: MXN, BRL, COP, CLP. Datetime filters require ISO 8601. No offset is accepted; use page/pageSize. Date filters are inclusive.
