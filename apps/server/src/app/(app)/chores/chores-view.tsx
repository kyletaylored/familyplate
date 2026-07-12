"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, Settings } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { useToast } from "@/components/ui/use-toast";
import type { Chore, FamilyMember } from "@/lib/db/schema";

interface ChoreItem {
  chore: Chore;
  assignmentId: string | null;
  memberId: string | null; // null = open "Anyone" pool
  recurrence: string;
  due: boolean;
  done: boolean;
}

function rewardLabel(chore: Chore): string {
  const parts: string[] = [];
  if (chore.pointsValue != null) parts.push(`${chore.pointsValue} pt`);
  if (chore.currencyValueCents != null) parts.push(`$${(chore.currencyValueCents / 100).toFixed(2)}`);
  return parts.join(" · ");
}

function ChoreCard({
  item,
  onTap,
}: {
  item: ChoreItem;
  onTap: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onTap}
      disabled={item.done}
      aria-pressed={item.done}
      className="flex min-h-[88px] w-full items-center gap-3 rounded-lg border-t-4 border-t-primary/50 border-x border-b bg-card p-4 text-left shadow-sm transition-shadow hover:shadow-md disabled:cursor-default disabled:opacity-60"
    >
      <span
        className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-secondary text-2xl"
        aria-hidden
      >
        {item.done ? <Check className="h-6 w-6 text-primary" /> : (item.chore.icon ?? "🧹")}
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate font-medium">{item.chore.name}</p>
        <Badge variant="outline" className="mt-1">
          {rewardLabel(item.chore)}
        </Badge>
      </div>
    </button>
  );
}

export function ChoresView({
  items,
  members,
  canManage,
}: {
  items: ChoreItem[];
  members: FamilyMember[];
  canManage: boolean;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [pending, setPending] = useState<ChoreItem | null>(null); // "Anyone" chore awaiting a who-did-this pick
  const [saving, setSaving] = useState(false);

  const dueItems = items.filter((i) => i.due && !i.done);
  const doneItems = items.filter((i) => i.due && i.done);

  const byMember = new Map<string, ChoreItem[]>();
  const openPool: ChoreItem[] = [];
  for (const item of dueItems) {
    if (item.memberId) {
      byMember.set(item.memberId, [...(byMember.get(item.memberId) ?? []), item]);
    } else {
      openPool.push(item);
    }
  }

  async function complete(item: ChoreItem, memberId: string) {
    setSaving(true);
    const res = await fetch(`/api/chores/${item.chore.id}/complete`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ memberId }),
    });
    setSaving(false);
    setPending(null);
    if (!res.ok) {
      toast({ title: "Couldn't mark that chore done", variant: "destructive" });
      return;
    }
    router.refresh();
  }

  function handleTap(item: ChoreItem) {
    if (item.memberId) {
      complete(item, item.memberId);
    } else {
      setPending(item); // ask who did it
    }
  }

  return (
    <div className="space-y-8">
      {canManage && (
        <div className="flex justify-end">
          <Button variant="outline" size="sm" asChild>
            <Link href="/chores/manage">
              <Settings className="mr-2 h-4 w-4" />
              Manage chores
            </Link>
          </Button>
        </div>
      )}

      {members.map((member) => {
        const memberItems = byMember.get(member.id) ?? [];
        if (memberItems.length === 0) return null;
        return (
          <section key={member.id} className="space-y-3">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-muted-foreground">
              <span
                className="h-3 w-3 rounded-full"
                style={{ backgroundColor: member.avatarColor ?? "#6366f1" }}
                aria-hidden
              />
              {member.name}
            </h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {memberItems.map((item) => (
                <ChoreCard
                  key={`${item.chore.id}-${item.memberId}`}
                  item={item}
                  onTap={() => handleTap(item)}
                />
              ))}
            </div>
          </section>
        );
      })}

      {openPool.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-sm font-semibold text-muted-foreground">Anyone</h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {openPool.map((item) => (
              <ChoreCard key={item.chore.id} item={item} onTap={() => handleTap(item)} />
            ))}
          </div>
        </section>
      )}

      {doneItems.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-sm font-semibold text-muted-foreground">Done today</h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {doneItems.map((item) => (
              <ChoreCard
                key={`${item.chore.id}-${item.memberId ?? "anyone"}`}
                item={item}
                onTap={() => {}}
              />
            ))}
          </div>
        </section>
      )}

      {dueItems.length === 0 && doneItems.length === 0 && (
        <p className="text-sm text-muted-foreground">Nothing due today.</p>
      )}

      <Dialog open={pending !== null} onOpenChange={(open) => !open && setPending(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Who did &quot;{pending?.chore.name}&quot;?</DialogTitle>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-2">
            {members.map((member) => (
              <Button
                key={member.id}
                variant="outline"
                disabled={saving}
                onClick={() => pending && complete(pending, member.id)}
                className="h-14"
              >
                {member.name}
              </Button>
            ))}
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setPending(null)}>
              Cancel
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
