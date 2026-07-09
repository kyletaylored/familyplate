"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { useToast } from "@/components/ui/use-toast";

type ResetMode = "data-only" | "full" | null;

const RESET_COPY: Record<Exclude<ResetMode, null>, { title: string; description: string }> = {
  "data-only": {
    title: "Reset household data",
    description:
      "Deletes all recipes, meal plans, family members, and their photos. Keeps your login and integrations (API keys, Google, etc).",
  },
  full: {
    title: "Full factory reset",
    description:
      "Deletes everything — recipes, meal plans, family members, logins, and all settings — and returns the app to first-run setup.",
  },
};

type GoogleOAuthSource = "database" | "env" | "none";

export function SettingsForm({
  initial,
  googleOAuthSource,
  smtpConfigured,
  otelStatus,
}: {
  initial: Record<string, string>;
  googleOAuthSource: GoogleOAuthSource;
  smtpConfigured: boolean;
  otelStatus: { enabled: boolean; endpoint: string | null };
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [householdName, setHouseholdName] = useState(initial.household_name ?? "");
  const [weekdayMax, setWeekdayMax] = useState(initial.complexity_weekday_max ?? "2");
  const [weekendMax, setWeekendMax] = useState(initial.complexity_weekend_max ?? "4");
  const [geminiKey, setGeminiKey] = useState("");
  const [pexelsKey, setPexelsKey] = useState("");
  const [googleClientId, setGoogleClientId] = useState("");
  const [googleClientSecret, setGoogleClientSecret] = useState("");
  const [oauthSource, setOauthSource] = useState<GoogleOAuthSource>(googleOAuthSource);
  const [savingOAuth, setSavingOAuth] = useState(false);
  const [smtpHost, setSmtpHost] = useState("");
  const [smtpPort, setSmtpPort] = useState("587");
  const [smtpUser, setSmtpUser] = useState("");
  const [smtpPassword, setSmtpPassword] = useState("");
  const [smtpFrom, setSmtpFrom] = useState("");
  const [smtpSecure, setSmtpSecure] = useState(false);
  const [isSmtpConfigured, setIsSmtpConfigured] = useState(smtpConfigured);
  const [savingSmtp, setSavingSmtp] = useState(false);
  const [testingSmtp, setTestingSmtp] = useState(false);
  const [rumEnabled, setRumEnabled] = useState(initial.rum_enabled === "1");
  const [rumApplicationId, setRumApplicationId] = useState(initial.rum_application_id ?? "");
  const [rumClientToken, setRumClientToken] = useState(initial.rum_client_token ?? "");
  const [rumSite, setRumSite] = useState(initial.rum_site || "datadoghq.com");
  const [savingRum, setSavingRum] = useState(false);
  const [kidsPin, setKidsPin] = useState("");
  const [saving, setSaving] = useState(false);
  const [resetMode, setResetMode] = useState<ResetMode>(null);
  const [resetConfirm, setResetConfirm] = useState("");
  const [resetting, setResetting] = useState(false);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const res = await fetch("/api/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        household_name: householdName,
        complexity_weekday_max: weekdayMax,
        complexity_weekend_max: weekendMax,
      }),
    });
    setSaving(false);
    if (!res.ok) {
      toast({ title: "Failed to save settings", variant: "destructive" });
      return;
    }
    toast({ title: "Settings saved" });
  }

  async function handleSaveGeminiKey() {
    if (!geminiKey.trim()) return;
    const res = await fetch("/api/settings/gemini-key", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ apiKey: geminiKey }),
    });
    const json = await res.json();
    if (!res.ok || !json.data?.valid) {
      toast({ title: "That Gemini API key didn't validate", variant: "destructive" });
      return;
    }
    setGeminiKey("");
    toast({ title: "Gemini API key saved" });
  }

  async function handleSavePexelsKey() {
    if (!pexelsKey.trim()) return;
    const res = await fetch("/api/settings/pexels-key", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ apiKey: pexelsKey }),
    });
    const json = await res.json();
    if (!res.ok || !json.data?.valid) {
      toast({ title: "That Pexels API key didn't validate", variant: "destructive" });
      return;
    }
    setPexelsKey("");
    toast({ title: "Pexels API key saved" });
  }

  async function handleSaveGoogleOAuth() {
    if (!googleClientId.trim() || !googleClientSecret.trim()) return;
    setSavingOAuth(true);
    const res = await fetch("/api/settings/google-oauth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ clientId: googleClientId, clientSecret: googleClientSecret }),
    });
    setSavingOAuth(false);
    if (!res.ok) {
      toast({ title: "Failed to save Google OAuth credentials", variant: "destructive" });
      return;
    }
    setGoogleClientId("");
    setGoogleClientSecret("");
    setOauthSource("database");
    toast({ title: "Google OAuth credentials saved" });
  }

  async function handleClearGoogleOAuth() {
    setSavingOAuth(true);
    const res = await fetch("/api/settings/google-oauth", { method: "DELETE" });
    setSavingOAuth(false);
    if (!res.ok) {
      toast({ title: "Failed to revert to .env", variant: "destructive" });
      return;
    }
    const json = await res.json();
    setOauthSource(json.data.source);
    toast({ title: "Reverted to .env credentials" });
  }

  async function handleSaveSmtp() {
    const port = Number(smtpPort);
    if (!smtpHost.trim() || !smtpUser.trim() || !smtpPassword.trim() || !smtpFrom.trim() || !port) return;
    setSavingSmtp(true);
    const res = await fetch("/api/settings/smtp", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        host: smtpHost,
        port,
        user: smtpUser,
        password: smtpPassword,
        from: smtpFrom,
        secure: smtpSecure,
      }),
    });
    setSavingSmtp(false);
    if (!res.ok) {
      toast({ title: "Failed to save SMTP settings", variant: "destructive" });
      return;
    }
    setSmtpPassword("");
    setIsSmtpConfigured(true);
    toast({ title: "SMTP settings saved" });
  }

  async function handleClearSmtp() {
    setSavingSmtp(true);
    const res = await fetch("/api/settings/smtp", { method: "DELETE" });
    setSavingSmtp(false);
    if (!res.ok) {
      toast({ title: "Failed to clear SMTP settings", variant: "destructive" });
      return;
    }
    setIsSmtpConfigured(false);
    toast({ title: "SMTP settings cleared" });
  }

  async function handleTestSmtp() {
    setTestingSmtp(true);
    const res = await fetch("/api/settings/smtp/test", { method: "POST" });
    setTestingSmtp(false);
    const json = await res.json();
    if (!res.ok) {
      toast({ title: json?.error?.message ?? "Test email failed", variant: "destructive" });
      return;
    }
    toast({ title: "Test email sent — check your inbox" });
  }

  async function handleSaveRum() {
    setSavingRum(true);
    const res = await fetch("/api/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        rum_enabled: rumEnabled ? "1" : "0",
        rum_application_id: rumApplicationId,
        rum_client_token: rumClientToken,
        rum_site: rumSite,
      }),
    });
    setSavingRum(false);
    if (!res.ok) {
      toast({ title: "Failed to save RUM settings", variant: "destructive" });
      return;
    }
    toast({ title: "RUM settings saved — takes effect on next page load" });
  }

  async function handleSaveKidsPin() {
    if (!/^\d{4,6}$/.test(kidsPin)) {
      toast({ title: "PIN must be 4-6 digits", variant: "destructive" });
      return;
    }
    const res = await fetch("/api/settings/kids-pin", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pin: kidsPin }),
    });
    if (!res.ok) {
      toast({ title: "Failed to save PIN", variant: "destructive" });
      return;
    }
    setKidsPin("");
    toast({ title: "Kids mode PIN saved" });
  }

  async function handleFactoryReset() {
    if (!resetMode || resetConfirm !== "RESET") return;
    setResetting(true);
    const res = await fetch("/api/settings/factory-reset", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mode: resetMode, confirm: resetConfirm }),
    });
    setResetting(false);
    if (!res.ok) {
      toast({ title: "Reset failed", variant: "destructive" });
      return;
    }
    const wasFullReset = resetMode === "full";
    setResetMode(null);
    setResetConfirm("");
    if (wasFullReset) {
      router.push("/setup");
    } else {
      toast({ title: "Household data reset" });
      router.refresh();
    }
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-sm">Household &amp; meal planning</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSave} className="space-y-3">
            <label className="block text-sm">
              Household name
              <Input value={householdName} onChange={(e) => setHouseholdName(e.target.value)} />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="block text-sm">
                Weekday complexity max
                <Input
                  type="number"
                  min={1}
                  max={5}
                  value={weekdayMax}
                  onChange={(e) => setWeekdayMax(e.target.value)}
                />
              </label>
              <label className="block text-sm">
                Weekend complexity max
                <Input
                  type="number"
                  min={1}
                  max={5}
                  value={weekendMax}
                  onChange={(e) => setWeekendMax(e.target.value)}
                />
              </label>
            </div>
            <Button type="submit" disabled={saving}>
              {saving ? "Saving..." : "Save settings"}
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-sm">🌱 AI generation (Gemini)</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex gap-2">
            <Input
              type="password"
              placeholder="Gemini API key"
              value={geminiKey}
              onChange={(e) => setGeminiKey(e.target.value)}
            />
            <Button type="button" onClick={handleSaveGeminiKey}>
              Save key
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-sm">📷 Recipe photos (Pexels)</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="text-xs text-muted-foreground">
            Optional — lets you search stock photos for recipe cover images.
          </p>
          <div className="flex gap-2">
            <Input
              type="password"
              placeholder="Pexels API key"
              value={pexelsKey}
              onChange={(e) => setPexelsKey(e.target.value)}
            />
            <Button type="button" onClick={handleSavePexelsKey}>
              Save key
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-sm">Integrations — Google OAuth</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="text-xs text-muted-foreground">
            Used for &quot;Sign in with Google&quot; and Google Calendar sync. Currently sourced
            from{" "}
            <span className="font-medium text-foreground">
              {oauthSource === "database" ? "these settings" : oauthSource === "env" ? ".env" : "nowhere (not configured)"}
            </span>
            . Values entered here take precedence over .env, without a restart.
          </p>
          <label className="block text-sm">
            Client ID
            <Input
              placeholder="Google OAuth client ID"
              value={googleClientId}
              onChange={(e) => setGoogleClientId(e.target.value)}
            />
          </label>
          <label className="block text-sm">
            Client secret
            <Input
              type="password"
              placeholder="Google OAuth client secret"
              value={googleClientSecret}
              onChange={(e) => setGoogleClientSecret(e.target.value)}
            />
          </label>
          <div className="flex gap-2">
            <Button
              type="button"
              onClick={handleSaveGoogleOAuth}
              disabled={savingOAuth || !googleClientId.trim() || !googleClientSecret.trim()}
            >
              Save
            </Button>
            {oauthSource === "database" && (
              <Button type="button" variant="outline" onClick={handleClearGoogleOAuth} disabled={savingOAuth}>
                Revert to .env
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-sm">Email (SMTP)</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="text-xs text-muted-foreground">
            Used to send password-reset emails. Point this at any SMTP relay you already have —
            Gmail, your own mail server, or a provider like Resend or SES.{" "}
            {isSmtpConfigured ? "Currently configured." : "Not configured yet."}
          </p>
          <div className="grid grid-cols-2 gap-3">
            <label className="block text-sm">
              Host
              <Input value={smtpHost} onChange={(e) => setSmtpHost(e.target.value)} placeholder="smtp.example.com" />
            </label>
            <label className="block text-sm">
              Port
              <Input
                type="number"
                value={smtpPort}
                onChange={(e) => setSmtpPort(e.target.value)}
                placeholder="587"
              />
            </label>
          </div>
          <label className="block text-sm">
            Username
            <Input value={smtpUser} onChange={(e) => setSmtpUser(e.target.value)} />
          </label>
          <label className="block text-sm">
            Password
            <Input type="password" value={smtpPassword} onChange={(e) => setSmtpPassword(e.target.value)} />
          </label>
          <label className="block text-sm">
            From address
            <Input
              value={smtpFrom}
              onChange={(e) => setSmtpFrom(e.target.value)}
              placeholder="FamilyPlate <noreply@example.com>"
            />
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={smtpSecure} onChange={(e) => setSmtpSecure(e.target.checked)} />
            Use TLS (port 465)
          </label>
          <div className="flex gap-2">
            <Button type="button" onClick={handleSaveSmtp} disabled={savingSmtp}>
              {savingSmtp ? "Saving..." : "Save"}
            </Button>
            {isSmtpConfigured && (
              <>
                <Button type="button" variant="outline" onClick={handleTestSmtp} disabled={testingSmtp}>
                  {testingSmtp ? "Sending..." : "Send test email"}
                </Button>
                <Button type="button" variant="ghost" onClick={handleClearSmtp} disabled={savingSmtp}>
                  Clear
                </Button>
              </>
            )}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-sm">Observability</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <p className="text-sm font-medium">OpenTelemetry (server traces &amp; metrics)</p>
            <p className="text-xs text-muted-foreground">
              {otelStatus.enabled
                ? `Enabled — exporting to ${otelStatus.endpoint ?? "the default OTLP endpoint"}.`
                : "Disabled."}{" "}
              Controlled by <code className="font-mono">OTEL_ENABLED</code> in your environment —
              it&apos;s started once at process boot, so it can&apos;t be toggled live from here;
              change the env var and restart the container to flip it.
            </p>
          </div>

          <div className="space-y-3 border-t pt-3">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium">Datadog RUM (browser monitoring)</p>
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={rumEnabled}
                  onChange={(e) => setRumEnabled(e.target.checked)}
                />
                Enabled
              </label>
            </div>
            <label className="block text-sm">
              Application ID
              <Input value={rumApplicationId} onChange={(e) => setRumApplicationId(e.target.value)} />
            </label>
            <label className="block text-sm">
              Client token
              <Input
                type="password"
                value={rumClientToken}
                onChange={(e) => setRumClientToken(e.target.value)}
              />
            </label>
            <label className="block text-sm">
              Site
              <Input value={rumSite} onChange={(e) => setRumSite(e.target.value)} placeholder="datadoghq.com" />
            </label>
            <Button type="button" onClick={handleSaveRum} disabled={savingRum}>
              {savingRum ? "Saving..." : "Save"}
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-sm">Kids mode PIN</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="text-xs text-muted-foreground">
            Required to exit kids mode on the mobile app.
          </p>
          <div className="flex gap-2">
            <Input
              type="password"
              inputMode="numeric"
              placeholder="4-6 digit PIN"
              value={kidsPin}
              onChange={(e) => setKidsPin(e.target.value)}
            />
            <Button type="button" onClick={handleSaveKidsPin}>
              Save PIN
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card className="border-destructive/50">
        <CardHeader>
          <CardTitle className="text-sm text-destructive">Danger zone</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border p-3">
            <div>
              <p className="text-sm font-medium">Reset household data</p>
              <p className="text-xs text-muted-foreground">
                Wipe recipes, meal plans, and family members. Keeps your login and integrations.
              </p>
            </div>
            <Button variant="destructive" onClick={() => setResetMode("data-only")}>
              Reset data
            </Button>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border p-3">
            <div>
              <p className="text-sm font-medium">Full factory reset</p>
              <p className="text-xs text-muted-foreground">
                Wipe everything, including logins and settings. Returns to first-run setup.
              </p>
            </div>
            <Button variant="destructive" onClick={() => setResetMode("full")}>
              Factory reset
            </Button>
          </div>
        </CardContent>
      </Card>

      <Dialog open={resetMode !== null} onOpenChange={(open) => !open && setResetMode(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{resetMode ? RESET_COPY[resetMode].title : ""}</DialogTitle>
            <DialogDescription>{resetMode ? RESET_COPY[resetMode].description : ""}</DialogDescription>
          </DialogHeader>
          <label className="block text-sm">
            Type <span className="font-mono font-semibold">RESET</span> to confirm
            <Input value={resetConfirm} onChange={(e) => setResetConfirm(e.target.value)} />
          </label>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setResetMode(null)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleFactoryReset}
              disabled={resetting || resetConfirm !== "RESET"}
            >
              {resetting ? "Resetting..." : "Confirm reset"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
