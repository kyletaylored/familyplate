import { SETTING_KEYS } from "@/lib/db/schema";
import { getSetting, setSetting } from "@/lib/db/settings";
import { db } from "@/lib/db/client";
import { settings } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { encryptSecret, decryptSecret } from "@/lib/crypto";

export async function storeAnthropicKey(apiKey: string): Promise<void> {
  const { encrypted, iv } = encryptSecret(apiKey);
  await setSetting(SETTING_KEYS.ANTHROPIC_API_KEY_ENC, encrypted);
  await setSetting(SETTING_KEYS.ANTHROPIC_API_KEY_IV, iv);
}

export async function retrieveAnthropicKey(): Promise<string | null> {
  const [encHex, ivHex] = await Promise.all([
    getSetting(SETTING_KEYS.ANTHROPIC_API_KEY_ENC),
    getSetting(SETTING_KEYS.ANTHROPIC_API_KEY_IV),
  ]);
  if (!encHex || !ivHex) return null;
  return decryptSecret(encHex, ivHex);
}

export async function validateAnthropicKey(apiKey: string): Promise<boolean> {
  try {
    // Anthropic has no lightweight "list models"/"whoami" endpoint — a
    // minimal 1-token message is the standard way to cheaply verify a key,
    // mirroring Gemini's own validate-by-generating approach.
    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: "claude-3-5-haiku-20241022",
        max_tokens: 1,
        messages: [{ role: "user", content: "hi" }],
      }),
    });
    return response.ok;
  } catch {
    return false;
  }
}

export async function clearAnthropicKey(): Promise<void> {
  await db.delete(settings).where(eq(settings.key, SETTING_KEYS.ANTHROPIC_API_KEY_ENC));
  await db.delete(settings).where(eq(settings.key, SETTING_KEYS.ANTHROPIC_API_KEY_IV));
}
