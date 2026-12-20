// Fixture record/replay for adapter tests (not imported by app code). `replayFetch()` serves files from `__fixtures__/` named after the
// redacted request URL, so a changed URL fails with "no fixture". Each fixture has a `<file>.meta.json` sidecar { url, fetchedAt, kind, docUrl? },
// kind is "recorded" or "synthetic-from-docs" (synthetic ones live in `__fixtures__/synthetic/` and are routed explicitly).
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import type { FetchContext } from "../types";
import { redactUrl } from "./util";

export const FIXTURE_DIR = path.join(process.cwd(), "src", "lib", "data", "sources", "__fixtures__");

export type FixtureMeta = {
  url: string;
  fetchedAt: string;
  kind: "recorded" | "synthetic-from-docs";
  docUrl?: string;
  status?: number;
  contentType?: string;
};

export function fixtureName(url: string): string {
  const safe = redactUrl(url);
  const u = new URL(safe);
  const readable = `${u.hostname}${u.pathname}`.replace(/[^A-Za-z0-9]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 70);
  const hash = crypto.createHash("sha1").update(safe).digest("hex").slice(0, 10);
  return `${readable}__${hash}`;
}

function ext(contentType: string | undefined, body: string): string {
  if (contentType?.includes("zip")) return "zip";
  if (contentType?.includes("json") || /^\s*[[{]/.test(body)) return "json";
  if (contentType?.includes("csv")) return "csv";
  return "txt";
}

export type Route = { match: RegExp; file: string };

export type Replay = { fetch: typeof fetch; calls: string[]; misses: string[] };

/** Serve fixtures instead of the network. `routes` (checked first) map a URL to a file under __fixtures__/. */
export function replayFetch(routes: Route[] = [], dir = FIXTURE_DIR): Replay {
  const calls: string[] = [];
  const misses: string[] = [];
  const f = (async (input: RequestInfo | URL): Promise<Response> => {
    const url = typeof input === "string" ? input : input instanceof URL ? input.toString() : input.url;
    const safe = redactUrl(url);
    calls.push(safe);
    const route = routes.find((r) => r.match.test(safe));
    let file: string | null = route ? path.join(dir, route.file) : null;
    if (!file) {
      const base = path.join(dir, fixtureName(url));
      file = ["json", "csv", "txt", "zip"].map((e) => `${base}.${e}`).find((p) => fs.existsSync(p)) ?? null;
    }
    if (!file || !fs.existsSync(file)) {
      misses.push(safe);
      return new Response(`no fixture for ${safe}`, { status: 599 });
    }
    const body: string | Uint8Array = file.endsWith(".zip") ? new Uint8Array(fs.readFileSync(file)) : fs.readFileSync(file, "utf8");
    const metaFile = `${file}.meta.json`;
    const meta: FixtureMeta | null = fs.existsSync(metaFile) ? JSON.parse(fs.readFileSync(metaFile, "utf8")) : null;
    const status = meta?.status ?? 200;
    return new Response(body as BodyInit, { status, headers: { "content-type": meta?.contentType ?? "application/json", ...(meta ? { "x-fixture-kind": meta.kind } : {}) } });
  }) as typeof fetch;
  return { fetch: f, calls, misses };
}

/** Wrap a real fetch and write every response into __fixtures__/ (used only by the recorder). */
export function recordingFetch(real: typeof fetch, dir = FIXTURE_DIR, opts: { now?: () => Date } = {}): typeof fetch {
  fs.mkdirSync(dir, { recursive: true });
  const now = opts.now ?? (() => new Date());
  return (async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const url = typeof input === "string" ? input : input instanceof URL ? input.toString() : input.url;
    const res = await real(input, init);
    const contentType = res.headers.get("content-type") ?? undefined;
    const isZip = /zip/.test(contentType ?? "") || /\.zip(\?|$)/.test(url);
    const raw = Buffer.from(await res.clone().arrayBuffer());
    const body = isZip ? "" : raw.toString("utf8");
    const base = path.join(dir, `${fixtureName(url)}.${isZip ? "zip" : ext(contentType, body)}`);
    if (isZip) fs.writeFileSync(base, raw);
    else fs.writeFileSync(base, body, "utf8");
    const meta: FixtureMeta = { url: redactUrl(url), fetchedAt: now().toISOString(), kind: "recorded", status: res.status, contentType };
    fs.writeFileSync(`${base}.meta.json`, JSON.stringify(meta, null, 2) + "\n", "utf8");
    return res;
  }) as typeof fetch;
}

export function testContext(fetchImpl: typeof fetch, nowIso: string, env: Record<string, string | undefined> = {}): FetchContext {
  return { fetch: fetchImpl, now: () => new Date(nowIso), env };
}
