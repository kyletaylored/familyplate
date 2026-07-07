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
  icon: string | null;
  userId: string | null;
  avoidances: Array<{ id: string; avoidanceValue: string; severity: string }>;
}

export function FamilyMembersSection({ members }: { members: MemberWithAvoidances[] }) {
  const router = useRouter();
  const { toast } = useToast();
  const [newName, setNewName] = useState("");
  const [newIsKid, setNewIsKid] = useState(false);
  const [avoidanceDrafts, setAvoidanceDrafts] = useState<Record<string, string>>({});
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<{ name: string; icon: string; avatarColor: string; isKid: boolean }>({
    name: "",
    icon: "",
    avatarColor: "#6366f1",
    isKid: false,
  });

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

  function startEdit(member: MemberWithAvoidances) {
    setEditingId(member.id);
    setEditDraft({
      name: member.name,
      icon: member.icon ?? "",
      avatarColor: member.avatarColor ?? "#6366f1",
      isKid: member.isKid === 1,
    });
  }

  async function saveEdit(id: string) {
    if (!editDraft.name.trim()) return;
    const res = await fetch(`/api/family-members/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: editDraft.name,
        icon: editDraft.icon || undefined,
        avatarColor: editDraft.avatarColor,
        isKid: editDraft.isKid ? 1 : 0,
      }),
    });
    if (!res.ok) {
      toast({ title: "Failed to save family member", variant: "destructive" });
      return;
    }
    setEditingId(null);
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
          {editingId === member.id ? (
            <div className="space-y-2">
              <div className="flex flex-wrap items-end gap-2">
                <label className="text-sm">
                  Name
                  <Input
                    className="h-8"
                    value={editDraft.name}
                    onChange={(e) => setEditDraft((d) => ({ ...d, name: e.target.value }))}
                  />
                </label>
                <label className="text-sm">
                  Icon
                  <Input
                    className="h-8 w-16"
                    placeholder="🙂"
                    value={editDraft.icon}
                    onChange={(e) => setEditDraft((d) => ({ ...d, icon: e.target.value }))}
                  />
                </label>
                <label className="text-sm">
                  Color
                  <input
                    type="color"
                    className="block h-8 w-10 rounded border"
                    value={editDraft.avatarColor}
                    onChange={(e) => setEditDraft((d) => ({ ...d, avatarColor: e.target.value }))}
                  />
                </label>
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={editDraft.isKid}
                    onChange={(e) => setEditDraft((d) => ({ ...d, isKid: e.target.checked }))}
                  />
                  Kid
                </label>
              </div>
              <div className="flex gap-2">
                <Button size="sm" onClick={() => saveEdit(member.id)}>
                  Save
                </Button>
                <Button size="sm" variant="ghost" onClick={() => setEditingId(null)}>
                  Cancel
                </Button>
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                {member.icon ? (
                  <span aria-hidden>{member.icon}</span>
                ) : (
                  <span
                    className="h-3 w-3 rounded-full"
                    style={{ backgroundColor: member.avatarColor ?? "#6366f1" }}
                    aria-hidden
                  />
                )}
                <span className="text-sm font-medium">{member.name}</span>
                {member.isKid === 1 && (
                  <span className="rounded-full bg-secondary px-2 py-0.5 text-xs">Kid</span>
                )}
                {member.userId && (
                  <span className="rounded-full bg-accent px-2 py-0.5 text-xs">Has login</span>
                )}
              </div>
              <div className="flex gap-1">
                <Button variant="ghost" size="sm" onClick={() => startEdit(member)}>
                  Edit
                </Button>
                <Button variant="ghost" size="sm" onClick={() => removeMember(member.id)}>
                  Remove
                </Button>
              </div>
            </div>
          )}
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
