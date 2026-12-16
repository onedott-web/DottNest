# DottNest Architecture: Auth, Prisma 7, Supabase & Admin Panel

This document describes the database, authentication, authorization, API, and folder architecture implemented for DottNest.

---

## 1. Supabase Postgres Connection (`DATABASE_URL` & `DIRECT_URL`)

DottNest connects to Supabase Postgres using Prisma 7 (`prisma.config.mjs` + `@prisma/adapter-pg`):

- **`DATABASE_URL` (port `6543` with `?pgbouncer=true`)**: Used at runtime by `src/lib/prisma.js` via `pg.Pool` and `PrismaPg` for connection-pooled queries in Next.js server routes and Server Components.
- **`DIRECT_URL` (port `5432`)**: Used by Prisma CLI (`prisma.config.mjs`) for schema pushes (`npx prisma db push`) and migrations (`npx prisma migrate`), bypassing PgBouncer transaction pooling which does not support DDL/advisory locks.

> Note: Supabase Auth (`NEXT_PUBLIC_SUPABASE_URL` + `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`) is still required for user signup, email verification, Google OAuth, and cryptographic JWT session verification (`supabase.auth.getUser()`).

---

## 2. Database Schema (`prisma/schema.prisma`)

- **`Profile`**: Synced 1:1 with Supabase `auth.users.id`. Tracks `email`, `fullName`, `avatarUrl`, `authProvider`, `emailVerified`, `role` (`OWNER` | `ADMIN` | `MEMBER`), `status` (`ACTIVE` | `SUSPENDED`), and `lastSignInAt`.
- **`Plan`**: Defines plan tiers (`free`, `pro`, `studio`) with `maxSeats`, `priceMonthlyCents`, `priceYearlyCents`, `isActive`, and `features` JSON.
- **`Subscription`**: Links a plan owner (`ownerId`) to a `Plan` with `status` (`TRIALING` | `ACTIVE` | `PAST_DUE` | `CANCELED` | `EXPIRED`) and optional `seatLimitOverride`.
- **`SeatInvite`**: Enables a plan owner to share access with teammates by inviting verified `@gmail.com` addresses (`status`: `PENDING` | `ACCEPTED` | `REVOKED` | `EXPIRED`).
- **`AdminAuditLog`**: Records administrative mutations (`USER_UPDATED`, `PLAN_CREATED`, `SUBSCRIPTION_CREATED`, `SEAT_INVITE_CREATED`, etc.).

---

## 3. Two-Layer Unbypassable Session & Role Protection

1. **Edge Proxy (`src/proxy.js`)**:
   - Protects `/workspace/:path*`, `/admin/:path*`, `/api/admin/:path*`, and `/api/seats/:path*`.
   - Calls `supabase.auth.getUser()` (not unverified `getSession()`).
   - Redirects unauthenticated page requests to `/login?next=...` and returns `401 Unauthorized` for unauthenticated API requests.
2. **Server Component & API Guards (`src/lib/auth/guards.js`)**:
   - `src/app/workspace/layout.js` calls `await requireUser("/workspace")`.
   - `src/app/admin/layout.js` calls `await requireAdmin("/admin")` (requires `OWNER` or `ADMIN` role).
   - Every `/api/admin/*` route calls `await requireApiAdmin()`.
   - Every `/api/seats/*` route calls `await requireApiUser()`.

---

## 4. `.jsx` UI + `.js` Route Structure

- `src/app/**/page.js`: Thin `.js` route wrappers exporting `metadata` and rendering views from `src/components/`.
- `src/components/shared/PublicChrome.jsx`: Shared public header and footer.
- `src/components/home/*.jsx`: Homepage (`HomeView.jsx`, `HeroWorkspaceViewer.jsx`, `WorkshopViewer.jsx`, `CapabilitiesShowcase.jsx`, `RecentProjectCard.jsx`).
- `src/components/help/HelpView.jsx`: Help Center UI.
- `src/components/legal/*.jsx`: `PrivacyView.jsx`, `TermsView.jsx`, `NotFoundView.jsx`.
- `src/components/workspace/*.jsx`: `WorkspaceView.jsx`, `SettingTooltip.jsx`.
- `src/components/auth/*.jsx`: `AuthShell.jsx`, `LoginView.jsx`, `SignupView.jsx`.
- `src/components/admin/*.jsx`: `AdminShell.jsx`, `AdminOverviewView.jsx`, `AdminUsersView.jsx`, `AdminPlansView.jsx`, `AdminSubscriptionsView.jsx`, `AdminAuditView.jsx`.

---

## 5. Standardized API Envelope & Endpoints

All API routes return `{ ok: boolean, data: object | null, pagination?: object, error: { code, message } | null }` via `src/lib/apiResponse.js`.

| Endpoint | Methods | Guard | Purpose |
|---|---|---|---|
| `/api/health` | `GET` | Public | Database connectivity check |
| `/api/auth/me` | `GET` | Session | Current user, profile, and active subscription |
| `/api/auth/sync-profile` | `POST` | Session | Upserts Prisma `Profile` after login |
| `/api/admin/overview` | `GET` | Admin | KPI counts, recent signups, recent audit logs |
| `/api/admin/users` | `GET`, `PATCH` | Admin | Paginated user search, role & status updates |
| `/api/admin/plans` | `GET`, `POST`, `PATCH` | Admin | Manage plan catalog and seat limits |
| `/api/admin/subscriptions` | `GET`, `POST`, `PATCH` | Admin | Assign and update user subscriptions |
| `/api/admin/invites` | `GET`, `POST`, `PATCH` | Admin | Manage shared `@gmail.com` seat invites |
| `/api/admin/audit-logs` | `GET` | Admin | Paginated administrative audit trail |
| `/api/seats/invites` | `GET`, `POST` | Session | Owner-facing Gmail seat invite management |
| `/api/seats/verify` | `POST` | Session | Accept and verify an invited Gmail seat token |
