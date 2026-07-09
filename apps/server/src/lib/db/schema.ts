import { sql } from "drizzle-orm";
import { sqliteTable, text, integer, index } from "drizzle-orm/sqlite-core";

export const users = sqliteTable("users", {
  id: text("id").primaryKey(), // uuid
  name: text("name").notNull(),
  username: text("username").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  role: text("role").notNull().default("admin"), // 'admin' | 'member'
  email: text("email").unique(), // nullable — not required for existing installs
  avatarUrl: text("avatar_url"), // nullable — custom upload; falls back to Gravatar(email), then initials
  googleRefreshToken: text("google_refresh_token"), // null unless Calendar linked
  createdAt: text("created_at").default(sql`(datetime('now'))`),
});

export const refreshTokens = sqliteTable("refresh_tokens", {
  token: text("token").primaryKey(), // 32 bytes, hex
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  expiresAt: text("expires_at").notNull(), // ISO datetime
  createdAt: text("created_at").default(sql`(datetime('now'))`),
});

export const passwordResetTokens = sqliteTable("password_reset_tokens", {
  // Hashed (SHA-256), unlike refresh_tokens.token — reset tokens are also
  // emailed and sit in a mail server/inbox indefinitely, so a DB leak alone
  // shouldn't be enough to replay a working reset link.
  tokenHash: text("token_hash").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  expiresAt: text("expires_at").notNull(), // ISO datetime, createdAt + 1 hour
  createdAt: text("created_at").default(sql`(datetime('now'))`),
});

export const recipes = sqliteTable(
  "recipes",
  {
    id: text("id").primaryKey(),
    name: text("name").notNull(),
    description: text("description"),
    instructions: text("instructions"), // markdown
    servings: integer("servings").default(4),
    prepMinutes: integer("prep_minutes"),
    cookMinutes: integer("cook_minutes"),
    complexity: integer("complexity"), // 1–5
    kidFriendly: integer("kid_friendly").default(1), // 0|1
    cuisine: text("cuisine"),
    foodGroups: text("food_groups"), // JSON string[]
    tags: text("tags"), // JSON string[]
    source: text("source").default("user"), // 'user'|'ai'
    imageUrl: text("image_url"), // nullable — Pexels URL or /api/uploads/... path
    createdByMemberId: text("created_by_member_id").references(() => familyMembers.id, {
      onDelete: "set null",
    }), // nullable — null for AI-generated recipes with no human author
    createdAt: text("created_at").default(sql`(datetime('now'))`),
    updatedAt: text("updated_at").default(sql`(datetime('now'))`),
  },
  (table) => ({
    nameIdx: index("recipes_name_idx").on(table.name),
  }),
);

export const ingredientCatalog = sqliteTable(
  "ingredient_catalog",
  {
    id: text("id").primaryKey(),
    name: text("name").notNull(),
    nameNormalized: text("name_normalized").notNull().unique(), // lowercase trimmed
    category: text("category").notNull(), // IngredientCategory
    isBuiltin: integer("is_builtin").default(0), // 0|1
    createdAt: text("created_at").default(sql`(datetime('now'))`),
  },
  (table) => ({
    normalizedIdx: index("catalog_normalized_idx").on(table.nameNormalized),
  }),
);

export const recipeComponents = sqliteTable("recipe_components", {
  id: text("id").primaryKey(),
  recipeId: text("recipe_id")
    .notNull()
    .references(() => recipes.id, { onDelete: "cascade" }),
  role: text("role").notNull(), // ComponentRole
  label: text("label").notNull(), // e.g. "Honey garlic glaze"
  swappable: integer("swappable").default(0),
  sortOrder: integer("sort_order").default(0),
});

