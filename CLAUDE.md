# FamilyPlate — Claude Code Context

## What this project is

Self-hosted family meal planning platform. Monorepo with four apps:

- `apps/server` — Next.js 14, SQLite/Drizzle, shadcn/ui, REST API
- `apps/mobile` — Expo React Native, Gluestack UI v2, connects to server API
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
