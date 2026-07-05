import type { AvoidanceFlag } from "@familyplate/shared";
import { cn } from "@/lib/utils";

export function AvoidanceFlagList({ flags }: { flags: AvoidanceFlag[] }) {
  if (flags.length === 0) return null;

  return (
    <ul className="flex flex-wrap gap-1">
      {flags.map((flag, index) => (
        <li
          key={`${flag.memberId}-${flag.avoidanceValue}-${index}`}
          className={cn(
            "rounded-full px-2 py-0.5 text-xs font-medium",
            flag.severity === "avoid"
              ? "bg-red-100 text-red-800"
              : "bg-amber-100 text-amber-800",
          )}
          title={`${flag.memberName} ${flag.severity}s ${flag.avoidanceValue}`}
        >
          {flag.memberName}: {flag.severity} {flag.avoidanceValue}
        </li>
      ))}
    </ul>
  );
}
