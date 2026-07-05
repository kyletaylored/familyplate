export const CUISINES = [
  "american",
  "chinese",
  "japanese",
  "korean",
  "thai",
  "indian",
  "mexican",
  "italian",
  "mediterranean",
  "french",
  "greek",
  "middle-eastern",
  "latin-american",
  "bbq",
  "asian",
  "other",
] as const;
export type Cuisine = (typeof CUISINES)[number];

export const INGREDIENT_CATEGORIES = [
  "staple",
  "spice",
  "pantry",
  "fresh",
  "protein",
  "grain",
  "dairy",
  "other",
] as const;
export type IngredientCategory = (typeof INGREDIENT_CATEGORIES)[number];

// 'fresh' | 'protein' | 'grain' | 'dairy' | 'other' → need to buy
// 'staple' | 'spice' | 'pantry' → check pantry
export const NEED_TO_BUY_CATEGORIES: IngredientCategory[] = [
  "fresh",
  "protein",
  "grain",
  "dairy",
  "other",
];
export const CHECK_PANTRY_CATEGORIES: IngredientCategory[] = [
  "staple",
  "spice",
  "pantry",
];

export const FOOD_GROUPS = [
  "protein",
  "vegetable",
  "grain",
  "dairy",
  "fruit",
  "fat",
] as const;
export type FoodGroup = (typeof FOOD_GROUPS)[number];

export const COMPONENT_ROLES = [
  "protein-main",
  "grain-base",
  "vegetable",
  "sauce-glaze",
  "topping",
  "side",
  "other",
] as const;
export type ComponentRole = (typeof COMPONENT_ROLES)[number];

export const MEAL_SLOTS = ["breakfast", "lunch", "dinner", "snack"] as const;
export type MealSlot = (typeof MEAL_SLOTS)[number];

export const AVOIDANCE_SEVERITIES = ["dislike", "avoid"] as const;
export type AvoidanceSeverity = (typeof AVOIDANCE_SEVERITIES)[number];

export const COMPLEXITY_LABELS: Record<number, string> = {
  1: "Open & heat",
  2: "Simple one-pan",
  3: "Moderate",
  4: "Multi-step",
  5: "Advanced",
};

export const COMPLEXITY_COLORS: Record<string, { bg: string; text: string }> = {
  low: { bg: "bg-green-100", text: "text-green-800" }, // 1–2
  medium: { bg: "bg-amber-100", text: "text-amber-800" }, // 3
  high: { bg: "bg-red-100", text: "text-red-800" }, // 4–5
};

export function complexityLevel(n: number): "low" | "medium" | "high" {
  if (n <= 2) return "low";
  if (n === 3) return "medium";
  return "high";
}
