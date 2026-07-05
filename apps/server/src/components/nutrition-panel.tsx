"use client";

import { useEffect, useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import { FOOD_GROUPS } from "@familyplate/shared";
import type { MealPlanEntry } from "@familyplate/shared";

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
    <div className="rounded-lg border bg-card p-4">
      <button
        type="button"
        className="flex w-full items-center justify-between text-sm font-medium"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
      >
        Nutrition coverage this week
        {open ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
      </button>
      {open && (
        <div className="mt-4 space-y-3">
          {loading && <p className="text-sm text-muted-foreground">Loading...</p>}
          {!loading && trackedGroups.length === 0 && (
            <p className="text-sm text-muted-foreground">No nutrition goals configured.</p>
          )}
          {!loading &&
            trackedGroups.map((group) => {
              const goal = goals[`${group}_per_week`] ?? 0;
              const count = counts[group] ?? 0;
              const pct = goal > 0 ? Math.min(100, Math.round((count / goal) * 100)) : 0;
              return (
                <div key={group}>
                  <div className="mb-1 flex justify-between text-xs capitalize text-muted-foreground">
                    <span>{group}</span>
                    <span>
                      {count} / {goal}
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-secondary">
                    <div
                      className="h-full rounded-full bg-primary transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
        </div>
      )}
    </div>
  );
}
