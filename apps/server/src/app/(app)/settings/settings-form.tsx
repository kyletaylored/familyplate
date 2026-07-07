"use client";

import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/components/ui/use-toast";

export function SettingsForm({ initial }: { initial: Record<string, string> }) {
  const { toast } = useToast();
  const [householdName, setHouseholdName] = useState(initial.household_name ?? "");
  const [weekdayMax, setWeekdayMax] = useState(initial.complexity_weekday_max ?? "2");
  const [weekendMax, setWeekendMax] = useState(initial.complexity_weekend_max ?? "4");
  const [geminiKey, setGeminiKey] = useState("");
  const [pexelsKey, setPexelsKey] = useState("");
  const [kidsPin, setKidsPin] = useState("");
  const [saving, setSaving] = useState(false);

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
    </div>
  );
}
