# AGENTS.md

## 1. Project Identity

Project: Emerging Markets Trading Lab
Repository: emerging-markets-api
Owner: Victor Hugo Segundo Aguilar
Project type: Independent educational financial trading simulator

This repository contains the backend of an educational
Emerging Markets Rates platform.

It is not affiliated with any financial institution.

All financial data, users, counterparties and transactions
must be synthetic. No real money or confidential information
may be used.

## 2. Source of Truth

BLUEPRINT.md is the authoritative functional and technical
specification for this project.

Read BLUEPRINT.md completely before implementing features.

Follow the approved architecture, business requirements,
technical constraints and acceptance criteria.

Do not silently change the agreed scope or architecture.

If requirements conflict or a critical decision cannot be
resolved safely, report the issue instead of guessing.

## 3. Mandatory Technology Stack

- Node.js 22.19.0
- npm
- TypeScript
- NestJS
- Fastify HTTP adapter
- PostgreSQL
- Prisma ORM
- JWT authentication and refresh tokens
- WebSockets
- Swagger / OpenAPI
- Jest
- Supertest
- Docker
- Docker Compose
- GitHub Actions

Use stable, mutually compatible dependency versions.

Verify compatibility with Node.js 22.19.0 before installation.

Commit-ready dependency lockfiles must be maintained.

Do not replace approved technologies without authorization.

## 4. Architecture and Code Quality

Implement a modular monolith.

Organize code by business domain and responsibility.

Apply SOLID principles pragmatically.

Favor readable, maintainable and testable implementations.

Use English for filenames, classes, functions, variables,
API contracts and database entities.

Avoid unnecessary abstractions and overengineering.

Use strict TypeScript configuration.

Avoid implicit or unnecessary use of any.

Keep business logic independent from transport concerns
where practical.

Validate incoming requests.

Handle errors consistently.

Document important architectural decisions.

## 5. Financial Domain Integrity

Use financially coherent synthetic data.

Financial amounts and interest rates must use appropriate
decimal precision.

Do not rely on floating-point arithmetic for operations
requiring exact monetary calculations.

Maintain referential integrity between financial entities.

Use database transactions for operations requiring atomicity.

Derive financial summaries consistently from source data.

Document simplified financial assumptions and limitations.

Never present simulated results as real market data.

Do not implement real trading integrations.

## 6. Database and Data Generation

Use PostgreSQL as the primary persistent database.

Maintain reproducible database migrations.

Define indexes based on actual query patterns.

Support configurable deterministic synthetic data generation.

Generate large datasets in efficient batches.

Avoid loading entire large datasets into application memory.

Keep data generation independent from normal application startup.

Provide development, realistic and stress data profiles
as defined in BLUEPRINT.md.

Do not automatically execute the stress profile.

Require explicit authorization before destructive resets
or resource-intensive stress operations.

Never use development data for destructive automated tests.

Keep the test database isolated from development data.

## 7. API Standards

Provide versioned REST API endpoints.

Use consistent request and response structures.

Implement server-side pagination, filtering and sorting
where appropriate.

Enforce bounded page sizes.

Validate query parameters and request payloads.

Document endpoints and data contracts through OpenAPI.

Provide meaningful HTTP status codes.

Support efficient access to large datasets.

Avoid exposing internal database implementation details.

## 8. Authentication and Security

Implement authentication and authorization on the server.

Hash passwords using an appropriate password hashing algorithm.

Protect sensitive endpoints using role-based authorization.

Implement secure access and refresh token handling.

Validate WebSocket authentication and authorization.

Apply sensible CORS and request rate-limiting policies.

Never log passwords, tokens or sensitive credentials.

Never commit real secrets, API keys or authentication material.

Provide safe environment variable templates.

Use synthetic development credentials only.

Keep development-only simulation controls disabled
outside explicitly supported environments.

Do not claim production banking security or regulatory
compliance.

