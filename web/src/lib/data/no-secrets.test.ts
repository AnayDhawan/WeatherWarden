// @vitest-environment node
// Gate: no API key (name or value) reaches the client bundle. 1) No "use client" module can import, even transitively, a module that reads keys.
// 2) If `.next/static` or `public/` exists, no registry env var name and no real key value appears in it.
import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { SOURCES } from "./registry/sources";

const WEB = process.cwd();
const SRC = path.join(WEB, "src");
const SERVER_ONLY = [
  "src/lib/data/sources",
  "src/lib/data/cache",
  "src/lib/data/registry",
  "src/lib/data/snapshot/server",
  "src/lib/data/snapshot/store",
  "src/lib/auth/server",
  "src/lib/data/snapshot/service",
  "src/lib/data/snapshot/build",
  "src/lib/data/cityQuery",
  "src/lib/ww/config",
];
const ENV_NAMES = [...new Set(SOURCES.flatMap((s) => s.envVars))];
// Server secrets that are not source keys; checked in the build output only.
const SERVER_SECRETS = ["UPSTASH_REDIS_REST_TOKEN", "CRON_SECRET", "SUPABASE_SERVICE_ROLE_KEY"];

function walk(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) return e.name === "node_modules" || e.name === "__fixtures__" ? [] : walk(p);
    return /\.(ts|tsx)$/.test(e.name) && !/\.test\.(ts|tsx)$/.test(e.name) ? [p] : [];
  });
}

function resolveImport(from: string, spec: string): string | null {
  let base: string;
  if (spec.startsWith("@/")) base = path.join(SRC, spec.slice(2));
  else if (spec.startsWith(".")) base = path.resolve(path.dirname(from), spec);
  else return null;
  for (const c of [base + ".ts", base + ".tsx", path.join(base, "index.ts"), path.join(base, "index.tsx"), base]) {
    if (fs.existsSync(c) && fs.statSync(c).isFile()) return c;
  }
  return null;
}

function importsOf(file: string): string[] {
  const text = fs.readFileSync(file, "utf8");
  const out: string[] = [];
  for (const m of text.matchAll(/(?:import|export)\s[^'"]*?from\s*['"]([^'"]+)['"]|import\s*['"]([^'"]+)['"]|import\(\s*['"]([^'"]+)['"]\s*\)/g)) {
    const r = resolveImport(file, m[1] ?? m[2] ?? m[3]);
    if (r) out.push(r);
  }
  return out;
}

describe("client code cannot reach key-reading modules", () => {
  const files = walk(SRC);
  const clientFiles = files.filter((f) => /^\s*(["'])use client\1/.test(fs.readFileSync(f, "utf8").slice(0, 400).replace(/^\s*\/\*[\s\S]*?\*\/\s*/, "")));

  it("finds the client files (sanity)", () => {
    expect(files.length).toBeGreaterThan(50);
    expect(clientFiles.length).toBeGreaterThan(3);
  });

  it("no 'use client' file transitively imports a server-only data module", () => {
    const bad: string[] = [];
    for (const entry of clientFiles) {
      const seen = new Set<string>();
      const stack = [entry];
      while (stack.length) {
        const f = stack.pop()!;
        if (seen.has(f)) continue;
        seen.add(f);
        const rel = path.relative(WEB, f).split(path.sep).join("/");
        if (SERVER_ONLY.some((s) => rel === `${s}.ts` || rel.startsWith(`${s}/`) || rel.startsWith(`${s}.`))) bad.push(`${path.relative(WEB, entry)} -> ${rel}`);
        stack.push(...importsOf(f));
      }
    }
    expect(bad).toEqual([]);
  });

  it("only server-only modules mention a registry env var name", () => {
    const offenders: string[] = [];
    for (const f of files) {
      const rel = path.relative(WEB, f).split(path.sep).join("/");
      if (SERVER_ONLY.some((s) => rel.startsWith(s))) continue;
      const text = fs.readFileSync(f, "utf8");
      for (const n of ENV_NAMES) if (text.includes(n)) offenders.push(`${rel}: ${n}`);
    }
    // Docs-only mentions in comments of other tracks' modules would show here; keep this list empty.
    expect(offenders).toEqual([]);
  });
});

describe("build output has no keys", () => {
  const roots = ["public", path.join(".next", "static")].map((r) => path.join(WEB, r)).filter((r) => fs.existsSync(r));
  const hasBuild = fs.existsSync(path.join(WEB, ".next", "static"));

  function allFiles(dir: string): string[] {
    return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? allFiles(path.join(dir, e.name)) : [path.join(dir, e.name)]));
  }

  it.skipIf(!hasBuild)("no env var name or key value in .next/static or public/", () => {
    const names = [...ENV_NAMES, ...SERVER_SECRETS];
    const secretValues = names.map((n) => process.env[n]).filter((v): v is string => !!v && v.length >= 8);
    const hits: string[] = [];
    for (const root of roots) {
      for (const f of allFiles(root)) {
        if (/\.(png|jpg|jpeg|webp|ico|woff2?|ttf|gif|mp4|webm)$/i.test(f)) continue;
        const text = fs.readFileSync(f, "utf8");
        for (const n of names) if (text.includes(n)) hits.push(`${path.relative(WEB, f)}: name ${n}`);
        for (const v of secretValues) if (text.includes(v)) hits.push(`${path.relative(WEB, f)}: a key value`);
      }
    }
    expect(hits).toEqual([]);
  });
});
