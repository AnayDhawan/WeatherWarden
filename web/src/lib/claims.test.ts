// @vitest-environment node
// Claims linter: a number in visible text must match the value in the code it describes, or be listed below with a reason.
import fs from "node:fs";
import path from "node:path";
import ts from "typescript";
import { describe, expect, it } from "vitest";
import { CACHE_DATA } from "./api/v1";
import { DISAGREE_SPREAD_C } from "./data/fusion/temp-uncertainty";
import { FRESH_MS, STALE_MS } from "./data/snapshot/service";
import { wbgtSchemeFor } from "./heat/bands";
import { KEY_REQUESTS_PER_MINUTE, REQUESTS_PER_MINUTE } from "./rateLimit";
import { loadCities } from "./ww/config";

const SRC = path.join(process.cwd(), "src");
// The design page is a specimen of made-up examples; the other two hold code samples and drawing numbers.
const SKIP = ["app/design/", "app/api/", "lib/ww/recipes.ts", "lib/ww/wordmark.ts"];

const [, sMaxAge, revalidate] = /s-maxage=(\d+), stale-while-revalidate=(\d+)/.exec(CACHE_DATA)!;

const [low, moderate] = wbgtSchemeFor("singapore")!.bands;

// Built from the code, so a changed value leaves the old typed number unmatched and the test fails.
const FROM_CODE = [
  `${loadCities().length} cities`,
  `${REQUESTS_PER_MINUTE} requests a minute`,
  `${KEY_REQUESTS_PER_MINUTE} requests a minute`,
  `${FRESH_MS / 60_000} minutes`,
  `${STALE_MS / 60_000} minutes`,
  `stale up to ${STALE_MS / 60_000}`,
  `Past ${STALE_MS / 60_000} minutes`,
  `${Number(sMaxAge) / 60} minutes fresh`,
  `${Number(revalidate) / 60} minutes stale`,
  `more than ${DISAGREE_SPREAD_C} degrees C`,
  `below ${low.upToC} degrees C is low, ${low.upToC} up to ${moderate.upToC} is moderate and ${moderate.upToC} and above is high`,
];

// Fixed facts that no code value holds.
const ALLOWED: [RegExp, string][] = [
  [/\bJersey 10\b/g, "the name of a font"],
  [/\b24 hours\b/g, "the hourly strip always holds the next 24 hours"],
  [/\b(401|429) (for|with)\b/g, "HTTP status codes"],
  [/\b(Apache( License)?|CC BY|OpenAPI|Open Font License) \d\.\d\b/g, "licence and format versions"],
  [/\b(2014|2024) (US PM2\.5 )?(breakpoints|bands)\b/g, "the year an index standard was published"],
  [/\b80 percent interval holds 80 percent\b/g, "what the interval means, not a result"],
  [/\bat least 200 paired hours\b/g, "the minimum sample rule, BUILD_PLAN P4-05"],
  [/\babout 110 metres\b/g, "3 decimals of a degree, the size roundCoord() in lib/locate/locate.ts names"],
  [/\b\d{1,2} (January|February|March|April|May|June|July|August|September|October|November|December) \d{4}\b/g, "the date a trust page was last edited (TRUST_UPDATED)"],
];

function files(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(path.join(dir, e.name)) : [path.join(dir, e.name)]));
}

// Attributes that are styling or drawing, not words on the page.
const NOT_TEXT = /^(className|d|viewBox|transform|style|points|sizes|width|height|x|y|data-.*)$/;

/** Every piece of prose in a file: JSX text, and strings that read like a sentence or a label. */
function prose(file: string): string[] {
  const sf = ts.createSourceFile(file, fs.readFileSync(file, "utf8"), ts.ScriptTarget.Latest, true);
  const out: string[] = [];
  const visit = (n: ts.Node) => {
    if (ts.isImportDeclaration(n) || (ts.isJsxAttribute(n) && NOT_TEXT.test(n.name.getText()))) return;
    let text: string | null = null;
    if (ts.isJsxText(n)) text = n.text;
    else if (ts.isStringLiteralLike(n) || ts.isTemplateHead(n) || ts.isTemplateMiddle(n) || ts.isTemplateTail(n)) text = n.text;
    if (text && /[A-Za-z]{3,}/.test(text) && text.trim().includes(" ")) out.push(text.replace(/\s+/g, " ").trim());
    ts.forEachChild(n, visit);
  };
  visit(sf);
  return out;
}

/** The numbers left in a text once the known phrases are taken out. A number is a whole word: "PM2.5" and "v1" are names. */
function unexplained(text: string): boolean {
  let rest = text;
  for (const phrase of FROM_CODE) rest = rest.split(phrase).join(" ");
  for (const [pattern] of ALLOWED) rest = rest.replace(pattern, " ");
  return /(^|[\s(])\d+([.,]\d+)?(?![\w:/-])/.test(rest);
}

describe("claims linter", () => {
  const list = files(SRC)
    .map((f) => path.relative(SRC, f).split(path.sep).join("/"))
    .filter((f) => /^(app|lib\/ww)\/.*\.tsx?$/.test(f) && !/\.test\./.test(f) && !SKIP.some((s) => f.startsWith(s)));

  it("finds no number that is typed by hand and not explained", () => {
    expect(list.length).toBeGreaterThan(50);
    const bad = list.flatMap((f) => prose(path.join(SRC, f)).filter(unexplained).map((t) => `${f}: ${t}`));
    expect(bad).toEqual([]);
  });

  it("catches a count that no longer matches", () => {
    expect(unexplained(`Numbers for ${loadCities().length + 1} cities.`)).toBe(true);
    expect(unexplained(`Numbers for ${loadCities().length} cities.`)).toBe(false);
  });
});