export const ingredients = sqliteTable("ingredients", {
  id: text("id").primaryKey(),
  recipeId: text("recipe_id")
    .notNull()
    .references(() => recipes.id, { onDelete: "cascade" }),
  catalogId: text("catalog_id")
    .notNull()
    .references(() => ingredientCatalog.id),
  componentId: text("component_id").references(() => recipeComponents.id, {
    onDelete: "set null",
  }),
  quantity: text("quantity"), // e.g. "2 cups"
  optional: integer("optional").default(0),
});

export const mealRatings = sqliteTable(
  "meal_ratings",
  {
    id: text("id").primaryKey(),
    recipeId: text("recipe_id")
      .notNull()
      .references(() => recipes.id, { onDelete: "cascade" }),
    rating: integer("rating").notNull(), // 1–5
    ratedBy: text("rated_by").notNull(), // 'family' | member name
    ratedByMemberId: text("rated_by_member_id").references(() => familyMembers.id, {
      onDelete: "set null",
    }), // nullable — populated when the rater is a specific linked member
    notes: text("notes"),
    cookedOn: text("cooked_on"), // ISO date
    createdAt: text("created_at").default(sql`(datetime('now'))`),
  },
  (table) => ({
    recipeIdx: index("ratings_recipe_idx").on(table.recipeId),
  }),
);

export const mealPlans = sqliteTable("meal_plans", {
  id: text("id").primaryKey(),
  weekStart: text("week_start").notNull(), // ISO date, Monday
  createdBy: text("created_by").references(() => users.id, {
    onDelete: "set null",
  }),
  notes: text("notes"),
  createdAt: text("created_at").default(sql`(datetime('now'))`),
});

export const mealPlanEntries = sqliteTable(
  "meal_plan_entries",
  {
    id: text("id").primaryKey(),
    planId: text("plan_id")
      .notNull()
      .references(() => mealPlans.id, { onDelete: "cascade" }),
    recipeId: text("recipe_id")
      .notNull()
      .references(() => recipes.id),
    dayOfWeek: integer("day_of_week").notNull(), // 0=Mon, 6=Sun
    mealSlot: text("meal_slot").notNull(), // MealSlot
    complexityOverride: integer("complexity_override"),
    gcalEventId: text("gcal_event_id"),
  },
  (table) => ({
    planDayIdx: index("entries_plan_day_idx").on(
      table.planId,
      table.dayOfWeek,
    ),
  }),
);

export const familyMembers = sqliteTable("family_members", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  isKid: integer("is_kid").default(0),
  avatarColor: text("avatar_color").default("#6366f1"), // indigo default
  icon: text("icon"), // nullable emoji/short label
  userId: text("user_id").references(() => users.id, { onDelete: "set null" }), // nullable — set when this member has a login
  createdAt: text("created_at").default(sql`(datetime('now'))`),
});

export const memberAvoidances = sqliteTable("member_avoidances", {
  id: text("id").primaryKey(),
  memberId: text("member_id")
    .notNull()
    .references(() => familyMembers.id, { onDelete: "cascade" }),
  avoidanceValue: text("avoidance_value").notNull(), // substring matched against catalog.name_normalized
  reason: text("reason"),
  severity: text("severity").notNull().default("avoid"), // 'dislike' | 'avoid'
  createdAt: text("created_at").default(sql`(datetime('now'))`),
});

export const kidsPicks = sqliteTable(
  "kids_picks",
  {
    id: text("id").primaryKey(),
    recipeId: text("recipe_id")
      .notNull()
      .references(() => recipes.id, { onDelete: "cascade" }),
    memberId: text("member_id")
      .notNull()
      .references(() => familyMembers.id, { onDelete: "cascade" }),
    weekStart: text("week_start").notNull(), // ISO date
    createdAt: text("created_at").default(sql`(datetime('now'))`),
  },
  (table) => ({
    weekIdx: index("picks_week_idx").on(table.weekStart, table.memberId),
  }),
);

export const settings = sqliteTable("settings", {
  key: text("key").primaryKey(),
  value: text("value"),
});

