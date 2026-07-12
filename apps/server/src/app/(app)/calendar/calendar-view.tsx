"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { useToast } from "@/components/ui/use-toast";
import type { UnifiedCalendarItem, DigitizedEvent } from "@home-cms/shared";

const DAY_LABELS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

const KIND_BADGE: Record<UnifiedCalendarItem["kind"], { label: string; variant: "default" | "secondary" | "outline" }> = {
  event: { label: "Event", variant: "default" },
  meal: { label: "Meal", variant: "secondary" },
  task: { label: "Task", variant: "outline" },
  chore: { label: "Chore", variant: "outline" },
};

function addDays(dateStr: string, days: number): string {
  const d = new Date(`${dateStr}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

const EMPTY_DRAFT = { title: "", date: "", time: "18:00" };

export function CalendarView({ weekStart, items }: { weekStart: string; items: UnifiedCalendarItem[] }) {
  const router = useRouter();
  const { toast } = useToast();
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState(EMPTY_DRAFT);
  const [saving, setSaving] = useState(false);
  const [digitizing, setDigitizing] = useState(false);
  const [digitizeText, setDigitizeText] = useState("");
  const [digitizeImage, setDigitizeImage] = useState<{ base64: string; mimeType: string } | null>(null);
  const [extracting, setExtracting] = useState(false);
  const [extracted, setExtracted] = useState<DigitizedEvent | null>(null);

  const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));

  function openAdd(date: string) {
    setDraft({ ...EMPTY_DRAFT, date });
    setAdding(true);
  }

  async function createEvent() {
    if (!draft.title.trim() || !draft.date) return;
    setSaving(true);
    const startAt = `${draft.date}T${draft.time}:00`;
    const [h, m] = draft.time.split(":").map(Number);
    const endDate = new Date(`${draft.date}T00:00:00`);
    endDate.setHours(h + 1, m);
    const res = await fetch("/api/calendar-events", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: draft.title,
        startAt,
        endAt: endDate.toISOString().slice(0, 19),
      }),
    });
    setSaving(false);
    if (!res.ok) {
      toast({ title: "Failed to create event", variant: "destructive" });
      return;
    }
    setAdding(false);
    router.refresh();
  }

  function openDigitize() {
    setDigitizeText("");
    setDigitizeImage(null);
    setExtracted(null);
    setDigitizing(true);
  }

  function handleImageSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      const base64 = result.split(",")[1] ?? "";
      setDigitizeImage({ base64, mimeType: file.type || "image/jpeg" });
    };
    reader.readAsDataURL(file);
  }

  async function extractEvent() {
    setExtracting(true);
    const res = await fetch("/api/ai/digitize-event", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        text: digitizeText || undefined,
        imageBase64: digitizeImage?.base64,
        imageMimeType: digitizeImage?.mimeType,
      }),
    });
    setExtracting(false);
    const json = await res.json().catch(() => null);
    if (!res.ok || json?.error) {
      toast({ title: json?.error?.message ?? "Couldn't extract an event", variant: "destructive" });
      return;
    }
    setExtracted(json.data.event);
  }

  async function confirmDigitized() {
    if (!extracted) return;
    setSaving(true);
    const res = await fetch("/api/calendar-events", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(extracted),
    });
    setSaving(false);
    if (!res.ok) {
      toast({ title: "Failed to create event", variant: "destructive" });
      return;
    }
    setDigitizing(false);
    router.refresh();
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button variant="outline" size="sm" onClick={openDigitize}>
          <Sparkles className="mr-2 h-4 w-4" />
          Digitize a flyer/email
        </Button>
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-7">
        {days.map((date, i) => {
          const dayItems = items.filter((item) => item.date === date);
          return (
            <div key={date} className="flex min-h-[200px] flex-col gap-2 rounded-lg border p-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-muted-foreground">
                  {DAY_LABELS[i]} {date.slice(5)}
                </span>
                <button
                  type="button"
                  onClick={() => openAdd(date)}
                  aria-label={`Add event on ${date}`}
                  className="rounded p-1 text-muted-foreground hover:bg-accent hover:text-foreground"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="flex flex-1 flex-col gap-2">
                {dayItems.map((item) => (
                  <div key={`${item.kind}-${item.id}`} className="rounded-md border-t-2 border-t-primary/40 bg-card p-2 text-xs">
                    <Badge variant={KIND_BADGE[item.kind].variant} className="mb-1">
                      {KIND_BADGE[item.kind].label}
                    </Badge>
                    <p className="truncate font-medium">{item.title}</p>
                    {item.kind === "meal" && <p className="text-muted-foreground">{item.mealSlot}</p>}
                    {item.kind === "task" && item.completed && (
                      <p className="text-muted-foreground">Done</p>
                    )}
                    {item.kind === "chore" && item.done && <p className="text-muted-foreground">Done</p>}
                  </div>
                ))}
                {dayItems.length === 0 && <p className="text-xs text-muted-foreground">Nothing</p>}
              </div>
            </div>
          );
        })}
      </div>

      <Dialog open={adding} onOpenChange={setAdding}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add event</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <label className="block text-sm">
              Title
              <Input value={draft.title} onChange={(e) => setDraft((d) => ({ ...d, title: e.target.value }))} />
            </label>
            <div className="flex gap-3">
              <label className="block text-sm">
                Date
                <Input type="date" value={draft.date} onChange={(e) => setDraft((d) => ({ ...d, date: e.target.value }))} />
              </label>
              <label className="block text-sm">
                Time
                <Input type="time" value={draft.time} onChange={(e) => setDraft((d) => ({ ...d, time: e.target.value }))} />
              </label>
            </div>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setAdding(false)}>
              Cancel
            </Button>
            <Button onClick={createEvent} disabled={saving || !draft.title.trim()}>
              {saving ? "Creating..." : "Create"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={digitizing} onOpenChange={setDigitizing}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Digitize a flyer or email</DialogTitle>
          </DialogHeader>
          {!extracted ? (
            <div className="space-y-3">
              <textarea
                placeholder="Paste the text of a school flyer, forwarded email, or note..."
                value={digitizeText}
                onChange={(e) => setDigitizeText(e.target.value)}
                rows={4}
                className="w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm"
              />
              <label className="block text-sm">
                Or upload a photo
                <input type="file" accept="image/*" onChange={handleImageSelect} className="block w-full text-sm" />
              </label>
              {digitizeImage && <p className="text-xs text-muted-foreground">Image attached.</p>}
            </div>
          ) : (
            <div className="space-y-3">
              <p className="text-xs text-muted-foreground">Review before saving:</p>
              <label className="block text-sm">
                Title
                <Input
                  value={extracted.title}
                  onChange={(e) => setExtracted((ev) => (ev ? { ...ev, title: e.target.value } : ev))}
                />
              </label>
              <div className="flex gap-3">
                <label className="block text-sm">
                  Starts
                  <Input
                    type="datetime-local"
                    value={extracted.startAt.slice(0, 16)}
                    onChange={(e) =>
                      setExtracted((ev) => (ev ? { ...ev, startAt: `${e.target.value}:00` } : ev))
                    }
                  />
                </label>
                <label className="block text-sm">
                  Ends
                  <Input
                    type="datetime-local"
                    value={extracted.endAt.slice(0, 16)}
                    onChange={(e) => setExtracted((ev) => (ev ? { ...ev, endAt: `${e.target.value}:00` } : ev))}
                  />
                </label>
              </div>
              {extracted.location && (
                <p className="text-sm text-muted-foreground">📍 {extracted.location}</p>
              )}
            </div>
          )}
          <DialogFooter>
            <Button variant="ghost" onClick={() => setDigitizing(false)}>
              Cancel
            </Button>
            {!extracted ? (
              <Button
                onClick={extractEvent}
                disabled={extracting || (!digitizeText.trim() && !digitizeImage)}
              >
                {extracting ? "Extracting..." : "Extract event"}
              </Button>
            ) : (
              <Button onClick={confirmDigitized} disabled={saving}>
                {saving ? "Creating..." : "Create event"}
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
