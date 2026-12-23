# Security considerations

Educational local simulator; no claim of production banking or regulatory security. All data must be fictional. No external market integration exists. Private `.env` is ignored and excluded from Docker context. Secrets are required, distinct and at least 32 characters; example placeholders are rejected. Do not use demo users or passwords outside intended local simulation environments.

Passwords use Node scrypt with random 128-bit salt and 512-bit derived key, compared in constant time. JWT access lifetime defaults to 900 seconds; refresh lifetime 604800 seconds, configurable within bounds. Separate secrets, issuer, audience and token kinds prevent token substitution. Refresh JWTs are stored only as SHA-256 digests, atomically consumed on rotation and revoked on logout. Refresh cookie is HttpOnly, SameSite=Strict, path /api/v1/auth, Secure outside development/test. Allowed browser Origin is enforced for session mutations; nonbrowser requests without Origin are allowed. Frontends must use same-site origins for this cookie policy.

Role and activation are read from the database for REST requests; TRADER sees/operates owned portfolios, ANALYST reads only, ADMIN manages users/audit/simulator. User role or activation updates revoke refresh sessions atomically and are audited. Logging does not include credentials; Fastify request logging is disabled. Financial actions and session creation/rotation/revocation generate sanitized audit records.

Logout revokes refresh capability; issued access JWTs expire naturally. WebSockets disconnect at access expiry, authenticate at connection and recheck on subscription. Existing socket event delivery does not immediately observe administrative deactivation; expiration bounds that window. No durable socket replay exists.

Global rate limits and a stricter 10/minute login limit use in-process state keyed by direct peer IP (proxy trust disabled). Reverse proxy deployments need explicit design. Body limit is 32 KiB; DTOs reject extra properties. PostgreSQL has no published port; API binds host loopback under Compose. Development failure controls cannot be enabled in production-like environments.

The exact lockfile should be reviewed with npm audit before external exposure. Remaining dependency findings, if any, are recorded in the implementation report. Tests, source and development tooling are included in the local runtime image for audit convenience; optimize a deployment image separately before any future production use.
