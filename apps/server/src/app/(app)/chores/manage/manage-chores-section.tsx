"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2, Power, Sparkles } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CHORE_PACKS } from "@/lib/chores/chorePacks";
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
import { CHORE_RECURRENCES, type ChoreRecurrence } from "@home-cms/shared";
import type { Chore, FamilyMember } from "@/lib/db/schema";

const WEEKDAY_LABELS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

function WeekdayPicker({
  value,
  onChange,
}: {
  value: number[];
  onChange: (days: number[]) => void;
}) {
  return (
    <div className="flex gap-1" role="group" aria-label="Days of the week">
      {WEEKDAY_LABELS.map((label, day) => {
        const active = value.includes(day);
        return (
          <button
            key={day}
            type="button"
            aria-pressed={active}
            onClick={() =>
              onChange(active ? value.filter((d) => d !== day) : [...value, day].sort())
            }
            className={`flex h-10 w-10 items-center justify-center rounded-full text-xs font-medium transition-colors ${
              active
                ? "bg-primary text-primary-foreground"
                : "bg-secondary text-secondary-foreground hover:bg-secondary/80"
            }`}
          >
            {label[0]}
          </button>
        );
      })}
    </div>
  );
}

interface AssignmentRow {
  id: string;
  memberId: string;
  recurrence: string;
  recurrenceDays: number[] | null;
  active: number;
}
interface ChoreWithAssignments extends Chore {
  assignments: AssignmentRow[];
}

const EMPTY_CHORE_DRAFT = { name: "", icon: "", pointsValue: "", currencyValueCents: "" };