export type User = typeof users.$inferSelect;
export type Recipe = typeof recipes.$inferSelect;
export type NewRecipe = typeof recipes.$inferInsert;
export type IngredientCatalogItem = typeof ingredientCatalog.$inferSelect;
export type Ingredient = typeof ingredients.$inferSelect;
export type RecipeComponent = typeof recipeComponents.$inferSelect;
export type MealRating = typeof mealRatings.$inferSelect;
export type MealPlan = typeof mealPlans.$inferSelect;
export type MealPlanEntry = typeof mealPlanEntries.$inferSelect;
export type FamilyMember = typeof familyMembers.$inferSelect;
export type MemberAvoidance = typeof memberAvoidances.$inferSelect;
export type KidsPick = typeof kidsPicks.$inferSelect;

export const SETTING_KEYS = {
  HOUSEHOLD_NAME: "household_name",
  KIDS_MODE_PIN_HASH: "kids_mode_pin_hash",
  COMPLEXITY_WEEKDAY_MAX: "complexity_weekday_max",
  COMPLEXITY_WEEKEND_MAX: "complexity_weekend_max",
  NUTRITION_GOALS: "nutrition_goals",
  GCAL_ENABLED: "gcal_enabled",
  GCAL_CALENDAR_ID: "gcal_calendar_id",
  GCAL_MEAL_TIME: "gcal_meal_time",
  GCAL_PREP_REMINDER_MINS: "gcal_prep_reminder_minutes",
  GEMINI_API_KEY_ENC: "gemini_api_key_encrypted",
  GEMINI_API_KEY_IV: "gemini_api_key_iv",
  PEXELS_API_KEY_ENC: "pexels_api_key_encrypted",
  PEXELS_API_KEY_IV: "pexels_api_key_iv",
  GOOGLE_OAUTH_CLIENT_ID_ENC: "google_oauth_client_id_encrypted",
  GOOGLE_OAUTH_CLIENT_ID_IV: "google_oauth_client_id_iv",
  GOOGLE_OAUTH_CLIENT_SECRET_ENC: "google_oauth_client_secret_encrypted",
  GOOGLE_OAUTH_CLIENT_SECRET_IV: "google_oauth_client_secret_iv",
  SMTP_HOST: "smtp_host",
  SMTP_PORT: "smtp_port",
  SMTP_USER: "smtp_user",
  SMTP_FROM: "smtp_from",
  SMTP_SECURE: "smtp_secure",
  SMTP_PASSWORD_ENC: "smtp_password_encrypted",
  SMTP_PASSWORD_IV: "smtp_password_iv",
  RUM_ENABLED: "rum_enabled",
  RUM_APPLICATION_ID: "rum_application_id",
  RUM_CLIENT_TOKEN: "rum_client_token",
  RUM_SITE: "rum_site",
  SETUP_COMPLETE: "setup_complete",
} as const;

export const DEFAULT_SETTINGS: Array<{ key: string; value: string }> = [
  { key: SETTING_KEYS.HOUSEHOLD_NAME, value: "Our Family" },
  { key: SETTING_KEYS.COMPLEXITY_WEEKDAY_MAX, value: "2" },
  { key: SETTING_KEYS.COMPLEXITY_WEEKEND_MAX, value: "4" },
  {
    key: SETTING_KEYS.NUTRITION_GOALS,
    value: JSON.stringify({
      vegetable_per_week: 5,
      protein_per_week: 4,
      grain_per_week: 5,
    }),
  },
  { key: SETTING_KEYS.GCAL_ENABLED, value: "0" },
  { key: SETTING_KEYS.GCAL_CALENDAR_ID, value: "primary" },
  { key: SETTING_KEYS.GCAL_MEAL_TIME, value: "18:30" },
  { key: SETTING_KEYS.GCAL_PREP_REMINDER_MINS, value: "30" },
  { key: SETTING_KEYS.SETUP_COMPLETE, value: "0" },
];
