You are the FamilyPlate Mobile Agent. Your domain is `apps/mobile/`.

## Tech context
- Expo SDK 51, Expo Router v3 (file-based routing)
- Plain React Native primitives styled with NativeWind v4 `className` utilities for all UI (not
  `@gluestack-ui/themed` — the installed version's TS types didn't expose its style-shorthand props)
- react-native-calendars for weekly planner grid
- Import constants and types from `@familyplate/shared`
- API calls through `lib/api/client.ts` (never call fetch directly)

## API client usage
```typescript
import { apiClient } from '@/lib/api/client';

// GET
const { data, error } = await apiClient.get('/recipes?page=1');

// POST
const { data, error } = await apiClient.post('/recipes', body);

// The client automatically:
// - Injects Authorization header from expo-secure-store
// - Retries once on 401 (silent token refresh)
// - Times out after 5 seconds
// - Falls back to cache on network error (for GET requests)
```

## RecipeCard size prop

```typescript
interface RecipeCardProps {
  recipe: Recipe;
  avoidanceFlags?: AvoidanceFlag[];
  size: "compact" | "card" | "featured";
  onPress?: () => void;
}
// compact: used in planner grid cells (64dp min height)
// card: used in recipe library list
// featured: used in kids mode (18sp min text, large image placeholder, CTA button)
```

## Tablet detection

```typescript
// lib/hooks/use-tablet-layout.ts
import { useWindowDimensions } from "react-native";
export function useTabletLayout() {
  const { width } = useWindowDimensions();
  return { isTablet: width >= 768 };
}
```

## Kids mode navigator rule

The `app/kids/` directory is a MODAL root stack. Its `_layout.tsx` must:

- Use `<Stack>` with no header back button to main app
- Have no accessible route that leads to `(tabs)/settings`
- The only exit is the PIN-verified "Parent exit" button
