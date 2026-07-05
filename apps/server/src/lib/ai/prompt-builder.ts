import { eq } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { familyMembers, memberAvoidances } from "@/lib/db/schema";

const SYSTEM_INSTRUCTION =
  "You are a family recipe generator. Return ONLY a valid JSON object. No explanation, no markdown fences, no preamble, no trailing text. Your entire response must be parseable by JSON.parse() with no preprocessing.";

async function formatAvoidances(): Promise<string> {
  const members = await db.select().from(familyMembers);
  const parts: string[] = [];

  for (const member of members) {
    const avoidances = await db
      .select()
      .from(memberAvoidances)
      .where(eq(memberAvoidances.memberId, member.id));
    const avoidValues = avoidances
      .filter((a) => a.severity === "avoid")
      .map((a) => `avoid ${a.avoidanceValue}`);
    if (avoidValues.length > 0) {
      parts.push(`${member.name}: ${avoidValues.join(", ")}`);
    }
  }

  return parts.join(" | ");
}

export async function buildRecipePrompt(params: {
  userPrompt: string;
  constraints: string[];
  cuisine: string;
  excludeRecipeNames: string[];
}): Promise<{ system: string; user: string }> {
  const avoidances = await formatAvoidances();
  const constraintsCsv = params.constraints.join(", ");
  const excludeNamesCsv = params.excludeRecipeNames.join(", ");

  const user = `Generate a recipe matching this request: ${params.userPrompt}

Constraints to apply: ${constraintsCsv}
Cuisine: ${params.cuisine} (use "any" if not specified — choose freely)
Family avoidances — do not include any of these ingredients: ${avoidances}
Do not suggest any meal with these names: ${excludeNamesCsv}

Return this exact JSON shape and nothing else:
{
  "name": "string",
  "description": "string (1-2 friendly sentences)",
  "servings": number,
  "prep_minutes": number,
  "cook_minutes": number,
  "complexity": number (1=open a can or heat, 2=simple one-pan, 3=moderate skill, 4=multiple components, 5=advanced technique),
  "kid_friendly": boolean,
  "cuisine": "string (one of: american|chinese|japanese|korean|thai|indian|mexican|italian|mediterranean|french|greek|middle-eastern|latin-american|bbq|asian|other)",
  "food_groups": ["string"] (subset of: protein|vegetable|grain|dairy|fruit|fat),
  "tags": ["string"],
  "ingredients": [
    {
      "name": "string",
      "quantity": "string",
      "category": "staple|spice|pantry|fresh|protein|grain|dairy|other",
      "optional": boolean
    }
  ],
  "instructions": "string (markdown, numbered steps, written for a home cook)"
}`;

  return { system: SYSTEM_INSTRUCTION, user };
}
