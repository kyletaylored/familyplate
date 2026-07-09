import { eq } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { settings, SETTING_KEYS } from "@/lib/db/schema";
import { getSetting, setSetting } from "@/lib/db/settings";
import { encryptSecret, decryptSecret } from "@/lib/crypto";

export interface GoogleOAuthCredentials {
  clientId: string;
  clientSecret: string;
}

export async function storeGoogleOAuthCredentials(
  clientId: string,
  clientSecret: string,
): Promise<void> {
  const id = encryptSecret(clientId);
  const secret = encryptSecret(clientSecret);
  await setSetting(SETTING_KEYS.GOOGLE_OAUTH_CLIENT_ID_ENC, id.encrypted);
  await setSetting(SETTING_KEYS.GOOGLE_OAUTH_CLIENT_ID_IV, id.iv);
  await setSetting(SETTING_KEYS.GOOGLE_OAUTH_CLIENT_SECRET_ENC, secret.encrypted);
  await setSetting(SETTING_KEYS.GOOGLE_OAUTH_CLIENT_SECRET_IV, secret.iv);
}

export async function clearGoogleOAuthOverride(): Promise<void> {
  await db.delete(settings).where(eq(settings.key, SETTING_KEYS.GOOGLE_OAUTH_CLIENT_ID_ENC));
  await db.delete(settings).where(eq(settings.key, SETTING_KEYS.GOOGLE_OAUTH_CLIENT_ID_IV));
  await db.delete(settings).where(eq(settings.key, SETTING_KEYS.GOOGLE_OAUTH_CLIENT_SECRET_ENC));
  await db.delete(settings).where(eq(settings.key, SETTING_KEYS.GOOGLE_OAUTH_CLIENT_SECRET_IV));
}

async function retrieveGoogleOAuthOverride(): Promise<GoogleOAuthCredentials | null> {
  const [idEnc, idIv, secretEnc, secretIv] = await Promise.all([
    getSetting(SETTING_KEYS.GOOGLE_OAUTH_CLIENT_ID_ENC),
    getSetting(SETTING_KEYS.GOOGLE_OAUTH_CLIENT_ID_IV),
    getSetting(SETTING_KEYS.GOOGLE_OAUTH_CLIENT_SECRET_ENC),
    getSetting(SETTING_KEYS.GOOGLE_OAUTH_CLIENT_SECRET_IV),
  ]);
  if (!idEnc || !idIv || !secretEnc || !secretIv) return null;
  return {
    clientId: decryptSecret(idEnc, idIv),
    clientSecret: decryptSecret(secretEnc, secretIv),
  };
}

// DB-stored credentials (set via Settings > Integrations) take precedence
// over GOOGLE_CLIENT_ID/SECRET so an admin can configure or replace them
// without editing .env or restarting the container.
export async function getGoogleOAuthCredentials(): Promise<GoogleOAuthCredentials | null> {
  const override = await retrieveGoogleOAuthOverride();
  if (override) return override;

  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  if (!clientId || !clientSecret) return null;
  return { clientId, clientSecret };
}

export async function getGoogleOAuthSource(): Promise<"database" | "env" | "none"> {
  const override = await retrieveGoogleOAuthOverride();
  if (override) return "database";
  if (process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET) return "env";
  return "none";
}
