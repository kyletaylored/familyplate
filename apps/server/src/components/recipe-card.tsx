import Link from "next/link";
import { TriangleAlert, ChefHat, Star } from "lucide-react";
import type { Recipe, AvoidanceFlag } from "@home-cms/shared";
import { ComplexityBadge } from "@/components/complexity-badge";
import { AvoidanceFlagList } from "@/components/avoidance-flag";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export function RecipeCard({
  recipe,
  avoidanceFlags,
  size = "default",
}: {
  recipe: Recipe;
  avoidanceFlags?: AvoidanceFlag[];
  size?: "default" | "compact";
}) {
  const flags = avoidanceFlags ?? recipe.avoidanceFlags ?? [];

  if (size === "compact") {
    const hardAvoidance = flags.some((flag) => flag.severity === "avoid");
    const avoidanceTitle = flags.length
      ? flags.map((f) => `${f.memberName} ${f.severity}s ${f.avoidanceValue}`).join("; ")
      : undefined;
    return (
      <Link
        href={`/recipes/${recipe.id}`}
        className={`flex min-h-[64px] flex-col justify-center gap-1 rounded-lg border-l-[3px] border-primary bg-[oklch(0.96_0.025_155)] p-2 text-xs hover:brightness-[0.98] ${
          hardAvoidance ? "border-l-red-500" : ""
        }`}
      >
        <div className="flex items-center justify-between gap-1">
          <span className="truncate font-semibold">{recipe.name}</span>
          <div className="flex shrink-0 items-center gap-1">
            {flags.length > 0 && (
              <TriangleAlert
                aria-label={avoidanceTitle}
                className={hardAvoidance ? "h-3 w-3 text-red-600" : "h-3 w-3 text-amber-600"}
              />
            )}
            <span
              className="h-1.5 w-1.5 rounded-full"
              style={{
                backgroundColor:
                  recipe.complexity && recipe.complexity <= 2
                    ? "#16a34a"
                    : recipe.complexity === 3
                      ? "#d97706"
                      : "#dc2626",
              }}
              aria-hidden
            />
          </div>
        </div>
        <span className="truncate text-[10px] text-muted-foreground">{recipe.cuisine}</span>
      </Link>
    );
  }

  return (
    <Card className="flex h-full flex-col overflow-hidden">
      {recipe.imageUrl ? (
        // eslint-disable-next-line @next/next/no-img-element -- external Pexels URLs or locally-uploaded files, not optimizable Next assets
        <img src={recipe.imageUrl} alt={recipe.name} className="h-32 w-full object-cover" />
      ) : (
        <div className="flex h-32 items-center justify-center bg-secondary" aria-hidden>
          <ChefHat className="h-10 w-10 text-muted-foreground" />
        </div>
      )}
      <CardHeader>
        <CardTitle className="text-base">
          <Link href={`/recipes/${recipe.id}`} className="hover:underline">
            {recipe.name}
          </Link>
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-1 flex-col gap-2">
        {recipe.description && (
          <p className="line-clamp-2 text-sm text-muted-foreground">{recipe.description}</p>
        )}
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          {recipe.complexity !== null && <ComplexityBadge complexity={recipe.complexity} />}
          {recipe.cuisine && <span className="capitalize">{recipe.cuisine}</span>}
          {recipe.avgRating !== null && recipe.avgRating !== undefined && (
            <span className="flex items-center gap-1">
              <Star className="h-3 w-3 fill-current" /> {recipe.avgRating.toFixed(1)}
            </span>
          )}
        </div>
        <AvoidanceFlagList flags={flags} />
      </CardContent>
    </Card>
  );
}
