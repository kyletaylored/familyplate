# apps/mobile

Expo React Native app (SDK 51, Expo Router v3). Connects to a self-hosted FamilyPlate server by URL + credentials.

## Structure

- `app/` — file-based routes (Expo Router): `connect.tsx`, `(tabs)/**`, `kids/**`
- `lib/api/client.ts` — the only place fetch is called; injects auth, retries on 401, times out at 5s
- `lib/cache/local-cache.ts` — expo-sqlite offline cache
- `lib/hooks/**` — `use-api.ts`, `use-tablet-layout.ts`, `use-shopping-checks.ts`
- `components/**` — RecipeCard, ComplexityBadge, AvoidanceFlag

## Styling

Plain React Native primitives (`View`, `Text`, `Pressable`, `TextInput`) styled with NativeWind v4
`className` utility classes — not `@gluestack-ui/themed`. The installed Gluestack version's TS types
didn't expose its style-shorthand props (`bg`, `p`, `space`, ...), which made every screen fail to
typecheck; NativeWind was already a hard dependency for this project, so screens standardized on it
instead of chasing exact Gluestack version pins.

## Rules

- Never call `fetch` directly from a screen — always go through `apiClient`
- Kids mode (`app/kids/**`) is a fully isolated navigator — no route may reach `(tabs)/settings`
- Import all shared types/constants/schemas from `@familyplate/shared`, never redefine them locally
- All interactive components need `accessibilityLabel`/`accessibilityRole`; kids mode touch targets are minimum 56dp
