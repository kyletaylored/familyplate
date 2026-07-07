import Link from "next/link";
import { requireUser } from "@/lib/auth/session";
import { aggregateShoppingList } from "@/lib/shopping/aggregate";
import { currentWeekStart, addWeeks, formatWeekRange } from "@/lib/date";
import { ShoppingListView } from "./shopping-list-view";

export default async function ShoppingPage(
  props: {
    searchParams: Promise<{ week?: string }>;
  }
) {
  const searchParams = await props.searchParams;
  await requireUser();
  const weekStart = searchParams.week ?? currentWeekStart();
  const list = await aggregateShoppingList(weekStart);

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="flex items-center gap-3">
        <Link
          href={`/shopping?week=${addWeeks(weekStart, -1)}`}
          className="rounded-md border px-3 py-1.5 text-sm hover:bg-accent"
        >
          ← Prev
        </Link>
        <h1 className="text-lg font-semibold">{formatWeekRange(weekStart)}</h1>
        <Link
          href={`/shopping?week=${addWeeks(weekStart, 1)}`}
          className="rounded-md border px-3 py-1.5 text-sm hover:bg-accent"
        >
          Next →
        </Link>
      </div>

      <ShoppingListView list={list} />
    </div>
  );
}
