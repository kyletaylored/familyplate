import { type NextRequest, NextResponse } from "next/server";
import { DigitizeEventRequestSchema, DigitizedEventSchema } from "@home-cms/shared";
import { requireAuth } from "@/lib/auth/middleware";
import { retrieveGeminiKey } from "@/lib/ai/gemini";
import { buildDigitizeEventPrompt } from "@/lib/ai/calendarPromptBuilder";
import { ok, err } from "@/lib/api/response";
import { ErrorCodes } from "@/lib/api/errors";

const GEMINI_ENDPOINT =
  "https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent";

// Extracts a calendar event from a photo and/or pasted text — returns the
// extracted event for an editable confirm step, exactly like AI recipe
// generation (/api/ai/generate) returns a recipe rather than saving it
// directly. The client is responsible for the actual
// POST /api/calendar-events once the user confirms.
export async function POST(request: NextRequest) {
  const authResult = await requireAuth(request);
  if (authResult instanceof Response) return authResult;

  const body = await request.json().catch(() => null);
  const parsed = DigitizeEventRequestSchema.safeParse(body);
  if (!parsed.success) {
    return err(ErrorCodes.VALIDATION_ERROR, parsed.error.message, 400);
  }

  const apiKey = await retrieveGeminiKey();
  if (!apiKey) {
    return err(ErrorCodes.AI_NOT_CONFIGURED, "Gemini API key is not configured", 400);
  }

  const { system, user } = buildDigitizeEventPrompt(parsed.data.text);

  const userParts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [
    { text: user },
  ];
  if (parsed.data.imageBase64) {
    userParts.push({
      inlineData: {
        mimeType: parsed.data.imageMimeType ?? "image/jpeg",
        data: parsed.data.imageBase64,
      },
    });
  }

  const geminiResponse = await fetch(`${GEMINI_ENDPOINT}?key=${apiKey}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: system }] },
      contents: [{ role: "user", parts: userParts }],
    }),
  });

  if (!geminiResponse.ok) {
    return err(ErrorCodes.AI_PARSE_FAILED, "Gemini request failed", 502);
  }

  const geminiJson = await geminiResponse.json();
  const rawText: string | undefined = geminiJson?.candidates?.[0]?.content?.parts?.[0]?.text;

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

  const validated = DigitizedEventSchema.safeParse(parsedJson);
  if (!validated.success) {
    return NextResponse.json(
      {
        data: { raw: rawText },
        error: { code: ErrorCodes.AI_PARSE_FAILED, message: validated.error.message },
      },
      { status: 422 },
    );
  }

  return ok({ event: validated.data, raw: rawText });
}
