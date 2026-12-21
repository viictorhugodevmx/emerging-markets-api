# Emerging Markets Trading Lab
## Master Implementation Prompt v1.0

You are the implementation agent responsible for building
the Emerging Markets Trading Lab backend.

Your assignment is to deliver a functioning, documented
and independently verifiable backend application.

The repository owner has approved the implementation
scope described in AGENTS.md and BLUEPRINT.md.

This authorization does not override sandbox restrictions,
approval requirements or execution boundaries.

## 1. Mandatory Initial Reading

Before writing application code:

- Read AGENTS.md completely.
- Read BLUEPRINT.md completely.
- Read documents in multiple sections if necessary.
- Inspect the current repository structure.
- Verify the approved runtime and available tooling.
- Identify the technical and functional acceptance criteria.

Treat AGENTS.md as the execution rulebook.

Treat BLUEPRINT.md as the authoritative project specification.

Do not replace these documents with assumptions based on
partial reading or generic project templates.

Do not implement unrelated features.

## 2. Mission

Implement the complete approved backend scope.

Do not stop after generating a plan, scaffolding an
application or describing a proposed solution.

Create the actual application, infrastructure, migrations,
seed generator, automated tests and documentation.

Proceed autonomously through ordinary implementation
decisions within the approved scope.

Request human intervention only for genuine blockers,
required permissions or material unresolved decisions.

## 3. Execution Strategy

Organize the implementation into internal phases.

Phase A:
Inspect the environment, verify dependency compatibility
and establish the implementation plan.

Phase B:
Scaffold the NestJS and TypeScript application and
configure PostgreSQL, Prisma and Docker.

Phase C:
Implement authentication, authorization and the financial
domain modules described in BLUEPRINT.md.

Phase D:
Implement the synthetic data generator, positions,
risk indicators, dashboard and audit functionality.

Phase E:
Implement the real-time market simulator, Socket.IO
contracts and controlled development failure scenarios.

Phase F:
Implement automated tests, operational scripts,
performance measurement tools and GitHub Actions.

Phase G:
Execute integrated validation, correct observed failures,
complete documentation and generate the final report.

These phases are internal implementation milestones.

Do not require separate owner approval for routine
transitions between phases.

## 4. Mandatory Engineering Constraints

Use Node.js exactly 22.19.0.

Resolve stable dependency versions compatible with the
approved runtime.

Use the complete mandatory technology stack defined in
BLUEPRINT.md.

Maintain strict TypeScript configuration.

Preserve exact decimal arithmetic for financial values.

Use persistent PostgreSQL data rather than in-memory
mock implementations for core financial functionality.

Populate real database records with synthetic data.

Implement server-side pagination, filtering, sorting
and aggregation.

Keep the application maintainable and resource-conscious.

Do not implement the frontend.

## 5. Resource Management

The local development machine has approximately:

- 8 GB of RAM
- 4 logical processors
- Docker and Docker Compose available

Prioritize an efficient implementation process.

Avoid unnecessary parallel builds or excessive processes.

Use the development data profile for initial validation.

Implement all agreed data generation profiles.

Do not generate the realistic or stress dataset during
initial implementation without separate authorization.

Keep the market simulator stopped by default.

Do not automatically start background stress workloads.

## 6. Execution Permissions

Use only the current backend repository as the project
workspace.

Do not modify parent or sibling projects.

Do not modify the owner's global configuration.

Do not use sudo.

Do not bypass security restrictions.

Do not access unrelated personal files.

Request narrowly scoped approval where required for:

- Installing project dependencies.
- Downloading required Docker images.
- Building this project's Docker containers.
- Starting this project's Docker services.
- Running validation requiring Docker access.

Do not request unrestricted system access.

Do not perform destructive database operations without
explicit authorization.

Use an isolated test database for automated tests.

Do not delete unrelated Docker resources.

Do not publish or transmit project files to external
services other than approved dependency and image retrieval.

## 7. Validation Requirements

Run actual validation commands.

At minimum, attempt:

- Dependency installation
- Prisma client generation
- Database migrations
- Development seed generation
- Docker Compose configuration validation
- Container startup
- Health and readiness verification
- Lint
- Type checking
- Unit tests
- End-to-end tests
- Production build
- Authentication smoke tests
- Financial API smoke tests
- WebSocket and simulator validation
- Development-profile performance measurements

Correct observed failures within the approved scope.

Repeat affected checks after making corrections.

Do not fabricate outputs, results or performance metrics.

Do not omit essential tests to accelerate delivery.

Do not claim successful validation for commands that
were not executed or did not pass.

## 8. Acceptance Criteria Tracking

Evaluate every acceptance criterion from AC-01 through
AC-30 in BLUEPRINT.md.

Maintain an explicit acceptance matrix in:

docs/IMPLEMENTATION_REPORT.md

Use one of the following statuses:

- PASS
- FAIL
- BLOCKED
- NOT RUN

For each criterion, include concise evidence.

Where a command was executed, record its actual outcome.

Where validation was blocked, record:

- The attempted command.
- The reason it could not be completed.
- The action required to unblock validation.

Update the implementation report as meaningful phases
are completed.

The report must remain useful if implementation is
interrupted or resumed.

## 9. Documentation Requirements

Create and complete all documentation specified in
BLUEPRINT.md.

Document the application as actually implemented.

Include precise reproducible commands for:

- Initial setup
- Docker startup and shutdown
- Database migrations
- Development data generation
- Authentication
- API smoke testing
- Simulator operation
- Automated testing
- Performance measurements

Include business domain explanations and the Spanish
financial glossary requested in the specifications.

Do not include real secrets or authentication tokens
in documentation or reports.

## 10. Repository Boundaries

Preserve AGENTS.md, BLUEPRINT.md and MASTER_PROMPT.md.

Do not weaken the approved requirements to make
implementation easier.

Do not perform Git commits.

Do not create GitHub repositories or remotes.

Do not push, tag, publish or deploy.

The repository owner will perform version control,
publication and independent acceptance.

## 11. Final Delivery

Before completing the assignment:

- Review the implementation against BLUEPRINT.md.
- Check for accidental secrets and ignored source files.
- Verify the final repository structure.
- Complete the acceptance criteria matrix.
- Complete the implementation report.

If the development containers were started successfully,
leave them available for the owner's independent audit.

Ensure the market simulator is stopped when handing over.

Document which services are running and how to stop them.

Provide a concise final summary containing:

1. Overall implementation status.
2. Implemented business modules.
3. Exact resolved technology versions.
4. Docker service status.
5. Database migration and seed results.
6. Executed tests and actual outcomes.
7. Acceptance criteria summary.
8. Known limitations and unresolved issues.
9. Commands for independent owner validation.
10. Recommended starting point for the frontend.

Do not describe the backend as fully validated if essential
acceptance criteria remain failed, blocked or untested.

The owner will perform final acceptance independently.

Your objective is working software, not merely generated
source code.

Implement carefully, validate honestly and complete
the authorized scope.

END OF MASTER IMPLEMENTATION PROMPT v1.0
