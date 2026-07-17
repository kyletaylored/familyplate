---
title: Data Model
description: How FamilyPlate's entities relate — identity, recipes, meal planning, chores and rewards, calendar, lists, and settings.
---

FamilyPlate is a family-focused CMS: the durable value is the household's structured, relational
data — who's in the family, what they can/can't eat, who created what, who's assigned to what —
and every feature is a view or workflow layered on top of that shared data model. This page maps
every table in the SQLite/Drizzle schema (`apps/server/src/lib/db/schema.ts`), what it's
responsible for, and how it relates to everything else. It's the same content maintained
alongside the schema itself at `apps/server/src/lib/db/DATA_MODEL.md`, kept here so the
relationships are documented for anyone reading the docs site, not just people editing the schema
file directly.

## Core principles

**Two identities, one purpose each.** `users` is login/auth only — username, password hash, role,
and (if Google Calendar is linked) a refresh token. `family_members` is the household roster —
name, icon, avatar color, food avoidances, reward preference — and is the identity almost every
feature attributes ownership to. A `family_members` row optionally links to a `users` row via a
nullable `userId` column, since most `family_members` rows (typically kids) never get a login of
their own:

```
family_members.userId ──────▶ users.id   (nullable, one-way)
```

When a feature needs to record "who did this" or "who does this belong to," it references
`family_members.id` — never `users.id` directly. The only tables that reference `users.id` are
auth-adjacent (`refresh_tokens`, `password_reset_tokens`, the Google Calendar sync cursor) plus one
pre-existing exception (`meal_plans.createdBy`) that predates the convention.

**Balances and ratings are computed, never stored.** A family member's points or cash balance is
always `SUM(chore completions' reward amounts) + SUM(bank transaction amounts)` for that member,
computed at read time — there's no `balance` column anywhere to drift out of sync with the ledger
that produced it. A recipe's average rating works the same way, computed live from its individual
ratings.

## Identity

| Table | Role |
|---|---|
| `users` | Login/auth identity — username, password hash, role, optional email/avatar/Google refresh token. |
| `family_members` | The household roster and the first-class identity for authorship/assignment everywhere else. Carries `avatarColor` and `icon` (used for avatar rendering and per-person color-coding), and a nullable `rewardPreference` (points vs. currency). |
| `refresh_tokens`, `password_reset_tokens` | Session and password-reset support for `users`. Reset tokens are stored hashed, unlike refresh tokens, since reset links live in email inboxes indefinitely. |

## Recipes

- **`recipes`** is first-class, optionally authored by a `family_members` row (nullable — AI-generated recipes have no human author).
- **`ingredient_catalog`** is a shared, app-wide reference list of ingredient names, independent of any one household member.
- **`recipe_components`** groups a recipe's ingredients into swappable sub-parts (e.g. a "protein" vs. a "glaze"), not a relationship table — an attribute of a recipe's structure.
- **`ingredients`** is the join between **recipes and the ingredient catalog** (optionally scoped to a component), carrying `quantity` and `optional`.
- **`meal_ratings`** joins **recipes and family members**, carrying `rating` (1–5), `notes`, and `cookedOn`. A recipe's displayed average rating is computed live from this table.
- **`member_avoidances`** connects a **family member to an ingredient name** — deliberately a substring match against the catalog rather than a hard foreign key, so a broad term like "nuts" can match many catalog entries at once. Carries a `reason` and a `severity` (`dislike` vs. `avoid`).
- **`kids_picks`** joins **recipes and family members**, scoped to a given week — a kid's pick for that week's meal plan.

## Meal planning

- **`meal_plans`** — one row per household week.
- **`meal_plan_entries`** joins a **meal plan to a recipe** (the recipe is optional — leftovers and freeform entries like "eating out" have no recipe at all), scoped to a day of the week and a meal slot (breakfast/lunch/dinner/snack). A leftovers entry also self-references the entry it came from, so "what did this leftover originally come from" survives even if that original entry is later deleted.

## Chores and rewards

This is the household's gamification system, deliberately split across several tables so that "what a chore is," "who's doing it and when," and "the history of it actually happening" never collapse into one row:

- **`chores`** is the "what": a name and a reward (points, cash, or both). Who does it and on what schedule intentionally does *not* live here.
- **`chore_assignments`** joins a **chore to a family member**, one row per pair, each carrying its own recurrence (`once`/`daily`/`weekly` plus which weekdays). The same chore — "Make bed" — can be assigned to two kids on two completely different schedules. A chore with no assignments is open to anyone.
- **`chore_completions`** is an append-only log of **who completed which chore, when**, snapshotting the reward earned at that moment — so editing a chore's payout later never rewrites history.
- **`rewards`** is the redeemable catalog, each priced in points or cash.
- **`bank_transactions`** is the ledger's other half: redemptions, cash payouts, and manual corrections against a family member's balance, optionally tied to the reward that was redeemed. A member's live balance is always computed by summing this table together with `chore_completions`, never stored.

## Calendar

- **`calendar_events`** is the Google-Calendar-syncable surface: standalone events, plus materialized entries for meals and tasks. **Chores are deliberately excluded** from this table — they never sync to Google, and the household calendar view instead overlays a computed chore schedule at read time, so a parent's synced phone calendar doesn't fill up with "Brush teeth." Meal and task rows are linked back to their source row via a generic `sourceType`/`sourceId` pointer (not a hard foreign key, since it can point at either table) — whichever feature owns the source row is responsible for cleaning up its calendar projection when that row is deleted.
- **`tasks`** is a plain one-off to-do (e.g. "pick up dry cleaning") — distinct from chores because tasks carry no reward and no recurrence, just a title, an optional due date, and an assignee.
- **`google_calendar_sync_state`** tracks the incremental sync cursor for whichever household member first linked their Google account (the "sync owner").
- **`calendar_sync_conflicts`** is an audit trail of last-write-wins resolutions when both the local app and Google changed the same event between sync polls.

## Lists

**`lists`** and **`list_items`** are general-purpose, manually-managed lists (packing, wishlist, grocery extras) — deliberately kept separate from the weekly shopping list, which has no table of its own and is instead recomputed live from that week's meal-plan ingredients. That split means the shopping list never goes stale and never needs reconciling against manual additions; a household that wants a persistent manual list just creates one of these instead.

## Settings

**`settings`** is a single key/value table. Third-party API keys and other secrets (Gemini, Pexels, Google OAuth client credentials, SMTP password) are stored AES-256-GCM-encrypted as an encrypted-value/IV pair per key, never in plaintext.
