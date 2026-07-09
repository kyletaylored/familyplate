import { z } from "zod";
import { INGREDIENT_CATEGORIES, MEAL_SLOTS } from "./constants";

// Auth
export const LoginRequestSchema = z.object({
  username: z.string(),
  password: z.string(),
});
export const AuthTokensSchema = z.object({
  accessToken: z.string(),
  refreshToken: z.string(),
});
export const ForgotPasswordRequestSchema = z.object({
  identifier: z.string().min(1), // username or email
});
export const ResetPasswordRequestSchema = z.object({
  token: z.string().min(1),
  newPassword: z.string().min(8),
});
export const UserSchema = z.object({
  id: z.string(),
  name: z.string(),
  username: z.string(),
  role: z.string(),
  email: z.string().email().nullable(),
  avatarUrl: z.string().nullable(),
});
export const UpdateProfileSchema = z.object({
  name: z.string().min(1).optional(),
  email: z.string().email().nullable().optional(),
  currentPassword: z.string().optional(),
  newPassword: z.string().min(8).optional(),
});

// User management (admin only) — distinct from UpdateProfileSchema, which is
// the self-service "edit my own account" shape and never touches role.
export const ROLES = ["admin", "family_manager", "household_member"] as const;
export const CreateUserSchema = z.object({
  name: z.string().min(1),
  username: z.string().min(1),
  password: z.string().min(8),
  role: z.enum(ROLES),
  email: z.string().email().nullable().optional(),
  familyMemberId: z.string().optional(), // link to an existing loginless member instead of creating a new one
});
export const AdminUpdateUserSchema = z.object({
  name: z.string().min(1).optional(),
  email: z.string().email().nullable().optional(),
  role: z.enum(ROLES).optional(),
  password: z.string().min(8).optional(), // admin-initiated reset, sets directly (no current-password check)
});

// Avoidance flags (computed, not stored) — declared before RecipeSchema, which references it
export const AvoidanceFlagSchema = z.object({
  memberId: z.string(),
  memberName: z.string(),
  avoidanceValue: z.string(),
  severity: z.enum(["dislike", "avoid"]),
});

// Recipes
export const RecipeSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string().nullable(),
  instructions: z.string().nullable(),
  servings: z.number(),
  prepMinutes: z.number().nullable(),
  cookMinutes: z.number().nullable(),
  complexity: z.number().min(1).max(5).nullable(),
  kidFriendly: z.number(),
  cuisine: z.string().nullable(),
  foodGroups: z.array(z.string()),
  tags: z.array(z.string()),
  source: z.string(),
  imageUrl: z.string().nullable(),
  createdByMemberId: z.string().nullable(),
  createdAt: z.string(),
  updatedAt: z.string(),
  // Computed fields included in GET responses:
  avgRating: z.number().nullable().optional(),
  avoidanceFlags: z.array(AvoidanceFlagSchema).optional(),
});
export const CreateRecipeSchema = RecipeSchema.omit({
  id: true,
  createdByMemberId: true, // derived server-side from the authenticated user
  createdAt: true,
  updatedAt: true,
  avgRating: true,
  avoidanceFlags: true,
}).extend({
  imageUrl: z.string().nullable().optional(),
});
export const UpdateRecipeSchema = CreateRecipeSchema.partial();

// Ingredients
export const IngredientSchema = z.object({
  id: z.string(),
  recipeId: z.string(),
  catalogId: z.string(),
  componentId: z.string().nullable(),
  quantity: z.string().nullable(),
  optional: z.number(),
  // Joined from catalog:
  name: z.string(),
  nameNormalized: z.string(),
  category: z.string(),
});

// Recipe components
export const RecipeComponentSchema = z.object({
  id: z.string(),
  recipeId: z.string(),
  role: z.string(),
  label: z.string(),
  swappable: z.number(),
  sortOrder: z.number(),
});

// Catalog
export const CatalogItemSchema = z.object({
  id: z.string(),
  name: z.string(),
  nameNormalized: z.string(),
  category: z.string(),
  isBuiltin: z.number(),
});
export const CreateCatalogItemSchema = z.object({
  name: z.string().min(1),
  category: z.enum(INGREDIENT_CATEGORIES),
});

// Meal ratings
export const MealRatingSchema = z.object({
  id: z.string(),
  recipeId: z.string(),
  rating: z.number().min(1).max(5),
  ratedBy: z.string(),
  ratedByMemberId: z.string().nullable(),
  notes: z.string().nullable(),
  cookedOn: z.string().nullable(),
  createdAt: z.string(),
});
export const CreateMealRatingSchema = z.object({
  rating: z.number().min(1).max(5),
  ratedBy: z.string(),
  ratedByMemberId: z.string().nullable().optional(),
  notes: z.string().optional(),
  cookedOn: z.string(),
});

