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

  it("the theme control is three radios (monitor, sun, moon) in the footer, the chosen one charcoal on the accent, and the footer is always the night palette", () => {
    const ww = css("ww.css");
    expect(ww).toMatch(/\.ww-theme__input:checked \+ \.ww-theme__face \{[^}]*background: var\(--ww-accent\);[^}]*color: var\(--ww-charcoal\)/);
    for (const t of Object.values(THEMES)) expect(ratio(CHARCOAL, t.accent)).toBeGreaterThanOrEqual(4.5);
    // the icons are inline drawings (no icon package): a monitor, a sun and a moon
    const control = css("ThemeControl.tsx");
    for (const icon of ["SystemIcon", "SunIcon", "MoonIcon"]) expect(control).toMatch(new RegExp(`function ${icon}\\(`));
    expect(control).toMatch(/type="radio"/);
    const shell = css("WwShell.tsx");
    expect(shell).not.toMatch(/ConditionGlyph/);
    // the control is in the footer, not the header
    const header = /<header[\s\S]*?<\/header>/.exec(shell)![0];
    expect(header).not.toMatch(/ThemeControl/);
    expect(shell).toMatch(/<SiteFooter credits=\{credits\} \/>/);
    const footer = /<footer[\s\S]*?<\/footer>/.exec(css("footer/SiteFooter.tsx"))![0];
    expect(footer).toMatch(/<ThemeControl \/>/);
    // always charcoal: the footer element scopes the night tokens, paints the page background token and shows only the light-on-dark logo
    expect(footer).toMatch(/<footer[^>]*data-theme="night"/);
    expect(footer).not.toMatch(/wordmark\.svg/);
    expect(css("footer/footer.css")).toMatch(/\.ww-footer \{[^}]*background: var\(--ww-bg\);[^}]*color: var\(--ww-fg\)/);
    expect(THEMES.night.bg.toLowerCase()).toBe("#111827");
  });

  it("the footer is a copy of Zephium's: pills and social icons round through one variable, hairlines are the text colour at low alpha, no shadows", () => {
    const footer = css("footer/footer.css");
    expect(footer).toMatch(/--ww-footer-pill-radius: 999px;/);
    expect(footer).toMatch(/\.ww-footer__pill \{[^}]*border-radius: var\(--ww-footer-pill-radius\)/);
    expect(footer).toMatch(/\.ww-footer__social a \{[^}]*border-radius: var\(--ww-footer-pill-radius\)/);
    expect(footer).toMatch(/--ww-footer-line: color-mix\(in srgb, var\(--ww-fg\) \d+%, transparent\)/);
    // the link grid is 1.6fr and three equal columns
    expect(footer).toMatch(/grid-template-columns: 1\.6fr repeat\(3, 1fr\)/);
    // two body sizes only, from the tokens
    expect(footer).not.toMatch(/box-shadow|text-shadow|drop-shadow/);
    expect(footer.replace(/\/\*[\s\S]*?\*\//g, "")).not.toMatch(/font-size: \d/);
    // the old footer rules are gone from ww.css
    expect(css("ww.css")).not.toMatch(/\.ww-footer/);
  });

  it("the scrollbar is gray with rounded ends and no background of its own", () => {
    const ww = css("ww.css");
    expect(ww).toMatch(/::-webkit-scrollbar \{[^}]*background: transparent/);
    expect(ww).toMatch(/::-webkit-scrollbar-track \{ background: transparent; \}/);
    expect(ww).toMatch(/::-webkit-scrollbar-thumb \{[^}]*background: var\(--ww-border-strong\);[^}]*border-radius: 999px/);
    expect(ww).toMatch(/scrollbar-color: var\(--ww-border-strong\) transparent/);
    // the gray bar stays visible on the page in both themes (3:1 or more)
    for (const t of Object.values(THEMES)) expect(ratio(t["border-strong"], t.bg)).toBeGreaterThanOrEqual(3);
  });

  it("the page scrollbar floats over the page: the native one is hidden, a rounded gray bar takes its place on a track that starts under the header", () => {
    const ww = css("ww.css");
    expect(ww).toMatch(/html\[data-ww-scroll="custom"\] \{ scrollbar-width: none; --ww-sbw: 0px; \}/);
    expect(ww).toMatch(/html\[data-ww-scroll="custom"\]::-webkit-scrollbar \{ display: none; \}/);
    // the track is fixed to the right edge and the window's bottom; ScrollThumb sets its top to the header's bottom edge
    expect(ww).toMatch(/\.ww-scrolltrack \{[^}]*position: fixed;[^}]*right: 0;[^}]*bottom: 0;[^}]*width: 18px;/);
    // under the header (z-index 40) and its open menus (45), above the page
    const z = Number(/\.ww-scrolltrack \{[^}]*z-index: (\d+)/.exec(ww)![1]);
    expect(z).toBe(39);
    expect(Number(/\.ww-header \{[^}]*z-index: (\d+)/.exec(ww)![1])).toBeGreaterThan(z);
    expect(Number(/\.ww-nav__panel \{[^}]*z-index: (\d+)/.exec(ww)![1])).toBeGreaterThan(z);
    expect(ww).toMatch(/\.ww-scrollthumb::before \{[^}]*border-radius: 999px;[^}]*background: var\(--ww-border-strong\)/);
    // the bar widens under the pointer and while it is dragged
    expect(ww).toMatch(/\.ww-scrolltrack:hover \.ww-scrollthumb::before, \.ww-scrollthumb\[data-drag\]::before \{ inset: 2px;/);
    // high contrast mode and no-JavaScript visitors keep the native bar, and so do touch screens (the prepaint script does not turn the custom bar on)
    expect(ww).toMatch(/forced-colors: active[^}]*\{[^}]*scrollbar-width: auto/);
    expect(ww).toMatch(/html:not\(\[data-ww-scroll="custom"\]\) \.ww-scrolltrack \{ display: none; \}/);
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
