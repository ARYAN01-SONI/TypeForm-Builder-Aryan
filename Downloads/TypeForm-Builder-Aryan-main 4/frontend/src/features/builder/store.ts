import { create } from "zustand";
import type { SaveStatus } from "./autosave";

/** `selectedId` of the thank-you screen (question IDs are UUIDs). */
export const THANK_YOU = "thank-you";

/** Builder UI state. Server data (the form and its questions) lives in TanStack Query. */
interface BuilderState {
  selectedId: string | null;
  saveStatus: SaveStatus;
  designOpen: boolean;
  select: (id: string | null) => void;
  setDesignOpen: (designOpen: boolean) => void;
}

export const useBuilderStore = create<BuilderState>()((set) => ({
  selectedId: null,
  saveStatus: "saved",
  designOpen: false,
  select: (selectedId) => set({ selectedId }),
  setDesignOpen: (designOpen) => set({ designOpen }),
}));
