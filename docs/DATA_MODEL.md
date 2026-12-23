# Data model

```mermaid
erDiagram
 User ||--o{ RefreshSession : authenticates
 User ||--o{ Portfolio : owns
 User ||--o{ Trade : creates
 User ||--o{ AuditLog : acts
 Market ||--o{ Instrument : contains
 Instrument ||--o{ Quote : history
 Instrument ||--o| LatestQuote : snapshot
 Quote ||--o| LatestQuote : current
 Quote ||--o{ Trade : executes
 Counterparty ||--o{ Trade : participates
 Portfolio ||--o{ Trade : contains
 Instrument ||--o{ Trade : references
```

UUID identifiers, UTC timestamptz fields and foreign keys are defined in `prisma/schema.prisma`. Monetary notionals use NUMERIC(24,2); prices NUMERIC(20,6); rates NUMERIC(12,6). Prisma Decimal and PostgreSQL numeric calculations preserve exact arithmetic. JSON serializes decimals as strings.

Unique keys cover normalized user email, market country, instrument symbol, portfolio/counterparty codes, trade reference, actor/client request pair and instrument/quote timestamp. LatestQuote has one row per instrument and references history. SQL constraints enforce quote ordering, positive notional, execution units and maturity after issue. Triggers prevent modifying historical quotes and ensure snapshots reference the latest matching instrument quote.

The PositionView is not a Prisma table: it derives weighted execution, signed value, unrealized P&L, +1 bp sensitivity and maturity status from confirmed trades. Indexes support portfolio/date, instrument/date, status/date, counterparty/date, quote instrument/time and audit actor/entity/time queries. See the migration SQL for all physical constraints and view definitions.

Database credentials are private runtime configuration. No destructive reset script exists. Schema deployment uses `prisma migrate deploy`; avoid `db push` against persisted environments because it does not reproduce custom SQL views or triggers.
