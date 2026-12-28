// @vitest-environment node
/**
 * Contrast of the theme token pairs (WCAG 2.x): body and secondary text 4.5:1, controls, borders that carry meaning and the focus ring 3:1.
 * Reads the synced tokens.css (source: brand/guidelines/tokens.css).
 */
import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

type Rgb = [number, number, number];
const hex = (h: string): Rgb => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)) as Rgb;
const lin = (v: number) => {
  const c = v / 255;
  return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
};
const lum = ([r, g, b]: Rgb) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
const ratio = (a: string, b: string) => {
  const [hi, lo] = [lum(hex(a)), lum(hex(b))].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

const css = fs.readFileSync(path.join(process.cwd(), "tokens.css"), "utf-8");
/** The token values of one theme block. */
function theme(selector: string): Record<string, string> {
  const start = css.indexOf(`${selector} {`);
  const block = css.slice(start, css.indexOf("}", start));
  const out: Record<string, string> = {};
  for (const m of block.matchAll(/--ww-([a-z0-9-]+):\s*(#[0-9A-Fa-f]{6})/g)) out[m[1]] = m[2];
  return out;
}
const THEMES = { night: theme(':root, [data-theme="night"]'), day: theme('[data-theme="day"]') };
const CHARCOAL = /--ww-charcoal:\s*(#[0-9A-Fa-f]{6})/.exec(css)![1];

describe.each(Object.entries(THEMES))("token contrast: %s", (_, t) => {
  it("has every colour token as plain hex", () => {
    for (const k of ["bg", "fg", "surface", "border", "border-strong", "dim", "focus", "accent"]) expect(t[k], k).toMatch(/^#[0-9A-Fa-f]{6}$/);
  });

  it("body and secondary text reach 4.5:1 on the page and on a card", () => {
    for (const ground of [t.bg, t.surface]) {
      expect(ratio(t.fg, ground)).toBeGreaterThanOrEqual(4.5);
      expect(ratio(t.dim, ground)).toBeGreaterThanOrEqual(4.5);
    }
  });

  it("control borders and the focus ring reach 3:1 on the page and on a card", () => {
    for (const ground of [t.bg, t.surface]) {
      expect(ratio(t["border-strong"], ground)).toBeGreaterThanOrEqual(3);
      expect(ratio(t.focus, ground)).toBeGreaterThanOrEqual(3);
    }
  });

  it("the chosen option (accent fill, charcoal text, text-colour border) reads at 4.5:1 and stands out at 3:1", () => {
    expect(ratio(CHARCOAL, t.accent)).toBeGreaterThanOrEqual(4.5);
    expect(ratio(t.fg, t.bg)).toBeGreaterThanOrEqual(3);
  });
});

describe("selected states in the stylesheets", () => {
  const css = (p: string) => fs.readFileSync(path.join(process.cwd(), "src", "app", "_ww", p), "utf-8");
  it("the chosen settings option is charcoal text on the accent with a text-colour border, in both themes", () => {
    const rule = /\.ww-seg__opt input:checked \+ span \{([^}]*)\}/.exec(css("settings/settings.css"))![1];
    expect(rule).toMatch(/background: var\(--ww-accent\)/);
    expect(rule).toMatch(/color: var\(--ww-charcoal\)/);
    expect(rule).toMatch(/border-color: var\(--ww-fg\)/);
    for (const t of Object.values(THEMES)) expect(ratio(CHARCOAL, t.accent)).toBeGreaterThanOrEqual(4.5);
  });

  it("the theme switch is a sun and a moon, charcoal on a teal to emerald track and off-white on a charcoal knob, all 4.5:1 or more, and it sits in the footer", () => {
    const ww = css("ww.css");
    expect(ww).toMatch(/\.ww-switch \{[^}]*background: linear-gradient\(90deg, var\(--ww-teal\), var\(--ww-emerald\)\);[^}]*color: var\(--ww-charcoal\)/);
    expect(ww).toMatch(/\.ww-switch\[data-theme-state="night"\] \.ww-switch__slot--night \{ color: var\(--ww-offwhite\); \}/);
    expect(ww).toMatch(/\.ww-switch__knob \{[^}]*background: var\(--ww-charcoal\)/);
    const tokens = fs.readFileSync(path.join(process.cwd(), "tokens.css"), "utf-8");
    const brand = Object.fromEntries([...tokens.matchAll(/--ww-(teal|emerald|charcoal|offwhite):\s*(#[0-9A-Fa-f]{6})/g)].map((m) => [m[1], m[2]]));
    expect(ratio(brand.charcoal, brand.teal)).toBeGreaterThanOrEqual(4.5);
    expect(ratio(brand.charcoal, brand.emerald)).toBeGreaterThanOrEqual(4.5);
    expect(ratio(brand.offwhite, brand.charcoal)).toBeGreaterThanOrEqual(4.5);
    const shell = css("WwShell.tsx");
    expect(shell).not.toMatch(/ConditionGlyph/);
    // the icons are inline drawings (no icon package), one per side of the switch
    expect(shell).toMatch(/<SunIcon \/>/);
    expect(shell).toMatch(/<MoonIcon \/>/);
    // the switch is in the footer, not the header
    const header = /<header[\s\S]*?<\/header>/.exec(shell)![0];
    const footer = /<footer[\s\S]*?<\/footer>/.exec(shell)![0];
    expect(header).not.toMatch(/ThemeSwitch/);
    expect(footer).toMatch(/<ThemeSwitch /);
  });
});

describe("accent", () => {
  it("emerald on the night page is a visible link and state mark (3:1 or more)", () => {
    expect(ratio(THEMES.night.accent, THEMES.night.bg)).toBeGreaterThanOrEqual(3);
  });

  it("teal on the day page is just under 3:1, so it is never the only mark: links keep the text colour, the chosen option gets a text-colour border", () => {
    const r = ratio(THEMES.day.accent, THEMES.day.bg);
    expect(r).toBeLessThan(3);
    expect(r).toBeGreaterThan(2.8);
  });
});
