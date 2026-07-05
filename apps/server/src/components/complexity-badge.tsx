import { complexityLevel, COMPLEXITY_LABELS } from "@familyplate/shared";
import { cn } from "@/lib/utils";

const LEVEL_CLASSES: Record<string, string> = {
  low: "bg-green-100 text-green-800",
  medium: "bg-amber-100 text-amber-800",
  high: "bg-red-100 text-red-800",
};

export function ComplexityBadge({ complexity }: { complexity: number }) {
  const level = complexityLevel(complexity);
  const label = COMPLEXITY_LABELS[complexity] ?? `Level ${complexity}`;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium",
        LEVEL_CLASSES[level],
      )}
      aria-label={`Complexity: ${label}`}
    >
      {label}
    </span>
  );
}
