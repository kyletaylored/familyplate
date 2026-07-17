"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";

// A fixed palette instead of a raw HSL graph — easier to pick a legible,
// consistent color at a glance, especially for kids. #6366f1 (indigo) is
// family_members.avatarColor's existing DB default, kept as the first
// swatch so the default value is always represented in the grid.
const PRESET_COLORS = [
  "#6366f1", // indigo (default)
  "#2563eb", // blue
  "#0891b2", // cyan
  "#059669", // green
  "#65a30d", // lime
  "#d97706", // amber
  "#ea580c", // orange
  "#dc2626", // red
  "#db2777", // pink
  "#9333ea", // purple
  "#475569", // slate
  "#78716c", // stone
];

export function ColorPicker({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const [open, setOpen] = useState(false);
  const isCustom = !PRESET_COLORS.includes(value);

  return (
    <div>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex h-9 w-14 items-center justify-center rounded-md border border-input"
        style={{ backgroundColor: value }}
        aria-label="Choose a color"
        aria-expanded={open}
      />
      {open && (
        <div className="mt-2 w-56 space-y-2 rounded-md border border-input bg-card p-3 shadow-sm">
          <div className="grid grid-cols-6 gap-1.5">
            {PRESET_COLORS.map((color) => (
              <button
                key={color}
                type="button"
                onClick={() => {
                  onChange(color);
                  setOpen(false);
                }}
                className={cn(
                  "h-7 w-7 rounded-full border-2",
                  value === color ? "border-foreground" : "border-transparent",
                )}
                style={{ backgroundColor: color }}
                aria-label={color}
              />
            ))}
          </div>
          <label className="flex items-center gap-2 text-xs text-muted-foreground">
            <span
              className={cn("h-7 w-7 shrink-0 rounded-full border-2", isCustom ? "border-foreground" : "border-transparent")}
              style={{ backgroundColor: isCustom ? value : "transparent" }}
              aria-hidden
            />
            Custom
            <input
              type="color"
              value={value}
              onChange={(e) => onChange(e.target.value)}
              className="h-7 flex-1"
            />
          </label>
        </div>
      )}
    </div>
  );
}