export function ManageChoresSection({
  chores,
  members,
}: {
  chores: ChoreWithAssignments[];
  members: FamilyMember[];
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState(EMPTY_CHORE_DRAFT);
  const [saving, setSaving] = useState(false);
  const [templateOpen, setTemplateOpen] = useState(false);
  const [selectedTemplates, setSelectedTemplates] = useState<Set<string>>(new Set());
  const [importingTemplates, setImportingTemplates] = useState(false);
  const [assigningChoreId, setAssigningChoreId] = useState<string | null>(null);
  const [assignDraft, setAssignDraft] = useState<{
    memberId: string;
    recurrence: ChoreRecurrence;
    recurrenceDays: number[];
  }>({ memberId: "", recurrence: "daily", recurrenceDays: [] });

  async function createChore() {
    const pointsValue = draft.pointsValue.trim() ? Number(draft.pointsValue) : undefined;
    const currencyValueCents = draft.currencyValueCents.trim()
      ? Math.round(Number(draft.currencyValueCents) * 100)
      : undefined;
    if (!draft.name.trim() || (pointsValue == null && currencyValueCents == null)) {
      toast({ title: "Give the chore a name and at least one reward value", variant: "destructive" });
      return;
    }
    setSaving(true);
    const res = await fetch("/api/chores", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: draft.name, icon: draft.icon || undefined, pointsValue, currencyValueCents }),
    });
    setSaving(false);
    if (!res.ok) {
      toast({ title: "Failed to create chore", variant: "destructive" });
      return;
    }
    setAdding(false);
    setDraft(EMPTY_CHORE_DRAFT);
    router.refresh();
  }

  function toggleTemplate(key: string) {
    setSelectedTemplates((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }

  async function importSelectedTemplates() {
    const existingNames = new Set(chores.map((c) => c.name.trim().toLowerCase()));
    const toCreate = CHORE_PACKS.flatMap((pack) =>
      pack.chores
        .filter((item) => selectedTemplates.has(`${pack.id}:${item.name}`))
        .filter((item) => !existingNames.has(item.name.trim().toLowerCase())),
    );
    if (toCreate.length === 0) {
      setTemplateOpen(false);
      setSelectedTemplates(new Set());
      return;
    }
    setImportingTemplates(true);
    await Promise.all(
      toCreate.map((item) =>
        fetch("/api/chores", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name: item.name, icon: item.icon, pointsValue: item.pointsValue }),
        }),
      ),
    );
    setImportingTemplates(false);
    setTemplateOpen(false);
    setSelectedTemplates(new Set());
    router.refresh();
  }

  async function toggleActive(chore: Chore) {
    await fetch(`/api/chores/${chore.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ active: chore.active ? 0 : 1 }),
    });
    router.refresh();
  }

  async function deleteChore(choreId: string) {
    await fetch(`/api/chores/${choreId}`, { method: "DELETE" });
    router.refresh();
  }

  async function addAssignment() {
    if (!assigningChoreId || !assignDraft.memberId) return;
    setSaving(true);
    const res = await fetch(`/api/chores/${assigningChoreId}/assignments`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        memberId: assignDraft.memberId,
        recurrence: assignDraft.recurrence,
        recurrenceDays: assignDraft.recurrence === "weekly" ? assignDraft.recurrenceDays : undefined,
      }),
    });
    setSaving(false);
    if (!res.ok) {
      toast({ title: "Failed to assign chore", variant: "destructive" });
      return;
    }
    setAssigningChoreId(null);
    setAssignDraft({ memberId: "", recurrence: "daily", recurrenceDays: [] });
    router.refresh();
  }

  async function removeAssignment(choreId: string, assignmentId: string) {
    await fetch(`/api/chores/${choreId}/assignments/${assignmentId}`, { method: "DELETE" });
    router.refresh();
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-end gap-2">
        <Button variant="outline" onClick={() => setTemplateOpen(true)}>
          <Sparkles className="mr-2 h-4 w-4" />
          Add from template
        </Button>
        <Button onClick={() => setAdding(true)}>
          <Plus className="mr-2 h-4 w-4" />
          Add chore
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {chores.map((chore) => (
          <Card key={chore.id} className={chore.active ? undefined : "opacity-60"}>
            <CardHeader className="flex-row items-start justify-between space-y-0 pb-2">
              <div className="flex items-center gap-2">
                <span className="text-xl" aria-hidden>
                  {chore.icon ?? "🧹"}
                </span>
                <CardTitle className="text-base">{chore.name}</CardTitle>
              </div>
              <div className="flex items-center gap-1">
                <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => toggleActive(chore)}>
                  <Power className="h-4 w-4" />
                  <span className="sr-only">{chore.active ? "Deactivate" : "Activate"} {chore.name}</span>
                </Button>
                <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => deleteChore(chore.id)}>
                  <Trash2 className="h-4 w-4" />
                  <span className="sr-only">Delete {chore.name}</span>
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex gap-1">
                {chore.pointsValue != null && <Badge variant="outline">{chore.pointsValue} pt</Badge>}
                {chore.currencyValueCents != null && (
                  <Badge variant="outline">${(chore.currencyValueCents / 100).toFixed(2)}</Badge>
                )}
              </div>

              <ul className="space-y-1">
                {chore.assignments.map((assignment) => {
                  const member = members.find((m) => m.id === assignment.memberId);
                  return (
                    <li key={assignment.id} className="flex items-center justify-between text-sm">
                      <span>
                        {member?.name ?? "Unknown"} — {assignment.recurrence}
                        {assignment.recurrence === "weekly" && assignment.recurrenceDays
                          ? ` (${assignment.recurrenceDays.map((d) => WEEKDAY_LABELS[d]).join(", ")})`
                          : ""}
                      </span>
                      <button
                        type="button"
                        className="text-xs text-muted-foreground hover:text-destructive"
                        onClick={() => removeAssignment(chore.id, assignment.id)}
                      >
                        Remove
                      </button>
                    </li>
                  );
                })}
                {chore.assignments.length === 0 && (
                  <li className="text-xs text-muted-foreground">Open to anyone</li>
                )}
              </ul>

              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setAssigningChoreId(chore.id);
                  setAssignDraft({ memberId: "", recurrence: "daily", recurrenceDays: [] });
                }}
              >
                Assign to someone
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>

      <Dialog open={adding} onOpenChange={setAdding}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add chore</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <label className="block text-sm">
              Name
              <Input value={draft.name} onChange={(e) => setDraft((d) => ({ ...d, name: e.target.value }))} />
            </label>
            <label className="block text-sm">
              Icon (optional)
              <Input
                placeholder="🧹"
                className="w-20"
                value={draft.icon}
                onChange={(e) => setDraft((d) => ({ ...d, icon: e.target.value }))}
              />
            </label>
            <div className="flex gap-3">
              <label className="block text-sm">
                Points
                <Input
                  type="number"
                  min={0}
                  value={draft.pointsValue}
                  onChange={(e) => setDraft((d) => ({ ...d, pointsValue: e.target.value }))}
                />
              </label>
              <label className="block text-sm">
                Cash ($)
                <Input
                  type="number"
                  min={0}
                  step="0.01"
                  value={draft.currencyValueCents}
                  onChange={(e) => setDraft((d) => ({ ...d, currencyValueCents: e.target.value }))}
                />
              </label>
            </div>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setAdding(false)}>
              Cancel
            </Button>
            <Button onClick={createChore} disabled={saving}>
              {saving ? "Creating..." : "Create"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={templateOpen}
        onOpenChange={(open) => {
          setTemplateOpen(open);
          if (!open) setSelectedTemplates(new Set());
        }}
      >
        <DialogContent className="max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Add from template</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            {CHORE_PACKS.map((pack) => (
              <div key={pack.id}>
                <p className="mb-2 text-sm font-medium">{pack.label}</p>
                <div className="flex flex-wrap gap-2">
                  {pack.chores.map((item) => {
                    const key = `${pack.id}:${item.name}`;
                    const alreadyExists = chores.some(
                      (c) => c.name.trim().toLowerCase() === item.name.trim().toLowerCase(),
                    );
                    const selected = selectedTemplates.has(key);
                    return (
                      <button
                        key={key}
                        type="button"
                        disabled={alreadyExists}
                        onClick={() => toggleTemplate(key)}
                        className={`flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm transition-colors ${
                          alreadyExists
                            ? "cursor-not-allowed border-muted text-muted-foreground opacity-50"
                            : selected
                              ? "border-primary bg-primary text-primary-foreground"
                              : "border-input hover:bg-accent"
                        }`}
                      >
                        <span aria-hidden>{item.icon}</span>
                        {item.name}
                        {alreadyExists && <span className="text-xs">(added)</span>}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setTemplateOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={importSelectedTemplates}
              disabled={importingTemplates || selectedTemplates.size === 0}
            >
              {importingTemplates
                ? "Adding..."
                : `Add ${selectedTemplates.size || ""} selected`.trim()}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={assigningChoreId !== null} onOpenChange={(open) => !open && setAssigningChoreId(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Assign chore</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <label className="block text-sm">
              Who
              <Select
                value={assignDraft.memberId}
                onValueChange={(value) => setAssignDraft((d) => ({ ...d, memberId: value }))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Pick a family member" />
                </SelectTrigger>
                <SelectContent>
                  {members.map((member) => (
                    <SelectItem key={member.id} value={member.id}>
                      {member.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </label>
            <label className="block text-sm">
              How often
              <Select
                value={assignDraft.recurrence}
                onValueChange={(value) =>
                  setAssignDraft((d) => ({ ...d, recurrence: value as ChoreRecurrence }))
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {CHORE_RECURRENCES.map((r) => (
                    <SelectItem key={r} value={r}>
                      {r}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </label>
            {assignDraft.recurrence === "weekly" && (
              <div className="text-sm">
                Which days
                <WeekdayPicker
                  value={assignDraft.recurrenceDays}
                  onChange={(days) => setAssignDraft((d) => ({ ...d, recurrenceDays: days }))}
                />
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setAssigningChoreId(null)}>
              Cancel
            </Button>
            <Button onClick={addAssignment} disabled={saving || !assignDraft.memberId}>
              {saving ? "Saving..." : "Assign"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
