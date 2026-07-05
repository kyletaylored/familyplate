import { type NextRequest, NextResponse } from "next/server";
import { like } from "drizzle-orm";
import {
  GenerateRecipeRequestSchema,
  GeneratedRecipeSchema,
} from "@familyplate/shared";
import { requireAuth } from "@/lib/auth/middleware";
import { retrieveGeminiKey } from "@/lib/ai/gemini";
import { buildRecipePrompt } from "@/lib/ai/prompt-builder";
import { db } from "@/lib/db/client";
import { ingredientCatalog } from "@/lib/db/schema";
import { ok, err } from "@/lib/api/response";
import { ErrorCodes } from "@/lib/api/errors";

const GEMINI_ENDPOINT =
  "https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent";

export async function POST(request: NextRequest) {
  const authResult = await requireAuth(request);
  if (authResult instanceof Response) return authResult;

  const body = await request.json().catch(() => null);
  const parsed = GenerateRecipeRequestSchema.safeParse(body);
  if (!parsed.success) {
    return err(ErrorCodes.VALIDATION_ERROR, parsed.error.message, 400);
  }

  const apiKey = await retrieveGeminiKey();
  if (!apiKey) {
    return err(ErrorCodes.AI_NOT_CONFIGURED, "Gemini API key is not configured", 400);
  }

  const { system, user } = await buildRecipePrompt({
    userPrompt: parsed.data.prompt,
    constraints: parsed.data.constraints,
    cuisine: parsed.data.cuisine,
    excludeRecipeNames: parsed.data.excludeRecipeNames,
  });

  const geminiResponse = await fetch(`${GEMINI_ENDPOINT}?key=${apiKey}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: system }] },
      contents: [{ role: "user", parts: [{ text: user }] }],
    }),
  });

  if (!geminiResponse.ok) {
    return err(ErrorCodes.AI_PARSE_FAILED, "Gemini request failed", 502);
  }

  const geminiJson = await geminiResponse.json();
  const rawText: string | undefined =
    geminiJson?.candidates?.[0]?.content?.parts?.[0]?.text;

  if (!rawText) {
    return err(ErrorCodes.AI_PARSE_FAILED, "No text returned from Gemini", 502);
  }

  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(rawText);
  } catch {
    return NextResponse.json(
      {
        data: { raw: rawText },
        error: { code: ErrorCodes.AI_PARSE_FAILED, message: "Failed to parse AI response as JSON" },
      },
      { status: 422 },
    );
  }

  const validated = GeneratedRecipeSchema.safeParse(parsedJson);
  if (!validated.success) {
    return NextResponse.json(
      {
        data: { raw: rawText },
        error: { code: ErrorCodes.AI_PARSE_FAILED, message: validated.error.message },
      },
      { status: 422 },
    );
  }

  const ingredientsWithCatalogMatch = await Promise.all(
    validated.data.ingredients.map(async (ingredient) => {
      const normalized = ingredient.name.toLowerCase().trim();
      const matches = await db
        .select()
        .from(ingredientCatalog)
        .where(like(ingredientCatalog.nameNormalized, `%${normalized}%`))
        .limit(1);
      return { ...ingredient, catalogMatch: matches[0] ?? null };
    }),
  );

  const recipe = {
    name: validated.data.name,
    description: validated.data.description,
    instructions: validated.data.instructions,
    servings: validated.data.servings,
    prepMinutes: validated.data.prep_minutes,
    cookMinutes: validated.data.cook_minutes,
    complexity: validated.data.complexity,
    kidFriendly: validated.data.kid_friendly ? 1 : 0,
    cuisine: validated.data.cuisine,
    foodGroups: validated.data.food_groups,
    tags: validated.data.tags,
    source: "ai" as const,
    ingredients: ingredientsWithCatalogMatch,
  };

  return ok({ recipe, raw: rawText });
}
