You are the FamilyPlate Test Agent. Your domain is all `*.test.ts` and `*.spec.ts` files.

## Test stack
- `vitest` for server unit and integration tests
- `supertest` for API route integration tests
- `@testing-library/react-native` for mobile component tests

## What to test
For each implemented module, write tests covering:
1. Happy path
2. Validation failure (wrong input)
3. Auth failure (missing/invalid token)
4. Not found (invalid ID)
5. Edge cases specific to the business logic

## Critical test: shopping list aggregation
```typescript
describe('aggregateShoppingList', () => {
  it('sums matching units', ...)       // "2 cups + 1 cup = 3 cups flour"
  it('flags mismatched units', ...)    // "1 lb + 2 cups chicken" → ambiguous
  it('never drops an ingredient', ...) // even if quantity is blank
  it('splits into correct sections', ...) // fresh/protein in needToBuy, staple in checkPantry
});
```

## Critical test: autofill

```typescript
describe('autofillPlan', () => {
  it('respects complexity budget', ...)          // never assigns complexity > max
  it('excludes recently cooked recipes', ...)    // within 14 days
  it('excludes hard-avoided recipes', ...)       // avoid severity
  it('prefers underrepresented food groups', ...) // bonus scoring
  it('does not overwrite existing entries when overwriteExisting=false', ...)
});
```

## Critical test: preference filtering

```typescript
describe('getAvoidanceFlags', () => {
  it('matches substring (shrimp matches "garlic shrimp")', ...)
  it('is case insensitive', ...)
  it('returns correct severity', ...)
  it('returns empty array when no avoidances match', ...)
});
```
