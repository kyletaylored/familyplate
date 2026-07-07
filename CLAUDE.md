# FamilyPlate — Claude Code Context

## What this project is

Self-hosted family meal planning platform. Monorepo with four apps:

- `apps/server` — Next.js 14, SQLite/Drizzle, shadcn/ui, REST API
- `apps/mobile` — Expo React Native, NativeWind v4, connects to server API
- `apps/site` — Astro 4 + Starlight, marketing landing page + docs
- `packages/shared` — Zod schemas, TypeScript types, constants (used by server + mobile)

## Non-negotiable rules

1. Never deviate from the locked tech stack in the PRD
2. Always import types and constants from `@familyplate/shared`
3. All API responses use the `{ data, error }` envelope from `lib/api/response.ts`
4. All user input validated with Zod before touching the database
5. API keys and tokens NEVER logged, never included in API responses
6. Every new DB column requires a Drizzle migration — never mutate schema.ts without running `drizzle-kit generate`
7. `packages/shared` has zero platform-specific imports

## Commands to run things

```bash
# Install everything
pnpm install

# Run server dev
pnpm --filter server dev

# Run mobile dev
pnpm --filter mobile start

# Run site dev
pnpm --filter site dev

# Generate DB migration after schema change
pnpm --filter server db:generate

# Run all migrations
pnpm --filter server db:migrate

# Build everything
pnpm turbo build
```

## Architecture notes for future changes

- **`users` vs `family_members`**: `users` is login/auth only (username, password hash, role). `family_members`
  is the household roster (name, icon, avatar color, avoidances) and is the first-class object other
  features (recipe/rating authorship, future chores) attribute to. A `family_members` row optionally
  links to a `users` row via `userId` — every `users` row has exactly one matching `family_members`
  row (enforced by the setup wizard + the idempotent startup backfill in `lib/db/backfill.ts`), but
  most `family_members` rows (kids) have no login. When attributing "who did X," reference
  `family_members.id`, never `users.id` directly.
- **Encrypted API keys**: third-party keys (Gemini, Pexels) are stored AES-256-GCM-encrypted in the
  `settings` table using the shared helpers in `apps/server/src/lib/crypto.ts`
  (`encryptSecret`/`decryptSecret`). Add a new key type by adding two `SETTING_KEYS` entries and a
  thin `store*Key`/`retrieve*Key` wrapper — don't reimplement the cipher.
- **Recipe/user-generated file uploads**: stored on disk next to the SQLite file
  (`{dirname(DATABASE_PATH)}/uploads/...`), not in `public/`, so they persist inside the same Docker
  volume as the database. Served back through a purpose-built API route with a resolved-path check
  against the uploads directory (see `apps/server/src/lib/images/uploads.ts`), not Next's static
  file serving.
- **OpenTelemetry**: optional, env-var-only (`OTEL_ENABLED`, `OTEL_EXPORTER_OTLP_*`), no
  vendor-specific code — works against Datadog Agent, a local Collector, or Prometheus (via the
  Collector's remote-write exporter) unmodified. Bootstrap lives in
  `apps/server/src/lib/telemetry/otel.ts`, started from `instrumentation.ts` before anything else so
  auto-instrumentation can patch modules before they're imported. Any new OTel instrumentation
  package must be added to `next.config.mjs`'s `serverComponentsExternalPackages` or webpack will
  try to bundle its optional peer dependencies and warn at build time.
- **Dual Google OAuth**: "Sign in with Google" (`google-login` provider) and "Connect Google
  Calendar" (`google-calendar` provider) are separate NextAuth providers in
  `apps/server/src/lib/auth/next-auth.ts`, sharing one OAuth client but different scopes — never
  merge them, since login must never grant Calendar scope by default and Calendar-linking must not
  require re-authenticating login. Login only succeeds for a Google email that already matches an
  existing `users.email`; it never self-registers a new account.

## Available specialist agents

Use these slash commands to invoke specialist context:

- `/project:db` — Database, schema, migrations, seed data
- `/project:api` — REST API routes, middleware, validation
- `/project:web` — Next.js web UI, shadcn/ui components
- `/project:mobile` — Expo/React Native, Gluestack components
- `/project:seed` — Seed data: ingredient catalog and example recipes
- `/project:test` — Tests: unit, integration, component
- `/project:docs` — Astro/Starlight site content and structure
- `/project:review` — Security, performance, type-safety review

## When to invoke agents

- Starting a new feature that touches the DB → invoke `/project:db` first
- Implementing a new API route → invoke `/project:api`
- Adding a web UI screen → invoke `/project:web`
- Adding a mobile screen → invoke `/project:mobile`
- Before committing → invoke `/project:review`
