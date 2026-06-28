# Architecture Decision Log

A running log of architectural choices and *why*. Newest phase at the bottom.
Keep entries short; the goal is that a solo maintainer can reconstruct the reasoning
months later.

---

## Phase 0 — Scaffold & Foundations

### ADR-0001: Two-layer audit immutability (app + database trigger)
**Decision.** Every controlled change writes an append-only `AuditEntry` through one
helper (`src/lib/audit.ts`). On top of the app-layer discipline, a Postgres trigger
(`forbid_auditentry_mutation`) raises on any `UPDATE` or `DELETE` of the table.
**Why.** AS9100 treats records as evidence; a trail that the app *intends* to keep
immutable but the database *allows* to be edited is not trustworthy. The trigger means
a bug, a manual `psql` session, or a compromised app role still cannot rewrite history.
Verified: the trigger blocks mutation even for the table owner, and an invariant test
(`tests/audit-immutability.test.ts`) asserts it.
**Trade-off.** Legitimate corrections are made by appending a new compensating entry,
never by editing — which matches quality-record practice anyway.

### ADR-0002: One `writeAudit()` primitive, transaction-aware
**Decision.** All audited writes go through `writeAudit({ actorId, entity, entityId,
action, before, after, reason, tx })`. It accepts a transaction client so the business
change and its audit row commit atomically.
**Why.** A single choke point keeps the trail consistent and makes it impossible to
"forget" to audit in one code path. Atomicity prevents a committed change with a
missing (or a dangling) audit row.

### ADR-0003: RBAC enforced server-side from commit one
**Decision.** A `Role` enum (`OPERATOR | INSPECTOR | MANUFACTURING_ENGINEER |
QUALITY_MANAGER | ADMIN`) lives on `User` in the first migration. Authorization is via
`requireUser()` / `requireRole()` in `src/lib/rbac.ts`, called inside server
actions/pages — middleware only does a coarse authenticated/anonymous redirect.
**Why.** Hiding UI is not access control. The authoritative check must run on the
server next to the data. Roles in the schema from day one avoids a painful retrofit.

### ADR-0004: Auth.js (NextAuth v5), Credentials provider, JWT sessions
**Decision.** Credentials provider with a JWT session strategy; no database-session
adapter.
**Why.** This is a local/air-gappable system, so an in-house email+password login is
the right primitive (no third-party IdP dependency). The Credentials provider does not
support the database-session strategy cleanly in NextAuth v5, so JWT is the supported
path. The user `id` and `role` are carried in the token via the `jwt`/`session`
callbacks so authorization needs no extra DB round-trip.
**Note.** The npm advisory on next-auth (`GHSA-5jpx-9hw9-2fx4`) concerns the **Email**
provider's misdelivery behavior. We do not use the Email provider, so it does not
apply; we will track upstream for a patched beta regardless.

### ADR-0005: Split auth config (edge-safe vs. full) for the middleware
**Decision.** `auth.config.ts` holds the edge-safe config (session strategy, callbacks,
the `authorized` route-protection callback) with **no** Prisma/argon2 imports.
`auth.ts` extends it with the DB-backed Credentials `authorize`. Middleware imports
only `auth.config.ts`.
**Why.** Next.js middleware runs in the Edge runtime, where Prisma and the native
argon2 module cannot load. Importing the full auth instance into middleware crashes it
(observed as a 500 on protected routes). The split is the standard NextAuth v5 pattern
and keeps the edge bundle clean. Note: `src/middleware.ts` must live **inside** `src/`
when using a `src/` directory, or Next.js silently ignores it.

### ADR-0006: argon2 for password hashing
**Decision.** Use `argon2` (argon2id) rather than bcrypt.
**Why.** Memory-hard, current best-practice KDF; the npm package ships prebuilt
binaries for common platforms (no compiler needed here). bcryptjs remains a pure-JS
fallback if a target platform lacks a prebuild.

### ADR-0007: First-run open registration, then closed
**Decision.** `/register` creates an **Admin** only while zero users exist; afterwards
it is closed and accounts are created by an admin.
**Why.** A fresh install must be reachable without hand-seeding, but an open signup form
on a controlled manufacturing system is unacceptable. The bootstrap admin's creation is
the one legitimately self-attributed audit `CREATE`.

### ADR-0008: Offline Prisma engine provisioning
**Decision.** Support pointing Prisma at manually-provisioned engine binaries via
`PRISMA_QUERY_ENGINE_LIBRARY` / `PRISMA_SCHEMA_ENGINE_BINARY`.
**Why.** Prisma's automatic engine download can fail behind restrictive egress (and
will be unavailable in a true air-gapped deployment). The binaries can be fetched once
and committed to an internal mirror; the env-var override makes installs reproducible
offline. Documented in README.

### Deferred to later phases (intentionally)
- Fuller password policy (complexity/rotation/breach checks) — Phase 5.
- Admin account-management UI — alongside Phase 1+.
- Playwright e2e — later phase per the build plan.
- Scoping audit-detail visibility by role — when sensitive fields exist.
