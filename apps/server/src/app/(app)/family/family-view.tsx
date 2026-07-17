"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import { FamilyMembersSection } from "./family-members-section";
import { FamilyBalancesSection, type HistoryEntry } from "./family-balances-section";
import type { MemberBalance } from "@home-cms/shared";

interface MemberWithAvoidances {
  id: string;
  name: string;
  isKid: number | null;
  avatarColor: string | null;
  icon: string | null;
  birthday: string | null;
  userId: string | null;
  avoidances: Array<{ id: string; avoidanceValue: string; severity: string }>;
}

type Tab = "members" | "balances";

export function FamilyView({
  members,
  canManageLogins,
  canManage,
  balances,
  nextRewardCost,
  history,
}: {
  members: MemberWithAvoidances[];
  canManageLogins: boolean;
  canManage: boolean;
  balances: MemberBalance[];
  nextRewardCost: number | null;
  history: HistoryEntry[];
}) {
  const [activeTab, setActiveTab] = useState<Tab>("members");

  return (
    <div className="space-y-6">
      <div className="flex w-fit gap-1 rounded-[10px] bg-secondary p-1">
        {(
          [
            ["members", "Members"],
            ["balances", "Balances & History"],
          ] as const
        ).map(([tab, label]) => (
          <button
            key={tab}
            type="button"
            onClick={() => setActiveTab(tab)}
            className={cn(
              "rounded-[7px] px-[18px] py-2 text-sm",
              activeTab === tab
                ? "bg-card font-semibold shadow-sm"
                : "font-medium text-muted-foreground",
            )}
          >
            {label}
          </button>
        ))}
      </div>

      {activeTab === "members" ? (
        <FamilyMembersSection members={members} canManageLogins={canManageLogins} />
      ) : (
        <FamilyBalancesSection
          members={members}
          canManage={canManage}
          balances={balances}
          nextRewardCost={nextRewardCost}
          history={history}
        />
      )}
    </div>
  );
}
