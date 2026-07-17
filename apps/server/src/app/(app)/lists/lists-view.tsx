"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2, ClipboardList, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { useToast } from "@/components/ui/use-toast";
import type { List, ListItem } from "@/lib/db/schema";

type ListWithItems = List & { items: ListItem[] };

const EMPTY_DRAFT = { name: "", icon: "" };

export function ListsView({ lists }: { lists: ListWithItems[] }) {
  const router = useRouter();
  const { toast } = useToast();
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState(EMPTY_DRAFT);
  const [saving, setSaving] = useState(false);
  const [itemDrafts, setItemDrafts] = useState<Record<string, string>>({});

  async function createList() {
    if (!draft.name.trim()) return;
    setSaving(true);
    const res = await fetch("/api/lists", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: draft.name, icon: draft.icon || undefined }),
    });
    setSaving(false);
    if (!res.ok) {
      toast({ title: "Failed to create list", variant: "destructive" });
      return;
    }
    setAdding(false);
    setDraft(EMPTY_DRAFT);
    router.refresh();
  }

  async function deleteList(id: string) {
    await fetch(`/api/lists/${id}`, { method: "DELETE" });
    router.refresh();
  }

  async function addItem(listId: string) {
    const label = itemDrafts[listId]?.trim();
    if (!label) return;
    await fetch(`/api/lists/${listId}/items`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ label }),
    });
    setItemDrafts((d) => ({ ...d, [listId]: "" }));
    router.refresh();
  }

  async function toggleItem(listId: string, item: ListItem) {
    await fetch(`/api/lists/${listId}/items/${item.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ checked: item.checked ? 0 : 1 }),
    });
    router.refresh();
  }

  async function removeItem(listId: string, itemId: string) {
    await fetch(`/api/lists/${listId}/items/${itemId}`, { method: "DELETE" });
    router.refresh();
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button onClick={() => setAdding(true)}>
          <Plus className="mr-2 h-4 w-4" />
          New list
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {lists.map((list) => {
          const sortedItems = list.items.slice().sort((a, b) => a.sortOrder - b.sortOrder);
          const doneCount = sortedItems.filter((i) => i.checked === 1).length;
          const pct = sortedItems.length > 0 ? (doneCount / sortedItems.length) * 100 : 0;
          return (
            <div key={list.id} className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-[22px]">
              <div className="flex items-start justify-between">
                <span className="text-4xl" aria-hidden>
                  {list.icon ?? <ClipboardList className="h-9 w-9 text-muted-foreground" />}
                </span>
                <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => deleteList(list.id)}>
                  <Trash2 className="h-4 w-4" />
                  <span className="sr-only">Delete {list.name}</span>
                </Button>
              </div>
              <p className="text-base font-bold">{list.name}</p>
              <p className="text-[13px] text-muted-foreground">
                {doneCount} / {sortedItems.length} done
              </p>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-secondary">
                <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${pct}%` }} />
              </div>

              <ul className="space-y-1.5">
                {sortedItems.map((item) => (
                  <li key={item.id} className="flex items-center gap-2">
                    <Checkbox
                      checked={item.checked === 1}
                      onCheckedChange={() => toggleItem(list.id, item)}
                      className="size-4 rounded"
                      aria-label={`Mark ${item.label} as ${item.checked ? "not done" : "done"}`}
                    />
                    <span className={`flex-1 text-sm ${item.checked ? "text-muted-foreground line-through" : ""}`}>
                      {item.label}
                    </span>
                    <button
                      type="button"
                      onClick={() => removeItem(list.id, item.id)}
                      className="text-muted-foreground hover:text-destructive"
                      aria-label={`Remove ${item.label}`}
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </li>
                ))}
                {sortedItems.length === 0 && <li className="text-xs text-muted-foreground">No items yet</li>}
              </ul>
              <div className="flex gap-2">
                <Input
                  placeholder="Add item"
                  value={itemDrafts[list.id] ?? ""}
                  onChange={(e) => setItemDrafts((d) => ({ ...d, [list.id]: e.target.value }))}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") addItem(list.id);
                  }}
                  className="h-8 text-sm"
                />
                <Button size="sm" variant="outline" onClick={() => addItem(list.id)}>
                  Add
                </Button>
              </div>
            </div>
          );
        })}

        <button
          type="button"
          onClick={() => setAdding(true)}
          className="flex min-h-[180px] flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-[oklch(0.85_0.005_80)] bg-[oklch(0.96_0.008_80)] text-sm text-muted-foreground hover:border-primary hover:text-primary"
        >
          <Plus className="h-7 w-7" />
          New list
        </button>
      </div>

      <Dialog open={adding} onOpenChange={setAdding}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>New list</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <label className="block text-sm">
              Name
              <Input value={draft.name} onChange={(e) => setDraft((d) => ({ ...d, name: e.target.value }))} />
            </label>
            <label className="block text-sm">
              Icon (optional)
              <Input
                placeholder="🧳"
                className="w-20"
                value={draft.icon}
                onChange={(e) => setDraft((d) => ({ ...d, icon: e.target.value }))}
              />
            </label>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setAdding(false)}>
              Cancel
            </Button>
            <Button onClick={createList} disabled={saving || !draft.name.trim()}>
              {saving ? "Creating..." : "Create"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
