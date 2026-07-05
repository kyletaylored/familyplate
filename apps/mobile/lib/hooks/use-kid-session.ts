import { create } from "zustand";

interface KidSessionState {
  memberId: string | null;
  memberName: string | null;
  select: (memberId: string, memberName: string) => void;
  clear: () => void;
}

export const useKidSession = create<KidSessionState>((set) => ({
  memberId: null,
  memberName: null,
  select: (memberId, memberName) => set({ memberId, memberName }),
  clear: () => set({ memberId: null, memberName: null }),
}));
