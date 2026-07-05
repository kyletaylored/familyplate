"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/use-toast";

interface MemberWithAvoidances {
  id: string;
  name: string;
  isKid: number | null;
  avatarColor: string | null;
  avoidances: Array<{ id: string; avoidanceValue: string; severity: string }>;
}

export function FamilyMembersSection({ members }: { members: MemberWithAvoidances[] }) {
  const router = useRouter();
  const { toast } = useToast();
  const [newName, setNewName] = useState("");
  const [newIsKid, setNewIsKid] = useState(false);
  const [avoidanceDrafts, setAvoidanceDrafts] = useState<Record<string, string>>({});

  async function addMember() {
    if (!newName.trim()) return;
    const res = await fetch("/api/family-members", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: newName, isKid: newIsKid ? 1 : 0 }),
    });
    if (!res.ok) {
      toast({ title: "Failed to add family member", variant: "destructive" });
      return;
    }
    setNewName("");
    setNewIsKid(false);
    router.refresh();
  }

  async function removeMember(id: string) {
    await fetch(`/api/family-members/${id}`, { method: "DELETE" });
    router.refresh();
  }

  async function addAvoidance(memberId: string) {
    const value = avoidanceDrafts[memberId]?.trim();
    if (!value) return;
    await fetch(`/api/family-members/${memberId}/avoidances`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ avoidanceValue: value, severity: "avoid" }),
    });
    setAvoidanceDrafts((d) => ({ ...d, [memberId]: "" }));
    router.refresh();
  }

  async function removeAvoidance(memberId: string, avoidanceId: string) {
    await fetch(`/api/family-members/${memberId}/avoidances/${avoidanceId}`, { method: "DELETE" });
    router.refresh();
  }

  return (
    <div className="space-y-3">
      {members.map((member) => (
        <div key={member.id} className="rounded-md border p-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span
                className="h-3 w-3 rounded-full"
                style={{ backgroundColor: member.avatarColor ?? "#6366f1" }}
                aria-hidden
              />
              <span className="text-sm font-medium">{member.name}</span>
              {member.isKid === 1 && (
                <span className="rounded-full bg-secondary px-2 py-0.5 text-xs">Kid</span>
              )}
            </div>
            <Button variant="ghost" size="sm" onClick={() => removeMember(member.id)}>
              Remove
            </Button>
          </div>
          <ul className="mt-2 flex flex-wrap gap-1">
            {member.avoidances.map((avoidance) => (
              <li
                key={avoidance.id}
                className={`flex items-center gap-1 rounded-full px-2 py-0.5 text-xs ${
                  avoidance.severity === "avoid" ? "bg-red-100 text-red-800" : "bg-amber-100 text-amber-800"
                }`}
              >
                {avoidance.avoidanceValue}
                <button
                  type="button"
                  onClick={() => removeAvoidance(member.id, avoidance.id)}
                  aria-label={`Remove ${avoidance.avoidanceValue} avoidance for ${member.name}`}
                >
                  ×
                </button>
              </li>
            ))}
          </ul>
          <div className="mt-2 flex gap-2">
            <Input
              placeholder="Add avoidance"
              value={avoidanceDrafts[member.id] ?? ""}
              onChange={(e) => setAvoidanceDrafts((d) => ({ ...d, [member.id]: e.target.value }))}
              className="h-8 text-sm"
            />
            <Button size="sm" variant="outline" onClick={() => addAvoidance(member.id)}>
              Add
            </Button>
          </div>
        </div>
      ))}

      <div className="flex items-end gap-2 rounded-md border p-3">
        <label className="flex-1 text-sm">
          New family member
          <Input value={newName} onChange={(e) => setNewName(e.target.value)} />
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={newIsKid} onChange={(e) => setNewIsKid(e.target.checked)} />
          Kid
        </label>
        <Button onClick={addMember}>Add</Button>
      </div>
    </div>
  );
}
