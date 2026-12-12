import { create } from "zustand";
import type { SaveStatus } from "./autosave";

/** Builder UI state. Server data (the form and its questions) lives in TanStack Query. */
interface BuilderState {
  selectedId: string | null;
  saveStatus: SaveStatus;
  select: (id: string | null) => void;
}

export const useBuilderStore = create<BuilderState>()((set) => ({
  selectedId: null,
  saveStatus: "saved",
  select: (selectedId) => set({ selectedId }),
}));
