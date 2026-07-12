"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Settings, Gift, Banknote } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { useToast } from "@/components/ui/use-toast";
import type { Reward, FamilyMember } from "@/lib/db/schema";
import type { MemberBalance } from "@home-cms/shared";

function balanceFor(memberId: string, balances: MemberBalance[]): MemberBalance {
  return balances.find((b) => b.memberId === memberId) ?? { memberId, points: 0, currencyCents: 0 };
}

export function RewardsView({
  rewards,
  members,
  balances,
  canManage,
}: {
  rewards: Reward[];
  members: FamilyMember[];
  balances: MemberBalance[];
  canManage: boolean;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [redeeming, setRedeeming] = useState<Reward | null>(null);
  const [redeemMemberId, setRedeemMemberId] = useState("");
  const [pin, setPin] = useState("");
  const [payoutMemberId, setPayoutMemberId] = useState<string | null>(null);
  const [payoutAmount, setPayoutAmount] = useState("");
  const [payoutNote, setPayoutNote] = useState("");
  const [payoutPin, setPayoutPin] = useState("");
  const [saving, setSaving] = useState(false);

  async function confirmRedeem() {
    if (!redeeming || !redeemMemberId || !pin) return;
    setSaving(true);
    const res = await fetch(`/api/rewards/${redeeming.id}/redeem`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ memberId: redeemMemberId, pin }),
    });
    setSaving(false);
    if (!res.ok) {
      const json = await res.json().catch(() => null);
      toast({ title: json?.error?.message ?? "Couldn't redeem", variant: "destructive" });
      return;
    }
    setRedeeming(null);
    setPin("");
    toast({ title: `Redeemed ${redeeming.name}!` });
    router.refresh();
  }

  async function confirmPayout() {
    const memberId = payoutMemberId;
    const balance = memberId ? balanceFor(memberId, balances) : null;
    if (!memberId || !balance || !payoutAmount || !payoutPin) return;
    setSaving(true);
    const res = await fetch(`/api/family-members/${memberId}/payout`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        memberId,
        currency: "currency",
        amount: -Math.round(Number(payoutAmount) * 100),
        note: payoutNote || undefined,
        pin: payoutPin,
      }),
    });
    setSaving(false);
    if (!res.ok) {
      const json = await res.json().catch(() => null);
      toast({ title: json?.error?.message ?? "Couldn't record payout", variant: "destructive" });
      return;
    }
    setPayoutMemberId(null);
    setPayoutAmount("");
    setPayoutNote("");
    setPayoutPin("");
    toast({ title: "Payout recorded" });
    router.refresh();
  }

  const payoutMember = members.find((m) => m.id === payoutMemberId) ?? null;

  return (
    <div className="space-y-8">
      {canManage && (
        <div className="flex justify-end">
          <Button variant="outline" size="sm" asChild>
            <Link href="/rewards/manage">
              <Settings className="mr-2 h-4 w-4" />
              Manage rewards
            </Link>
          </Button>
        </div>
      )}

      <section className="space-y-3">
        <h2 className="text-sm font-semibold text-muted-foreground">Balances</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {members.map((member) => {
            const balance = balanceFor(member.id, balances);
            return (
              <Card key={member.id}>
                <CardHeader className="flex-row items-center gap-3 space-y-0 pb-2">
                  <span
                    className="h-10 w-10 rounded-full"
                    style={{ backgroundColor: member.avatarColor ?? "#6366f1" }}
                    aria-hidden
                  />
                  <CardTitle className="text-base">{member.name}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex gap-2">
                    <Badge variant="secondary">{balance.points} pts</Badge>
                    <Badge variant="secondary">${(balance.currencyCents / 100).toFixed(2)}</Badge>
                  </div>
                  {canManage && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setPayoutMemberId(member.id);
                        setPayoutAmount("");
                        setPayoutNote("");
                        setPayoutPin("");
                      }}
                    >
                      <Banknote className="mr-2 h-4 w-4" />
                      Record cash payout
                    </Button>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-sm font-semibold text-muted-foreground">Catalog</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {rewards.map((reward) => (
            <Card key={reward.id}>
              <CardHeader className="flex-row items-center gap-2 space-y-0 pb-2">
                <span className="text-xl" aria-hidden>
                  {reward.icon ?? "🎁"}
                </span>
                <CardTitle className="text-base">{reward.name}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {reward.description && (
                  <p className="text-sm text-muted-foreground">{reward.description}</p>
                )}
                <Badge variant="outline">
                  {reward.costType === "points" ? `${reward.cost} pts` : `$${(reward.cost / 100).toFixed(2)}`}
                </Badge>
                <Button
                  size="sm"
                  className="w-full"
                  onClick={() => {
                    setRedeeming(reward);
                    setRedeemMemberId("");
                    setPin("");
                  }}
                >
                  <Gift className="mr-2 h-4 w-4" />
                  Redeem
                </Button>
              </CardContent>
            </Card>
          ))}
          {rewards.length === 0 && (
            <p className="text-sm text-muted-foreground">No rewards yet.</p>
          )}
        </div>
      </section>

      <Dialog open={redeeming !== null} onOpenChange={(open) => !open && setRedeeming(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Redeem {redeeming?.name}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <label className="block text-sm">
              Who&apos;s redeeming
              <Select value={redeemMemberId} onValueChange={setRedeemMemberId}>
                <SelectTrigger>
                  <SelectValue placeholder="Pick a family member" />
                </SelectTrigger>
                <SelectContent>
                  {members.map((member) => {
                    const balance = balanceFor(member.id, balances);
                    const available = redeeming?.costType === "points" ? balance.points : balance.currencyCents;
                    const affordable = redeeming ? available >= redeeming.cost : true;
                    return (
                      <SelectItem key={member.id} value={member.id} disabled={!affordable}>
                        {member.name} {affordable ? "" : "(not enough balance)"}
                      </SelectItem>
                    );
                  })}
                </SelectContent>
              </Select>
            </label>
            {redeemMemberId && redeeming && (
              <Progress
                value={Math.min(
                  100,
                  ((redeeming.costType === "points"
                    ? balanceFor(redeemMemberId, balances).points
                    : balanceFor(redeemMemberId, balances).currencyCents) /
                    redeeming.cost) *
                    100,
                )}
              />
            )}
            <label className="block text-sm">
              Household PIN
              <Input type="password" inputMode="numeric" value={pin} onChange={(e) => setPin(e.target.value)} />
            </label>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setRedeeming(null)}>
              Cancel
            </Button>
            <Button onClick={confirmRedeem} disabled={saving || !redeemMemberId || !pin}>
              {saving ? "Redeeming..." : "Confirm"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={payoutMemberId !== null} onOpenChange={(open) => !open && setPayoutMemberId(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Record cash payout for {payoutMember?.name}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <label className="block text-sm">
              Amount paid ($)
              <Input
                type="number"
                min={0}
                step="0.01"
                value={payoutAmount}
                onChange={(e) => setPayoutAmount(e.target.value)}
              />
            </label>
            <label className="block text-sm">
              Note (optional)
              <Input value={payoutNote} onChange={(e) => setPayoutNote(e.target.value)} />
            </label>
            <label className="block text-sm">
              Household PIN
              <Input
                type="password"
                inputMode="numeric"
                value={payoutPin}
                onChange={(e) => setPayoutPin(e.target.value)}
              />
            </label>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setPayoutMemberId(null)}>
              Cancel
            </Button>
            <Button onClick={confirmPayout} disabled={saving || !payoutAmount || !payoutPin}>
              {saving ? "Recording..." : "Record payout"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