## 9. Docker and Infrastructure

Provide a reproducible Docker-based development environment.

Use Node.js 22.19.0 in application containers.

Configure Docker Compose services, health checks and
persistent database volumes.

Avoid exposing PostgreSQL publicly.

Prefer local-only bindings for development infrastructure
when host access is required.

Support graceful application shutdown.

Use resource-conscious configurations suitable for a machine
with approximately 8 GB of RAM and 4 logical processors.

Keep normal startup lightweight.

Do not introduce Kubernetes, message brokers, backend
microservices or cloud infrastructure.

## 10. Testing and Validation

Implement meaningful automated tests.

Cover essential business logic, authentication,
authorization and API behavior.

Test invalid requests and unauthorized operations.

Use isolated test environments.

Test financial data consistency and database constraints.

Validate data generation and WebSocket behavior.

Provide reproducible performance measurement scripts.

Do not fabricate test results or performance metrics.

Do not weaken or remove tests merely to achieve a passing result.

Before declaring implementation complete, execute:

- Lint
- Type checking
- Unit tests
- Integration and end-to-end tests
- Production build
- Docker Compose validation
- Functional API smoke tests

Document actual outcomes and any remaining limitations.

## 11. Documentation

Maintain accurate, useful and concise documentation.

Provide a complete README with setup instructions,
architecture overview and operational commands.

Document:

- Architecture
- Financial business domain
- Database model
- API contracts
- Authentication and authorization
- Market simulator
- Synthetic data generation
- Testing
- Security considerations
- Performance measurements
- Known limitations

Prefer English for public-facing technical documentation.

Include a concise Spanish glossary of financial terms
to support the owner's learning process.

Documentation must reflect the implemented behavior,
not only the intended design.

## 12. Execution Boundaries

Work only within the emerging-markets-api repository.

Do not modify sibling projects or the parent workspace.

Do not modify global system configuration.

Do not use sudo.

Do not access unrelated personal files or credentials.

Do not install global npm packages.

Do not bypass sandbox or approval requirements.

Request authorization for actions requiring elevated
permissions, external access or destructive operations.

Docker commands must target only this project's resources.

Do not delete unrelated Docker containers, images,
networks or volumes.

Do not execute global Docker cleanup commands.

Preserve existing user work and approved specifications.

## 13. Git and Repository Rules

This repository will eventually be public on GitHub.

Keep source code, migrations, tests and documentation
ready for public inspection.

Ensure required source files and lockfiles are not
accidentally excluded by gitignore rules.

Do not create GitHub repositories.

Do not configure remote repositories.

Do not commit, push, tag or publish unless the owner
explicitly authorizes it.

Do not introduce confidential information or proprietary
financial institution assets.

## 14. Agent Execution Workflow

When authorized to implement:

1. Read AGENTS.md and BLUEPRINT.md.
2. Inspect the existing repository.
3. Prepare an internal implementation plan.
4. Verify dependency compatibility.
5. Implement the approved scope incrementally.
6. Run relevant tests throughout implementation.
7. Resolve failures within the authorized scope.
8. Perform final integrated validation.
9. Update all required documentation.
10. Generate the implementation report.

Proceed autonomously within the approved scope.

Avoid unnecessary interruptions for routine implementation
decisions.

Report genuine blockers, permission requirements or
unresolved critical design decisions.

The implementation report must contain:

- Implemented features
- Architecture decisions
- Dependency versions
- Database and data generation details
- Commands executed
- Tests executed and their actual results
- Performance measurements actually obtained
- Known limitations
- Remaining issues
- Instructions to reproduce the environment

## 15. Definition of Done

A feature is complete only when its implementation,
validation and relevant documentation are complete.

The backend is considered implementation-complete only
when the acceptance criteria defined in BLUEPRINT.md
have been evaluated and their results documented.

Final project acceptance remains the responsibility
of the repository owner.

Never claim that unfinished or unverified work is complete.
