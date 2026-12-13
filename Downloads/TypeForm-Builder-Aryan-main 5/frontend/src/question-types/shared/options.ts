import type { OptionOut } from "@/types/api";

// Options added in the builder get a draft ID until the server assigns a real one.
const DRAFT_PREFIX = "draft-";

export const newOption = (): OptionOut => ({
  id: `${DRAFT_PREFIX}${crypto.randomUUID()}`,
  label: "",
  position: 0,
});

export const isDraftOption = (id: string) => id.startsWith(DRAFT_PREFIX);
