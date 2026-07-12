import { and, eq, sum } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { choreCompletions, bankTransactions } from "@/lib/db/schema";
import type { MemberBalance } from "@home-cms/shared";

// Never stored — always the sum of what was earned (chore_completions) plus
// what was spent/paid out/corrected (bank_transactions, negative for a
// deduction), the same "aggregate live" approach as getAvgRating for
// recipes. This is what makes an offline cash payout work cleanly: it's one
// bank_transactions row, not a rewrite of completion history.
export async function getBalance(memberId: string): Promise<MemberBalance> {
  const [earnedPoints, earnedCents, transactionPoints, transactionCents] = await Promise.all([
    db
      .select({ total: sum(choreCompletions.rewardAmount) })
      .from(choreCompletions)
      .where(
        and(
          eq(choreCompletions.completedByMemberId, memberId),
          eq(choreCompletions.rewardType, "points"),
        ),
      ),
    db
      .select({ total: sum(choreCompletions.rewardAmount) })
      .from(choreCompletions)
      .where(
        and(
          eq(choreCompletions.completedByMemberId, memberId),
          eq(choreCompletions.rewardType, "currency"),
        ),
      ),
    db
      .select({ total: sum(bankTransactions.amount) })
      .from(bankTransactions)
      .where(and(eq(bankTransactions.memberId, memberId), eq(bankTransactions.currency, "points"))),
    db
      .select({ total: sum(bankTransactions.amount) })
      .from(bankTransactions)
      .where(
        and(eq(bankTransactions.memberId, memberId), eq(bankTransactions.currency, "currency")),
      ),
  ]);

  const asNumber = (rows: { total: string | null }[]) => Number(rows[0]?.total ?? 0);

  return {
    memberId,
    points: asNumber(earnedPoints) + asNumber(transactionPoints),
    currencyCents: asNumber(earnedCents) + asNumber(transactionCents),
  };
}
