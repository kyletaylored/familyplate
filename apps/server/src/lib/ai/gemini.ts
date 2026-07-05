import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
import { SETTING_KEYS } from "@/lib/db/schema";
import { getSetting, setSetting } from "@/lib/db/settings";
import { db } from "@/lib/db/client";
import { settings } from "@/lib/db/schema";
import { eq } from "drizzle-orm";

function getEncryptionKey(): Buffer {
  const hex = process.env.ENCRYPTION_KEY;
  if (!hex) throw new Error("ENCRYPTION_KEY is not set");
  const key = Buffer.from(hex, "hex");
  if (key.length !== 32) throw new Error("ENCRYPTION_KEY must be 32 bytes hex-encoded");
  return key;
}

export async function storeGeminiKey(apiKey: string): Promise<void> {
  const key = getEncryptionKey();
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const encrypted = Buffer.concat([cipher.update(apiKey, "utf8"), cipher.final()]);
  const authTag = cipher.getAuthTag();

  const payload = Buffer.concat([encrypted, authTag]).toString("hex");
  await setSetting(SETTING_KEYS.GEMINI_API_KEY_ENC, payload);
  await setSetting(SETTING_KEYS.GEMINI_API_KEY_IV, iv.toString("hex"));
}

export async function retrieveGeminiKey(): Promise<string | null> {
  const [encHex, ivHex] = await Promise.all([
    getSetting(SETTING_KEYS.GEMINI_API_KEY_ENC),
    getSetting(SETTING_KEYS.GEMINI_API_KEY_IV),
  ]);
  if (!encHex || !ivHex) return null;

  const key = getEncryptionKey();
  const iv = Buffer.from(ivHex, "hex");
  const payload = Buffer.from(encHex, "hex");
  const authTag = payload.subarray(payload.length - 16);
  const encrypted = payload.subarray(0, payload.length - 16);

  const decipher = createDecipheriv("aes-256-gcm", key, iv);
  decipher.setAuthTag(authTag);
  const decrypted = Buffer.concat([decipher.update(encrypted), decipher.final()]);
  return decrypted.toString("utf8");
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
