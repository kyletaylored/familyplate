---
title: "Evaluation: adopting a CMS framework (Payload CMS)"
description: Whether to build FamilyPlate's data/API layer on Payload CMS instead of hand-rolled Drizzle + REST routes, and what a spike would look like.
---

**Status: evaluation, no decision made.** This is research + a recommendation, not a plan to execute
yet. Nothing here should be implemented without an explicit go-ahead, and even then the recommendation
below is to spike first, not migrate everything outright.

## The question

Now that FamilyPlate is being framed as a family-focused CMS (see `CLAUDE.md`'s "Data architecture is
a first-class design concern" section), and given the app hasn't shipped to real users yet — so the
switching cost of a foundational change is as low as it will ever be — is it worth building the data/
API layer on top of an existing framework instead of continuing to hand-roll it? The ask was
specifically for something with solid auth (including Google), structured/relational data with a real
API for programmatic access (the mobile app), and extensibility via plugins.

## Candidates considered

| | Payload CMS 3 | Directus | Strapi |
|---|---|---|---|
| Architecture | Installs *into* an existing Next.js app — same process, same repo | Separate service; wraps an existing SQL database via introspection | Separate service; own data layer |
| Data layer | Drizzle ORM under the hood (Postgres, SQLite via libSQL, MongoDB) | Database-agnostic, works against your existing schema as-is | Its own ORM, not Drizzle |
| API | Auto-generates REST + GraphQL from your collection config | Auto-generates REST + GraphQL from DB introspection | REST + GraphQL |
| Access control | Function-based, per-collection **and per-field** — more granular than route-level checks | Built-in role/permission system | Role-based, plugin-extensible |
| Auth | Email/password per-collection out of the box; Google OAuth needs a custom strategy or a community plugin (`payload-authjs` exists); philosophy is explicitly "trust an external identity provider, resolve to a user record" | Has SSO/OAuth extensions | Plugin-based auth providers |
| Plugins | Real plugin system: take a config, return an enhanced config, with hooks/custom endpoints/admin UI slots | Extension system (endpoints, hooks, modules) | Most mature plugin ecosystem of the three |
| Admin UI | Free, auto-generated from your collection schema | Free, auto-generated from your DB schema | Free, auto-generated |

**Why Payload is the standout for this specific codebase, not Directus/Strapi:** both alternatives run
as a *separate* service from the Next.js app — meaning either the entire custom Next.js frontend
(planner, recipes, shopping list, kids mode) gets rebuilt against their API, or you end up running two
backends side by side indefinitely. Payload is the only one of the three designed to install directly
into an existing Next.js app and be adopted incrementally, collection by collection — the lowest
switching cost by a wide margin, and the only option where "spike it without committing" is realistic.

## What Payload would genuinely improve

- **Access control** — Payload's function-based, per-collection-and-per-field access control is more
  granular than the current pattern (`requireRole()` called once per route handler). The three-tier
  RBAC just built (admin / family manager / household member) maps onto Payload access-control
  functions directly, and would extend to field-level restrictions we don't have today (e.g. a
  household member seeing a recipe's ratings but not editing its ingredients) without new plumbing.
- **API maintenance** — the ~40 hand-written `route.ts` files under `apps/server/src/app/api/` mostly
  do the same shape of work (auth check → validate → query → serialize). Payload would auto-generate
  the equivalent CRUD surface from collection config, leaving only genuinely custom business logic
  (autofill, shopping-list aggregation, calendar sync, iCal export, recipe JSON-LD, factory reset) as
  hand-written custom endpoints/hooks — a real reduction in what has to be maintained by hand as the
  data model grows (chores, budgeting, whatever comes next).
- **Extensibility** — a real plugin system (config-in, config-out, with hooks and custom endpoints)
  is a better foundation for "features not readily available" than continuing to hand-roll every new
  feature's route/page/schema trio from scratch.
- **Migration path exists for existing Drizzle schemas** — Payload's docs explicitly document
  bringing an existing Drizzle-introspected schema in via a `beforeSchemaInit` hook, specifically to
  avoid Payload dropping/recreating your database. This isn't a from-scratch data-model rewrite.

## What it would genuinely cost

- **Every collection needs re-expression** in Payload's config DSL — not a rewrite of the relationships
  themselves (those stay the same), but a new abstraction layer on top of what's already a considered
  schema.
- **Every custom business-logic route stays custom work** — autofill, shopping aggregation, calendar
  sync, iCal export, recipe structured data, factory reset, avatar/Gravatar resolution, RUM/OTel
  settings — none of that logic disappears; it moves into Payload hooks/custom endpoints, which is a
  real porting effort, not a deletion.
- **Auth stays bespoke, just re-wired** — Payload's own stated philosophy is that it shouldn't own the
  auth ceremony; the existing dual Google OAuth setup (`lib/auth/next-auth.ts` — separate `google-login`
  and `google-calendar` providers, deliberately not merged) would likely stay as-is, with Payload's
  custom-auth-strategy hook just consuming its output. That's the *right* architecture, but it means
  the OAuth code isn't replaced or simplified by this move, just relocated.
- **Mobile API shape changes** — Payload's auto-generated REST responses don't match this app's
  `{ data, error }` envelope (`lib/api/response.ts`), which the mobile app's client is built around.
  Either the mobile app's API client gets rewritten, or a thin translation layer wraps Payload
  responses into the existing envelope — a real decision either way, not a free upgrade.
- **New abstraction to learn** — Payload's config/collection/hook DSL is a genuinely new thing to
  know on top of Drizzle/Next.js, for whoever works on this codebase (Claude Code included).
- **SQLite is the officially-supported but less-traveled adapter** — Payload's Postgres adapter gets
  more real-world usage than its SQLite/libSQL one; nothing found suggests it's unstable (the only
  documented gap is the Point/geo field type, irrelevant here), but it's worth naming as the
  less-proven path, given FamilyPlate's zero-ops self-hosting story is committed to SQLite.

## Recommendation

**Spike before deciding, don't migrate outright.** The switching cost is genuinely lower than it looks
at first (incremental adoption, Drizzle-compatible, installs into the existing app), and the upside
(access control, less hand-written API surface, real plugin story) directly matches what was asked
for — but the two biggest unknowns (auth re-wiring, mobile API shape) are exactly the kind of thing
that's cheap to de-risk with a small spike and expensive to discover mid-migration.

**Proposed spike (time-boxed, on a disposable copy of the dev DB, no changes to the running app):**

1. Install Payload into a throwaway branch of `apps/server`, pointed at a copy of the SQLite DB.
2. Model **one** real collection — `family_members` is a good choice, since it's the app's actual
   first-class identity and has both a simple shape and a real relationship (`userId` → `users`) to
   prove out.
3. Confirm Payload's `beforeSchemaInit` hook can bring in the existing Drizzle table without dropping/
   recreating it.
4. Express the three-tier RBAC as a Payload access-control function on that collection; confirm it can
   do what `requireRole()` does today.
5. Wire a minimal custom auth strategy that trusts the existing `accessToken` cookie/JWT (from
   `lib/auth/jwt.ts`) — the actual test of "Payload doesn't need to own the auth ceremony."
6. Hit the auto-generated REST endpoint from a plain `fetch()` and compare its response shape against
   `lib/api/response.ts`'s envelope — this answers the mobile-app-compatibility question concretely
   instead of theoretically.
7. Write up what was learned and make the real go/no-go call from there, with actual evidence instead
   of documentation-reading.

This is deliberately scoped to answer the two open questions (auth, API shape) without touching
anything that currently works, and without pre-committing to a multi-week migration before knowing
whether it's actually smooth.