// Meal plans
export const MealPlanSchema = z.object({
  id: z.string(),
  weekStart: z.string(),
  notes: z.string().nullable(),
  createdAt: z.string(),
});
export const MealPlanEntrySchema = z.object({
  id: z.string(),
  planId: z.string(),
  recipeId: z.string(),
  dayOfWeek: z.number().min(0).max(6),
  mealSlot: z.enum(MEAL_SLOTS),
  complexityOverride: z.number().nullable(),
  gcalEventId: z.string().nullable(),
  // Joined:
  recipe: RecipeSchema.optional(),
});
export const CreateEntrySchema = z.object({
  recipeId: z.string(),
  dayOfWeek: z.number().min(0).max(6),
  mealSlot: z.enum(MEAL_SLOTS),
});
export const UpdateEntrySchema = CreateEntrySchema.partial();

// Shopping list
export const ShoppingItemSchema = z.object({
  name: z.string(),
  quantity: z.string(),
  category: z.string(),
  ambiguous: z.boolean(), // true if quantities couldn't be summed
  sourceRecipes: z.array(z.string()),
});
export const ShoppingListSchema = z.object({
  weekStart: z.string(),
  needToBuy: z.array(ShoppingItemSchema),
  checkPantry: z.array(ShoppingItemSchema),
});

// Family members
export const AvoidanceSchema = z.object({
  id: z.string(),
  memberId: z.string(),
  avoidanceValue: z.string(),
  reason: z.string().nullable(),
  severity: z.enum(["dislike", "avoid"]),
});
export const CreateAvoidanceSchema = z.object({
  avoidanceValue: z.string().min(1),
  severity: z.enum(["dislike", "avoid"]),
  reason: z.string().optional(),
});
export const FamilyMemberSchema = z.object({
  id: z.string(),
  name: z.string(),
  isKid: z.number(),
  avatarColor: z.string(),
  icon: z.string().nullable(),
  userId: z.string().nullable(),
  createdAt: z.string(),
  avoidances: z.array(AvoidanceSchema).optional(),
});
export const CreateFamilyMemberSchema = z.object({
  name: z.string().min(1),
  isKid: z.number(),
  avatarColor: z.string().optional(),
  icon: z.string().optional(),
});
export const UpdateFamilyMemberSchema = CreateFamilyMemberSchema.partial();

// Kids picks
export const KidsPickSchema = z.object({
  id: z.string(),
  recipeId: z.string(),
  memberId: z.string(),
  weekStart: z.string(),
  createdAt: z.string(),
});
export const CreateKidsPickSchema = z.object({
  recipeId: z.string(),
  memberId: z.string(),
  weekStart: z.string(),
});
export const KidsPickWithRecipeSchema = z.object({
  id: z.string(),
  recipeId: z.string(),
  memberId: z.string(),
  memberName: z.string(),
  recipe: RecipeSchema.nullable(),
});

// AI generation
export const GenerateRecipeRequestSchema = z.object({
  prompt: z.string().min(1),
  constraints: z.array(z.string()).default([]),
  cuisine: z.string().default("any"),
  excludeRecipeNames: z.array(z.string()).default([]),
});
export const GeneratedRecipeSchema = z.object({
  name: z.string(),
  description: z.string(),
  servings: z.number(),
  prep_minutes: z.number(),
  cook_minutes: z.number(),
  complexity: z.number().min(1).max(5),
  kid_friendly: z.boolean(),
  cuisine: z.string(),
  food_groups: z.array(z.string()),
  tags: z.array(z.string()),
  ingredients: z.array(
    z.object({
      name: z.string(),
      quantity: z.string(),
      category: z.enum(INGREDIENT_CATEGORIES),
      optional: z.boolean(),
    }),
  ),
  instructions: z.string(),
});

// Settings
export const UpdateSettingsSchema = z.record(z.string(), z.string());
export const GeminiKeyRequestSchema = z.object({
  apiKey: z.string().min(1),
});
export const PexelsKeyRequestSchema = z.object({
  apiKey: z.string().min(1),
});
export const SmtpSettingsRequestSchema = z.object({
  host: z.string().min(1),
  port: z.number().int().min(1).max(65535),
  user: z.string().min(1),
  password: z.string().min(1),
  from: z.string().min(1),
  secure: z.boolean(),
});

// Recipe images
export const PexelsPhotoSchema = z.object({
  id: z.number(),
  url: z.string(),
  thumbnail: z.string(),
  photographer: z.string(),
});

// API response envelope
export const ApiResponseSchema = <T extends z.ZodType>(dataSchema: T) =>
  z.object({
    data: dataSchema.nullable(),
    error: z.object({ code: z.string(), message: z.string() }).nullable(),
  });

// Pagination
export const PaginatedSchema = <T extends z.ZodType>(itemSchema: T) =>
  z.object({
    items: z.array(itemSchema),
    total: z.number(),
    page: z.number(),
    limit: z.number(),
  });
