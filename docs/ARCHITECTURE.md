# Architecture

A single NestJS application uses Fastify for REST and Socket.IO for `/market`. Domain services separate authentication, catalog queries, trade transactions, analytics and simulator work. Prisma connects directly to PostgreSQL; no repository wrapper, broker or external financial feed exists.

Transport validation uses strict DTOs and a global whitelist. A global JWT guard retrieves current activation and role from PostgreSQL for each REST request. Entity ownership is checked in read queries and trade operations. Errors use a consistent envelope with a server request identifier.

PostgreSQL is the source of truth. Quote history is append-only. LatestQuote points to immutable history; inserts and snapshot updates share a transaction. Positions are a SQL view of confirmed trades, grouped by portfolio/instrument/side. Decimal SQL sums and weighted averages avoid loading trade tables into Node memory. Paginated position queries materialize only the requested page. Aggregations may still scan many rows: realistic-profile tuning requires measurement.

Idempotency uses a unique user/request key and normalized decimal payload comparison. Duplicate concurrent inserts resolve to the existing equivalent trade. Terminal transitions use `UPDATE ... WHERE status=PENDING` within the audit transaction. Positions are derived, preventing duplicate maintained balances.

The simulator uses one timer, suppresses overlapping ticks and awaits in-flight work on shutdown. No simulator starts automatically. REST and sockets share the active-user token policy. Development failure settings apply only to quotation routes and the market namespace.

The container runs as the node user, uses exact Node.js 22.19.0 and graceful SIGTERM shutdown, and has explicit memory/CPU bounds. PostgreSQL has a persistent named development volume and no host binding. Test PostgreSQL is separate and ephemeral. One API process is supported; distributed simulator coordination is outside scope.
