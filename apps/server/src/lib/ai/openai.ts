import { SETTING_KEYS } from "@/lib/db/schema";
import { getSetting, setSetting } from "@/lib/db/settings";
import { db } from "@/lib/db/client";
import { settings } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { encryptSecret, decryptSecret } from "@/lib/crypto";

export async function storeOpenAIKey(apiKey: string): Promise<void> {
  const { encrypted, iv } = encryptSecret(apiKey);
  await setSetting(SETTING_KEYS.OPENAI_API_KEY_ENC, encrypted);
  await setSetting(SETTING_KEYS.OPENAI_API_KEY_IV, iv);
}

export async function retrieveOpenAIKey(): Promise<string | null> {
  const [encHex, ivHex] = await Promise.all([
    getSetting(SETTING_KEYS.OPENAI_API_KEY_ENC),
    getSetting(SETTING_KEYS.OPENAI_API_KEY_IV),
  ]);
  if (!encHex || !ivHex) return null;
  return decryptSecret(encHex, ivHex);
}

export async function validateOpenAIKey(apiKey: string): Promise<boolean> {
  try {
    const response = await fetch("https://api.openai.com/v1/models", {
      headers: { Authorization: `Bearer ${apiKey}` },
    });
    return response.ok;
  } catch {
    return false;
  }
}

export async function clearOpenAIKey(): Promise<void> {
  await db.delete(settings).where(eq(settings.key, SETTING_KEYS.OPENAI_API_KEY_ENC));
  await db.delete(settings).where(eq(settings.key, SETTING_KEYS.OPENAI_API_KEY_IV));
}
