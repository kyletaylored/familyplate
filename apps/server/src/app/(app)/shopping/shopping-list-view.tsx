"use client";

import { useState } from "react";
import type { ShoppingList, ShoppingItem } from "@familyplate/shared";
import { Checkbox } from "@/components/ui/checkbox";
import { InfoTooltip } from "@/components/ui/info-tooltip";

function Section({ title, help, items, checked, onToggle }: {
  title: string;
  help?: string;
  items: ShoppingItem[];
  checked: Record<string, boolean>;
  onToggle: (name: string) => void;
}) {
  const [open, setOpen] = useState(true);

  return (
    <details open={open} onToggle={(e) => setOpen(e.currentTarget.open)} className="rounded-md border">
      <summary className="flex cursor-pointer items-center gap-2 px-4 py-3 text-sm font-medium">
        {title} ({items.length})
        {help && <InfoTooltip>{help}</InfoTooltip>}
      </summary>
      <ul className="space-y-2 px-4 pb-4">
        {items.map((item) => (
          <li key={item.name} className="flex items-center gap-3 text-sm">
            <Checkbox
              checked={!!checked[item.name]}
              onCheckedChange={() => onToggle(item.name)}
              aria-label={`Mark ${item.name} as picked up`}
            />
            <span className={checked[item.name] ? "flex-1 line-through text-muted-foreground" : "flex-1"}>
              {item.name} — {item.quantity}
            </span>
            {item.ambiguous && (
              <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs text-amber-800">
                check amount
              </span>
            )}
          </li>
        ))}
        {items.length === 0 && <li className="text-sm text-muted-foreground">Nothing here.</li>}
      </ul>
    </details>
  );
}

export function ShoppingListView({ list }: { list: ShoppingList }) {
  const [checked, setChecked] = useState<Record<string, boolean>>({});

  function toggle(name: string) {
    setChecked((c) => ({ ...c, [name]: !c[name] }));
  }

  return (
    <div className="space-y-4">
      <Section
        title="Need to buy"
        help="Perishables and fresh ingredients this week's meals require — things you likely don't already have on hand."
        items={list.needToBuy}
        checked={checked}
        onToggle={toggle}
      />
      <Section
        title="Check pantry"
        help="Shelf-stable staples (oils, spices, grains, canned goods) — check what you already have before adding these to your cart."
        items={list.checkPantry}
        checked={checked}
        onToggle={toggle}
      />
    </div>
  );
}
