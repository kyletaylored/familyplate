"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/use-toast";

export function RatingForm({ recipeId }: { recipeId: string }) {
  const router = useRouter();
  const { toast } = useToast();
  const [rating, setRating] = useState(5);
  const [ratedBy, setRatedBy] = useState("");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    const res = await fetch(`/api/recipes/${recipeId}/ratings`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        rating,
        ratedBy: ratedBy || "family",
        notes: notes || undefined,
        cookedOn: new Date().toISOString().slice(0, 10),
      }),
    });
    setSubmitting(false);
    if (!res.ok) {
      toast({ title: "Failed to add rating", variant: "destructive" });
      return;
    }
    setRatedBy("");
    setNotes("");
    toast({ title: "Rating added" });
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-wrap items-end gap-2 rounded-md border p-3">
      <label className="text-sm">
        Rating
        <select
          value={rating}
          onChange={(e) => setRating(Number(e.target.value))}
          className="ml-2 h-9 rounded-md border border-input bg-transparent px-2 text-sm"
        >
          {[1, 2, 3, 4, 5].map((n) => (
            <option key={n} value={n}>
              {n} ★
            </option>
          ))}
        </select>
      </label>
      <Input
        placeholder="Rated by"
        value={ratedBy}
        onChange={(e) => setRatedBy(e.target.value)}
        className="w-32"
      />
      <Input
        placeholder="Notes (optional)"
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
        className="flex-1"
      />
      <Button type="submit" disabled={submitting}>
        {submitting ? "Saving..." : "Add rating"}
      </Button>
    </form>
  );
}
