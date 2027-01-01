// @vitest-environment node
import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { PALETTE_TOKENS } from "./palette";

const css = fs.readFileSync(path.join(process.cwd(), "tokens.css"), "utf8");

describe("share card palette", () => {
  // The first definition of each name in tokens.css is the night theme's (the file opens on `:root, [data-theme="night"]`).
  it.each(PALETTE_TOKENS)("%s is %s in tokens.css", (name, hex) => {
    const m = new RegExp(`${name}:\\s*(#[0-9A-Fa-f]{6})`).exec(css);
    expect(m, name).not.toBeNull();
    expect(m![1].toUpperCase()).toBe(hex.toUpperCase());
  });
});
