# ForgeLine

A clean-room, self-hostable **ERP/MES for a small aerospace precision-welding shop**.
Built around the shop's real workflow — work orders, travelers, shop-floor execution,
and quality/nonconformance — with AS9100 Rev D and NADCAP AC7110 record-integrity
practices baked into the data layer.

> **Compliance note:** ForgeLine is a *tool*. It is designed to **support** an
> AS9100/NADCAP quality system, not to certify anything. Regulatory compliance is
> the operator's responsibility. **Use only synthetic/sample data** in development —
> never paste real ITAR/CMMC-controlled drawings, specs, or technical data into this
> environment.

## Status

**Phase 0 — Scaffold & Foundations (complete).**
Authentication, role-based access control, and the immutable audit trail are live.
Engineering records, shop-floor execution, quality, and dashboards arrive in later
phases (see the build plan). The app is kept runnable after every phase.

## Architecture at a glance

| Concern        | Choice                                                    |
| -------------- | --------------------------------------------------------- |
| App framework  | Next.js 15 (App Router, TypeScript), server actions       |
| Database       | PostgreSQL via Prisma ORM (migrations + typed client)     |
| Auth           | Auth.js (NextAuth v5), Credentials provider, JWT sessions |
| Passwords      | argon2 (memory-hard hashing)                              |
| Validation     | Zod at every trust boundary                               |
| UI             | Tailwind CSS v4 + a small hand-rolled component set       |
| Tests          | Vitest (Playwright added in a later phase)                |

The system runs entirely on `localhost` against a local Postgres, so it can later be
deployed inside a controlled/air-gapped environment with no third-party SaaS
dependency for core function.

### Load-bearing invariants (enforced, not decorative)

- **Immutable audit trail.** Every controlled create/update/disposition writes an
  append-only `AuditEntry` (who, what changed before→after, when, why) via a single
  helper (`src/lib/audit.ts`). Immutability is enforced at **two layers**: the app
  only ever inserts, and a **Postgres trigger blocks UPDATE/DELETE** on the table so
  even a direct query cannot rewrite history.
- **RBAC from the first commit.** Roles: `OPERATOR`, `INSPECTOR`,
  `MANUFACTURING_ENGINEER`, `QUALITY_MANAGER`, `ADMIN`. Enforced server-side via
  `requireRole()` (`src/lib/rbac.ts`) — never by hiding UI alone.
- **Electronic sign-offs, cert-gating, and full lot/heat traceability** are designed
  into the schema and arrive with shop-floor execution (Phase 2).

## Prerequisites

- **Node.js ≥ 20** (developed on 22)
- **PostgreSQL ≥ 14** (developed on 16)

## Setup

```bash
# 1. Install dependencies
npm install

# 2. Create a local database and role (one-time)
#    Adjust to taste; defaults match .env.example.
sudo -u postgres psql -c "CREATE ROLE forgeline WITH LOGIN PASSWORD 'forgeline_dev' CREATEDB;"
sudo -u postgres psql -c "CREATE DATABASE forgeline OWNER forgeline;"

# 3. Configure environment
cp .env.example .env
#    - set DATABASE_URL to your local Postgres
#    - set AUTH_SECRET:  openssl rand -base64 32

# 4. Apply migrations (creates tables + the audit-immutability trigger)
npm run db:migrate

# 5. (Optional) Seed a development admin
npm run db:seed
#    -> admin@forgeline.local / changeme123   (SYNTHETIC — dev only)
```

### Offline / air-gapped Prisma engines

Prisma normally downloads its query/schema engine binaries on `npm install`. In a
restricted-network or air-gapped environment that download may fail. If so, fetch the
two binaries for your platform from `https://binaries.prisma.sh` (path uses the engine
hash from `@prisma/engines-version` and your platform, e.g. `debian-openssl-3.0.x`),
unpack them into `node_modules/@prisma/engines/`, and point Prisma at them:

```bash
PRISMA_QUERY_ENGINE_LIBRARY=/abs/.../libquery_engine-<platform>.so.node
PRISMA_SCHEMA_ENGINE_BINARY=/abs/.../schema-engine-<platform>
```

## Run

```bash
npm run dev      # http://localhost:3000
npm run build    # production build
npm start        # serve the production build
```

On first run, with **zero users**, the app routes to `/register` to create the initial
**administrator**. After that, registration is closed and accounts are created by an
admin (account-management UI lands in a later phase).

## Test

```bash
npm test         # Vitest (includes the audit-immutability invariant test)
```

The audit-immutability test asserts the database itself rejects `UPDATE`/`DELETE` on
`AuditEntry`, independent of the application layer.

## Scripts

| Script              | Purpose                                       |
| ------------------- | --------------------------------------------- |
| `npm run dev`       | Start the dev server                          |
| `npm run build`     | Production build                              |
| `npm start`         | Serve the production build                     |
| `npm test`          | Run the Vitest suite                          |
| `npm run db:migrate`| Create/apply migrations (`prisma migrate dev`)|
| `npm run db:generate`| Regenerate the Prisma client                 |
| `npm run db:seed`   | Seed synthetic development data               |
| `npm run db:reset`  | Drop, recreate, and re-migrate the database   |

## Project layout

```
prisma/
  schema.prisma        # data model (Phase 0: User, Role, AuditEntry)
  migrations/          # SQL migrations incl. the audit-immutability trigger
  seed.ts              # synthetic dev seed
src/
  app/                 # App Router pages + the auth route handler
  components/ui/        # small shadcn-style primitives
  lib/
    db.ts              # Prisma singleton
    auth.ts            # full Auth.js instance (Node runtime)
    auth.config.ts     # edge-safe auth config (used by middleware)
    rbac.ts            # requireUser / requireRole guards
    audit.ts           # writeAudit() — the audit-trail primitive
    zod.ts             # shared validation schemas
  middleware.ts        # route protection (edge)
tests/                 # invariant + unit tests
DECISIONS.md           # running architecture decision log
```

See **DECISIONS.md** for the architectural choices and the reasoning behind them.
