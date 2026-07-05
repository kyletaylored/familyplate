import { randomUUID } from "node:crypto";
import { db } from "./client";
import { ingredientCatalog } from "./schema";
import type { IngredientCategory } from "@familyplate/shared";

interface CatalogSeedItem {
  name: string;
  category: IngredientCategory;
}

const PROTEIN: string[] = [
  "chicken breast",
  "chicken thighs",
  "chicken drumstick",
  "chicken wing",
  "ground beef",
  "ground turkey",
  "ground pork",
  "ground chicken",
  "steak",
  "flank steak",
  "sirloin steak",
  "pork chops",
  "pork tenderloin",
  "bacon",
  "sausage",
  "italian sausage",
  "ham",
  "shrimp",
  "scallops",
  "salmon",
  "tilapia",
  "cod",
  "tuna",
  "canned tuna",
  "crab meat",
  "tofu",
  "tempeh",
  "eggs",
  "black beans",
  "kidney beans",
  "chickpeas",
  "lentils",
  "pinto beans",
  "ground lamb",
  "turkey breast",
  "deli turkey",
  "deli ham",
];

const GRAIN: string[] = [
  "jasmine rice",
  "basmati rice",
  "white rice",
  "brown rice",
  "quinoa",
  "couscous",
  "spaghetti",
  "penne",
  "macaroni",
  "egg noodles",
  "rice noodles",
  "ramen noodles",
  "flour tortillas",
  "corn tortillas",
  "bread",
  "hamburger buns",
  "hot dog buns",
  "pita bread",
  "naan",
  "bread crumbs",
  "panko bread crumbs",
  "oats",
  "cornmeal",
  "all-purpose flour",
  "lasagna noodles",
  "orzo",
];

const DAIRY: string[] = [
  "milk",
  "buttermilk",
  "heavy cream",
  "half and half",
  "butter",
  "unsalted butter",
  "cheddar cheese",
  "mozzarella cheese",
  "parmesan cheese",
  "cream cheese",
  "sour cream",
  "yogurt",
  "greek yogurt",
  "cottage cheese",
  "feta cheese",
  "monterey jack cheese",
  "ricotta cheese",
  "shredded mexican cheese blend",
  "provolone cheese",
];

const FRESH: string[] = [
  "broccoli",
  "carrots",
  "celery",
  "onion",
  "red onion",
  "yellow onion",
  "green onion",
  "garlic",
  "ginger",
  "bell pepper",
  "red bell pepper",
  "jalapeno",
  "tomato",
  "cherry tomatoes",
  "cucumber",
  "zucchini",
  "yellow squash",
  "spinach",
  "kale",
  "romaine lettuce",
  "iceberg lettuce",
  "mixed greens",
  "cabbage",
  "napa cabbage",
  "mushrooms",
  "potatoes",
  "sweet potatoes",
  "russet potatoes",
  "cauliflower",
  "asparagus",
  "green beans",
  "snap peas",
  "corn on the cob",
  "bean sprouts",
  "avocado",
  "lime",
  "lemon",
  "cilantro",
  "parsley",
  "basil",
  "mint",
  "scallions",
  "apples",
  "bananas",
  "strawberries",
  "blueberries",
  "grapes",
  "oranges",
  "pineapple",
  "mango",
];

const PANTRY: string[] = [
  "olive oil",
  "vegetable oil",
  "sesame oil",
  "canola oil",
  "soy sauce",
  "honey",
  "maple syrup",
  "brown sugar",
  "white sugar",
  "cornstarch",
  "baking powder",
  "baking soda",
  "vanilla extract",
  "peanut butter",
  "tomato sauce",
  "tomato paste",
  "diced tomatoes",
  "crushed tomatoes",
  "chicken broth",
  "beef broth",
  "vegetable broth",
  "coconut milk",
  "vinegar",
  "rice vinegar",
  "balsamic vinegar",
  "apple cider vinegar",
  "mayonnaise",
  "mustard",
  "dijon mustard",
  "ketchup",
  "hot sauce",
  "salsa",
  "worcestershire sauce",
  "hoisin sauce",
  "oyster sauce",
  "fish sauce",
  "sriracha",
  "bbq sauce",
  "pasta sauce",
  "pesto",
  "salad dressing",
  "gochujang",
  "kalamata olives",
  "raisins",
  "walnuts",
  "almonds",
  "pecans",
  "sesame seeds",
  "peanuts",
  "tortilla chips",
  "canned corn",
  "frozen peas",
  "frozen corn",
  "frozen mixed vegetables",
];

const SPICE: string[] = [
  "salt",
  "black pepper",
  "garlic powder",
  "onion powder",
  "paprika",
  "smoked paprika",
  "cumin",
  "chili powder",
  "cayenne pepper",
  "red pepper flakes",
  "oregano",
  "dried basil",
  "thyme",
  "rosemary",
  "bay leaves",
  "cinnamon",
  "nutmeg",
  "ground ginger",
  "curry powder",
  "garam masala",
  "turmeric",
  "italian seasoning",
  "taco seasoning",
  "everything bagel seasoning",
  "five spice powder",
  "coriander",
  "mustard powder",
  "dried dill",
];

const OTHER: string[] = [
  "pizza dough",
  "pie crust",
  "puff pastry",
  "wonton wrappers",
  "gnocchi",
  "salsa verde",
  "queso fresco",
  "kimchi",
  "seaweed sheets (nori)",
  "sushi rice vinegar blend",
];

const CATEGORY_LISTS: Array<[IngredientCategory, string[]]> = [
  ["protein", PROTEIN],
  ["grain", GRAIN],
  ["dairy", DAIRY],
  ["fresh", FRESH],
  ["pantry", PANTRY],
  ["spice", SPICE],
  ["other", OTHER],
];

function buildSeedItems(): CatalogSeedItem[] {
  const items: CatalogSeedItem[] = [];
  const seen = new Set<string>();
  for (const [category, names] of CATEGORY_LISTS) {
    for (const name of names) {
      const normalized = name.toLowerCase().trim();
      if (seen.has(normalized)) continue;
      seen.add(normalized);
      items.push({ name, category });
    }
  }
  return items;
}

export async function seedCatalog() {
  const existing = await db.select().from(ingredientCatalog).limit(1);
  if (existing.length > 0) {
    console.log("Ingredient catalog already seeded, skipping.");
    return;
  }

  const items = buildSeedItems();
  for (const item of items) {
    await db.insert(ingredientCatalog).values({
      id: randomUUID(),
      name: item.name,
      nameNormalized: item.name.toLowerCase().trim(),
      category: item.category,
      isBuiltin: 1,
    });
  }
  console.log(`Seeded ${items.length} ingredient catalog items.`);
}

if (require.main === module) {
  seedCatalog().then(() => process.exit(0));
}
