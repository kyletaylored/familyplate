import type { z } from "zod";
import {
  LoginRequestSchema,
  AuthTokensSchema,
  UserSchema,
  AvoidanceFlagSchema,
  RecipeSchema,
  CreateRecipeSchema,
  UpdateRecipeSchema,
  IngredientSchema,
  RecipeComponentSchema,
  CatalogItemSchema,
  CreateCatalogItemSchema,
  MealRatingSchema,
  CreateMealRatingSchema,
  MealPlanSchema,
  MealPlanEntrySchema,
  CreateEntrySchema,
  UpdateEntrySchema,
  ShoppingItemSchema,
  ShoppingListSchema,
  AvoidanceSchema,
  CreateAvoidanceSchema,
  FamilyMemberSchema,
  CreateFamilyMemberSchema,
  UpdateFamilyMemberSchema,
  KidsPickSchema,
  CreateKidsPickSchema,
  KidsPickWithRecipeSchema,
  GenerateRecipeRequestSchema,
  GeneratedRecipeSchema,
  PexelsPhotoSchema,
} from "./schemas";

export type LoginRequest = z.infer<typeof LoginRequestSchema>;
export type AuthTokens = z.infer<typeof AuthTokensSchema>;
export type User = z.infer<typeof UserSchema>;
export type AvoidanceFlag = z.infer<typeof AvoidanceFlagSchema>;
export type Recipe = z.infer<typeof RecipeSchema>;
export type CreateRecipe = z.infer<typeof CreateRecipeSchema>;
export type UpdateRecipe = z.infer<typeof UpdateRecipeSchema>;
export type Ingredient = z.infer<typeof IngredientSchema>;
export type RecipeComponent = z.infer<typeof RecipeComponentSchema>;
export type CatalogItem = z.infer<typeof CatalogItemSchema>;
export type CreateCatalogItem = z.infer<typeof CreateCatalogItemSchema>;
export type MealRating = z.infer<typeof MealRatingSchema>;
export type CreateMealRating = z.infer<typeof CreateMealRatingSchema>;
export type MealPlan = z.infer<typeof MealPlanSchema>;
export type MealPlanEntry = z.infer<typeof MealPlanEntrySchema>;
export type CreateEntry = z.infer<typeof CreateEntrySchema>;
export type UpdateEntry = z.infer<typeof UpdateEntrySchema>;
export type ShoppingItem = z.infer<typeof ShoppingItemSchema>;
export type ShoppingList = z.infer<typeof ShoppingListSchema>;
export type Avoidance = z.infer<typeof AvoidanceSchema>;
export type CreateAvoidance = z.infer<typeof CreateAvoidanceSchema>;
export type FamilyMember = z.infer<typeof FamilyMemberSchema>;
export type CreateFamilyMember = z.infer<typeof CreateFamilyMemberSchema>;
export type UpdateFamilyMember = z.infer<typeof UpdateFamilyMemberSchema>;
export type KidsPick = z.infer<typeof KidsPickSchema>;
export type CreateKidsPick = z.infer<typeof CreateKidsPickSchema>;
export type KidsPickWithRecipe = z.infer<typeof KidsPickWithRecipeSchema>;
export type GenerateRecipeRequest = z.infer<typeof GenerateRecipeRequestSchema>;
export type GeneratedRecipe = z.infer<typeof GeneratedRecipeSchema>;
export type PexelsPhoto = z.infer<typeof PexelsPhotoSchema>;
