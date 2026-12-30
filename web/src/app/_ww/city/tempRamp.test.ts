// @vitest-environment node
/** The temperature ramp tokens (--ww-temp-1 to 6): present in both theme blocks of both token files, identical files, and 4.5:1 on the card colour. */
import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { TEMP_WORDS, ageWords, compass, tempStep } from "@/lib/ww/cityView";

const hex = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const lin = (v: number) => {
  const c = v / 255;
  return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
};
const lum = (h: string) => {
  const [r, g, b] = hex(h);
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
};
const ratio = (a: string, b: string) => {
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

const read = (p: string) => fs.readFileSync(path.join(process.cwd(), p), "utf-8").replace(/\r\n/g, "\n");
const css = read("tokens.css");
function theme(selector: string): Record<string, string> {
  const start = css.indexOf(`${selector} {`);
  const block = css.slice(start, css.indexOf("\n}", start));
  const out: Record<string, string> = {};
  for (const m of block.matchAll(/--ww-([a-z0-9-]+):\s*(#[0-9A-Fa-f]{6})/g)) out[m[1]] = m[2];
  return out;
}
const THEMES = { night: theme(':root, [data-theme="night"]'), day: theme('[data-theme="day"]') };

describe.each(Object.entries(THEMES))("temperature ramp: %s", (_, t) => {
  it("has six steps, each readable as text on the card colour (4.5:1)", () => {
    for (let n = 1; n <= 6; n++) {
      expect(t[`temp-${n}`], `temp-${n}`).toMatch(/^#[0-9A-Fa-f]{6}$/);
      expect(ratio(t[`temp-${n}`], t.surface), `temp-${n} on surface`).toBeGreaterThanOrEqual(4.5);
    }
  });
});

describe("temperature ramp files and helpers", () => {
  it("the brand copy of tokens.css is identical", () => {
    expect(read(path.join("..", "brand", "guidelines", "tokens.css"))).toBe(css);
  });

  it("steps run cold to extreme with the degree C edges", () => {
    expect([-5, 4.9, 5, 14.9, 15, 22.9, 23, 29.9, 30, 36.9, 37, 45].map(tempStep)).toEqual([1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6]);
    expect(Object.values(TEMP_WORDS)).toEqual(["cold", "cool", "mild", "warm", "hot", "extreme"]);
  });

  it("ages and compass points read as words", () => {
    expect(ageWords(30 * 60_000)).toBe("30 min");
    expect(ageWords(5 * 3_600_000)).toBe("5 h");
    expect(ageWords(34 * 86_400_000)).toBe("34 days");
    expect([0, 44, 90, 225, 350].map(compass)).toEqual(["N", "NE", "E", "SW", "N"]);
  });
});
