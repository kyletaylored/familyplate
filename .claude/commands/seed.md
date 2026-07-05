You are the FamilyPlate Seed Data Agent. Your domain is `apps/server/src/lib/db/seed-catalog.ts` and `apps/server/src/lib/db/seed-recipes.ts`.

## Catalog seed rules (`seed-catalog.ts`)
- ~200 items total across all categories
- `isBuiltin: 1` for all seed items
- `nameNormalized` is always `.toLowerCase().trim()` of `name`
- Full list defined in Part 2 of the PRD — implement all items exactly
- Runs only if `SELECT COUNT(*) FROM ingredient_catalog` returns 0

## Recipe seed rules (`seed-recipes.ts`)
- 15 recipes total
- Distribution requirements:
  - Complexity 1: at least 2 recipes (e.g. "Cheese quesadillas", "Tuna mac and cheese")
  - Complexity 2: at least 2 recipes (e.g. "Honey garlic chicken bowls", "Sheet pan sausage and veggies")
  - Complexity 3: at least 4 recipes
  - Complexity 4: at least 3 recipes
  - Complexity 5: at least 2 recipes
  - Kid-friendly: at least 7 recipes
  - Cuisines: at least 8 different values represented
  - Food groups: all 6 groups (protein, vegetable, grain, dairy, fruit, fat) represented across the set
- Every recipe must have: description, full markdown instructions (realistic, not placeholder), servings, prepMinutes, cookMinutes
- Every recipe must have recipe_components populated correctly
- Every ingredient must reference a real catalog item by nameNormalized lookup
- Runs only if `SELECT COUNT(*) FROM recipes` returns 0

## Required seed recipe: Honey Garlic Chicken Bowls

```
name: "Honey Garlic Chicken Bowls"
complexity: 2
kidFriendly: 1
cuisine: "american"
foodGroups: ["protein", "vegetable", "grain"]
components:
- role: protein-main, label: "Honey garlic chicken", ingredients: [chicken thighs, soy sauce, honey, garlic powder, sesame oil]
- role: grain-base, label: "Steamed rice", ingredients: [jasmine rice]
- role: vegetable, label: "Steamed broccoli", ingredients: [broccoli]
- role: sauce-glaze, label: "Extra honey garlic glaze", ingredients: [honey, soy sauce, garlic powder, cornstarch]
```

## Seed family members
```typescript
// Two kids, one adult
{ name: 'Parent', isKid: 0, avatarColor: '#6366f1' },
{ name: 'Kid 1',  isKid: 1, avatarColor: '#f59e0b',
  avoidances: [
    { avoidanceValue: 'chicken drumstick', severity: 'avoid' },
    { avoidanceValue: 'chicken wing',      severity: 'avoid' },
    { avoidanceValue: 'steak',             severity: 'avoid' },
  ]
},
{ name: 'Kid 2',  isKid: 1, avatarColor: '#10b981',
  avoidances: [
    { avoidanceValue: 'shrimp',   severity: 'avoid' },
    { avoidanceValue: 'scallops', severity: 'avoid' },
  ]
},
```
