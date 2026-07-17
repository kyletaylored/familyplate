"use client";

import { useEffect, useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import { FOOD_GROUPS } from "@home-cms/shared";
import type { MealPlanEntry } from "@home-cms/shared";

interface NutritionGoals {
  vegetable_per_week?: number;
  protein_per_week?: number;
  grain_per_week?: number;
  [key: string]: number | undefined;
}

export function NutritionPanel({ weekStart }: { weekStart: string }) {
  const [open, setOpen] = useState(true);
  const [goals, setGoals] = useState<NutritionGoals>({});
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      const [settingsRes, planRes] = await Promise.all([
        fetch("/api/settings"),
        fetch(`/api/meal-plans?week_start=${weekStart}`),
      ]);
      const settingsJson = await settingsRes.json();
      const planJson = await planRes.json();
      if (cancelled) return;

      let parsedGoals: NutritionGoals = {};
      try {
        parsedGoals = JSON.parse(settingsJson.data?.nutrition_goals ?? "{}");
      } catch {
        parsedGoals = {};
      }

      const entries: MealPlanEntry[] = planJson.data?.entries ?? [];
      const groupCounts: Record<string, number> = {};
      for (const entry of entries) {
        for (const group of entry.recipe?.foodGroups ?? []) {
          groupCounts[group] = (groupCounts[group] ?? 0) + 1;
        }
      }

      setGoals(parsedGoals);
      setCounts(groupCounts);
      setLoading(false);
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [weekStart]);

  const trackedGroups = FOOD_GROUPS.filter((group) => `${group}_per_week` in goals);

  return (
    <div className="overflow-hidden rounded-[14px] border border-border bg-card">
      <button
        type="button"
        className="flex w-full items-center justify-between px-[18px] py-3.5 text-sm font-semibold"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
      >
        Nutrition coverage this week
        {open ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
      </button>
      {open && (
        <div className="space-y-3 border-t border-border px-[18px] pb-4 pt-1">
          {loading && <p className="text-sm text-muted-foreground">Loading...</p>}
          {!loading && trackedGroups.length === 0 && (
            <p className="text-sm text-muted-foreground">No nutrition goals configured.</p>
          )}
          {!loading &&
            trackedGroups.map((group) => {
              const goal = goals[`${group}_per_week`] ?? 0;
              const count = counts[group] ?? 0;
              const pct = goal > 0 ? Math.min(100, Math.round((count / goal) * 100)) : 0;
              const complete = pct >= 100;
              return (
                <div key={group} className="flex items-center gap-3">
                  <span className="w-20 shrink-0 text-[13px] capitalize text-muted-foreground">
                    {group}
                  </span>
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-secondary">
                    <div
                      className={complete ? "h-full rounded-full bg-primary transition-all" : "h-full rounded-full bg-primary/60 transition-all"}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <span className="w-9 shrink-0 text-right text-[13px] font-semibold">
                    {count}/{goal}
                  </span>
                </div>
              );
            })}
        </div>
      )}
    </div>
  );
}
