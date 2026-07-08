"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/use-toast";

export function PlannerActions({ planId, weekStart }: { planId: string; weekStart: string }) {
  const router = useRouter();
  const { toast } = useToast();
  const [filling, setFilling] = useState(false);
  const [syncing, setSyncing] = useState(false);

  async function fillWeek() {
    setFilling(true);
    try {
      const res = await fetch(`/api/meal-plans/${planId}/autofill`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ overwriteExisting: false }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast({ title: json.error?.message ?? "Failed to fill week", variant: "destructive" });
      } else {
        toast({ title: `Added ${json.data.length} meals to your plan` });
        router.refresh();
      }
    } finally {
      setFilling(false);
    }
  }

  async function publishToCalendar() {
    setSyncing(true);
    try {
      const res = await fetch("/api/calendar/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ weekStart }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast({ title: json.error?.message ?? "Calendar sync failed", variant: "destructive" });
      } else {
        toast({ title: `Synced ${json.data.synced} meals to your calendar` });
      }
    } finally {
      setSyncing(false);
    }
  }

  return (
    <div className="flex gap-2">
      <Button variant="outline" onClick={fillWeek} disabled={filling}>
        {filling ? "Filling..." : "Fill my week"}
      </Button>
      <Button variant="outline" onClick={publishToCalendar} disabled={syncing}>
        {syncing ? "Publishing..." : "Publish to calendar"}
      </Button>
      <Button variant="outline" asChild>
        <a href={`/api/meal-plans/${planId}/export`} download>
          Export .ics
        </a>
      </Button>
    </div>
  );
}
