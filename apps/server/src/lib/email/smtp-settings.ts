import { eq } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { settings, SETTING_KEYS } from "@/lib/db/schema";
import { getSetting, setSetting } from "@/lib/db/settings";
import { encryptSecret, decryptSecret } from "@/lib/crypto";

export interface SmtpSettings {
  host: string;
  port: number;
  user: string;
  password: string;
  from: string;
  secure: boolean;
}

export async function storeSmtpSettings(
  settingsToStore: Omit<SmtpSettings, "password"> & { password: string },
): Promise<void> {
  const { encrypted, iv } = encryptSecret(settingsToStore.password);
  await Promise.all([
    setSetting(SETTING_KEYS.SMTP_HOST, settingsToStore.host),
    setSetting(SETTING_KEYS.SMTP_PORT, String(settingsToStore.port)),
    setSetting(SETTING_KEYS.SMTP_USER, settingsToStore.user),
    setSetting(SETTING_KEYS.SMTP_FROM, settingsToStore.from),
    setSetting(SETTING_KEYS.SMTP_SECURE, settingsToStore.secure ? "1" : "0"),
    setSetting(SETTING_KEYS.SMTP_PASSWORD_ENC, encrypted),
    setSetting(SETTING_KEYS.SMTP_PASSWORD_IV, iv),
  ]);
}

export async function retrieveSmtpSettings(): Promise<SmtpSettings | null> {
  const [host, port, user, from, secure, passwordEnc, passwordIv] = await Promise.all([
    getSetting(SETTING_KEYS.SMTP_HOST),
    getSetting(SETTING_KEYS.SMTP_PORT),
    getSetting(SETTING_KEYS.SMTP_USER),
    getSetting(SETTING_KEYS.SMTP_FROM),
    getSetting(SETTING_KEYS.SMTP_SECURE),
    getSetting(SETTING_KEYS.SMTP_PASSWORD_ENC),
    getSetting(SETTING_KEYS.SMTP_PASSWORD_IV),
  ]);
  if (!host || !port || !user || !from || !passwordEnc || !passwordIv) return null;

  return {
    host,
    port: Number(port),
    user,
    from,
    secure: secure === "1",
    password: decryptSecret(passwordEnc, passwordIv),
  };
}

export async function isSmtpConfigured(): Promise<boolean> {
  return (await retrieveSmtpSettings()) !== null;
}

export async function clearSmtpSettings(): Promise<void> {
  await Promise.all(
    [
      SETTING_KEYS.SMTP_HOST,
      SETTING_KEYS.SMTP_PORT,
      SETTING_KEYS.SMTP_USER,
      SETTING_KEYS.SMTP_FROM,
      SETTING_KEYS.SMTP_SECURE,
      SETTING_KEYS.SMTP_PASSWORD_ENC,
      SETTING_KEYS.SMTP_PASSWORD_IV,
    ].map((key) => db.delete(settings).where(eq(settings.key, key))),
  );
}
