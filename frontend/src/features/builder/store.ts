import { create } from "zustand";

/** Builder UI state. Server data (the form and its questions) lives in TanStack Query. */
interface BuilderState {
  selectedId: string | null;
  /** True while edits are waiting to be saved or are being saved. */
  saving: boolean;
  select: (id: string | null) => void;
}

export const useBuilderStore = create<BuilderState>()((set) => ({
  selectedId: null,
  saving: false,
  select: (selectedId) => set({ selectedId }),
}));
