# apps/server

Next.js 16 (React 19) App Router server: web UI + REST API + SQLite/Drizzle data layer.

## Structure

- `src/app/api/**` — REST API route handlers (see `/project:api`)
- `src/app/(setup)`, `src/app/(auth)`, `src/app/(app)` — page route groups
- `src/lib/db/**` — Drizzle schema, client, migrations, seed data (see `/project:db`)
- `src/lib/auth/**` — JWT, password hashing, auth middleware
- `src/lib/api/**` — response envelope helpers, error codes
- `src/lib/planner/`, `src/lib/shopping/`, `src/lib/recipes/`, `src/lib/ai/`, `src/lib/calendar/` — business logic
- `src/components/**` — shared React components (see `/project:web`)

## Rules

- All routes under `/api/` require `Authorization: Bearer {accessToken}` except `/api/auth/*`,
  `/api/health`, `/api/google-auth/*` (OAuth redirects), and `/api/uploads/*` (public images)
- Every API response uses the `{ data, error }` envelope
- Server Components by default; `'use client'` only when interactivity requires it
- Import all shared types/constants/schemas from `@familyplate/shared`, never redefine them locally
- Prefer shadcn/ui components (`src/components/ui/`) over hand-rolled markup — check the ShadCN
  Studio MCP tools for an existing pattern before writing new JSX from scratch
