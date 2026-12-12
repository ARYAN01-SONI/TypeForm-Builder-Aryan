import { vi } from "vitest";

// next/font only works inside the Next.js compiler; here each loader returns its font's name.
vi.mock("next/font/google", () => {
  const font = (name: string) => () => ({ style: { fontFamily: `'${name}'` } });
  return {
    Montserrat: font("Montserrat"),
    Lora: font("Lora"),
    Nunito: font("Nunito"),
    JetBrains_Mono: font("JetBrains Mono"),
  };
});
