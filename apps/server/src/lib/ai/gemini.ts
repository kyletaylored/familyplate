import { SETTING_KEYS } from "@/lib/db/schema";
import { getSetting, setSetting } from "@/lib/db/settings";
import { db } from "@/lib/db/client";
import { settings } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { encryptSecret, decryptSecret } from "@/lib/crypto";

export async function storeGeminiKey(apiKey: string): Promise<void> {
  const { encrypted, iv } = encryptSecret(apiKey);
  await setSetting(SETTING_KEYS.GEMINI_API_KEY_ENC, encrypted);
  await setSetting(SETTING_KEYS.GEMINI_API_KEY_IV, iv);
}

export async function retrieveGeminiKey(): Promise<string | null> {
  const [encHex, ivHex] = await Promise.all([
    getSetting(SETTING_KEYS.GEMINI_API_KEY_ENC),
    getSetting(SETTING_KEYS.GEMINI_API_KEY_IV),
  ]);
  if (!encHex || !ivHex) return null;
  return decryptSecret(encHex, ivHex);
}

export async function validateGeminiKey(apiKey: string): Promise<boolean> {
  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ role: "user", parts: [{ text: "hi" }] }],
          generationConfig: { maxOutputTokens: 1 },
        }),
      },
    );
    return response.ok;
  } catch {
    return false;
  }
}

export async function clearGeminiKey(): Promise<void> {
  await db.delete(settings).where(eq(settings.key, SETTING_KEYS.GEMINI_API_KEY_ENC));
  await db.delete(settings).where(eq(settings.key, SETTING_KEYS.GEMINI_API_KEY_IV));
}
