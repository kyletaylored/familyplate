"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { MealPlanEntry, Recipe } from "@familyplate/shared";
import { RecipeCard } from "@/components/recipe-card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useToast } from "@/components/ui/use-toast";

const DAY_LABELS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export function PlannerGrid({
  planId,
  entries,
}: {
  planId: string;
  weekStart: string;
  entries: MealPlanEntry[];
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [pickerDay, setPickerDay] = useState<number | null>(null);
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [draggingId, setDraggingId] = useState<string | null>(null);

  async function openPicker(day: number) {
    setPickerDay(day);
    const res = await fetch("/api/recipes?limit=50");
    const json = await res.json();
    setRecipes(json.data?.items ?? []);
  }

  async function assignRecipe(recipeId: string) {
    if (pickerDay === null) return;
    const res = await fetch(`/api/meal-plans/${planId}/entries`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ recipeId, dayOfWeek: pickerDay, mealSlot: "dinner" }),
    });
    if (!res.ok) {
      toast({ title: "Failed to add recipe to plan", variant: "destructive" });
    }
    setPickerDay(null);
    router.refresh();
  }

  async function handleDrop(day: number) {
    if (!draggingId) return;
    const res = await fetch(`/api/meal-plans/${planId}/entries/${draggingId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ dayOfWeek: day }),
    });
    if (!res.ok) {
      toast({ title: "Failed to move meal", variant: "destructive" });
    }
    setDraggingId(null);
    router.refresh();
  }

  return (
    <>
      <div className="grid grid-cols-1 gap-2 md:grid-cols-7">
        {DAY_LABELS.map((label, day) => {
          const dayEntries = entries.filter((e) => e.dayOfWeek === day);
          return (
            <div
              key={day}
              className="flex min-h-[160px] flex-col gap-2 rounded-md border bg-muted/30 p-2"
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => handleDrop(day)}
            >
              <span className="text-xs font-semibold text-muted-foreground">{label}</span>
              {dayEntries.map(
                (entry) =>
                  entry.recipe && (
                    <div
                      key={entry.id}
                      draggable
                      onDragStart={() => setDraggingId(entry.id)}
                      onDragEnd={() => setDraggingId(null)}
                    >
                      <RecipeCard recipe={entry.recipe} size="compact" />
                    </div>
                  ),
              )}
              <button
                type="button"
                onClick={() => openPicker(day)}
                className="mt-auto flex h-8 items-center justify-center rounded-md border border-dashed text-sm text-muted-foreground hover:bg-accent"
                aria-label={`Add a meal for ${label}`}
              >
                +
              </button>
            </div>
          );
        })}
      </div>

      <Dialog open={pickerDay !== null} onOpenChange={(open) => !open && setPickerDay(null)}>
        <DialogContent className="max-h-[80vh] max-w-2xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Choose a recipe</DialogTitle>
          </DialogHeader>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {recipes.map((recipe) => (
              <button
                key={recipe.id}
                type="button"
                onClick={() => assignRecipe(recipe.id)}
                className="text-left"
              >
                <RecipeCard recipe={recipe} />
              </button>
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
