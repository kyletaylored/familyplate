import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth/session";
import { hasRole } from "@/lib/auth/rbac";
import { db } from "@/lib/db/client";
import { settings as settingsTable, SETTING_KEYS } from "@/lib/db/schema";
import { getGoogleOAuthSource } from "@/lib/auth/google-oauth-settings";
import { isSmtpConfigured } from "@/lib/email/smtp-settings";
import { SettingsForm } from "./settings-form";

const NEVER_SEND_TO_CLIENT: string[] = [
  SETTING_KEYS.KIDS_MODE_PIN_HASH,
  SETTING_KEYS.GEMINI_API_KEY_ENC,
  SETTING_KEYS.GEMINI_API_KEY_IV,
  SETTING_KEYS.PEXELS_API_KEY_ENC,
  SETTING_KEYS.PEXELS_API_KEY_IV,
  SETTING_KEYS.GOOGLE_OAUTH_CLIENT_ID_ENC,
  SETTING_KEYS.GOOGLE_OAUTH_CLIENT_ID_IV,
  SETTING_KEYS.GOOGLE_OAUTH_CLIENT_SECRET_ENC,
  SETTING_KEYS.GOOGLE_OAUTH_CLIENT_SECRET_IV,
  SETTING_KEYS.SMTP_PASSWORD_ENC,
  SETTING_KEYS.SMTP_PASSWORD_IV,
];

export default async function SettingsPage() {
  const user = await requireUser();
  if (!hasRole(user, "admin")) redirect("/planner");

  const allSettings = await db.select().from(settingsTable);

  const settingsMap: Record<string, string> = {};
  for (const row of allSettings) {
    if (!NEVER_SEND_TO_CLIENT.includes(row.key)) {
      settingsMap[row.key] = row.value ?? "";
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-8">
      <h1 className="flex items-center gap-2 text-lg font-semibold">
        <span aria-hidden>🌿</span> Settings
      </h1>

      <SettingsForm
        initial={settingsMap}
        googleOAuthSource={await getGoogleOAuthSource()}
        smtpConfigured={await isSmtpConfigured()}
        otelStatus={{
          enabled: process.env.OTEL_ENABLED === "1",
          endpoint: process.env.OTEL_EXPORTER_OTLP_ENDPOINT ?? null,
        }}
      />
    </div>
  );
}
