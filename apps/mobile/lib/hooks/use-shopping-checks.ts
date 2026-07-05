import { create } from "zustand";

interface ShoppingChecksState {
  weekStart: string | null;
  checked: Record<string, boolean>;
  toggle: (weekStart: string, itemName: string) => void;
}

export const useShoppingChecks = create<ShoppingChecksState>((set, get) => ({
  weekStart: null,
  checked: {},
  toggle: (weekStart, itemName) => {
    const current = get();
    // Reset the checklist whenever the visible week changes.
    const checked = current.weekStart === weekStart ? { ...current.checked } : {};
    checked[itemName] = !checked[itemName];
    set({ weekStart, checked });
  },
}));
