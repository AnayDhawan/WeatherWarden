// What a visitor must never read: a TODO, or a raw kebab-case code ("baseline-model-unavailable"). Text inside <code> is a shown identifier
// and is left out. A few English compounds written with a hyphen in source names and licences are allowed. Shared by the vitest guard
// (app/_ww/visibleText.test.tsx) and the browser check (web/scripts/shots.mjs keeps a copy of the same rule).

/** Hyphenated English words that are not codes. */
export const ENGLISH_COMPOUNDS: readonly string[] = ["multi-model", "real-time", "fair-use", "sea-facing", "off-white", "low-cost", "built-up", "site-specific", "non-exclusive", "non-transferable"];

/** Plan, release and ticket ids from the build notes (R-8X, P8-01, QW4, QK41, W1-13): never on a public page. */
const TICKET = /\b(?:R-\d+X?|P\d+X?-\d+|P\d+X|QW\d+|QK\d+|W\d-\d+)\b/g;

/** An environment variable name (words joined by underscores): an operator's setting, never a visitor's word. */
const ENV_NAME = /\b[A-Z][A-Z0-9]*(?:_[A-Z0-9]+)+\b/g;

const CODE = /(?<![\w/.@#:-])[a-z][a-z0-9]*(?:-[a-z0-9]+)+(?![\w/-])/g;

/** Every TODO and every code-like word in the text. */
export function leaks(text: string): string[] {
  const out: string[] = [];
  if (/\bTODO\b/.test(text)) out.push("TODO");
  for (const m of text.match(CODE) ?? []) if (!ENGLISH_COMPOUNDS.includes(m)) out.push(m);
  for (const m of text.match(TICKET) ?? []) out.push(m);
  for (const m of text.match(ENV_NAME) ?? []) out.push(m);
  return [...new Set(out)];
}

/** The visible text of an element, with <code>, <script> and <style> left out. */
export function textOutsideCode(root: Element): string {
  const clone = root.cloneNode(true) as Element;
  clone.querySelectorAll("code, script, style").forEach((n) => n.remove());
  // text nodes joined with a space, so the words of two neighbouring elements never run together
  const parts: string[] = [];
  const walk = clone.ownerDocument.createTreeWalker(clone, 4);
  for (let n = walk.nextNode(); n; n = walk.nextNode()) parts.push(n.nodeValue ?? "");
  return parts.join(" ");
}
