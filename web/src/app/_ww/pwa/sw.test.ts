// @vitest-environment node
// public/sw.js run against a fake cache and a fake network.
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { beforeEach, describe, expect, it } from "vitest";

const source = fs.readFileSync(path.join(process.cwd(), "public", "sw.js"), "utf8");
const ORIGIN = "https://weather-warden.vercel.app";

class FakeCache {
  entries = new Map<string, Response>();
  key = (r: Request | string) => (typeof r === "string" ? r : r.url);
  async match(r: Request | string, opts?: { ignoreSearch?: boolean }) {
    const want = new URL(this.key(r));
    for (const [k, v] of this.entries) {
      const have = new URL(k);
      if (opts?.ignoreSearch ? have.origin + have.pathname === want.origin + want.pathname : k === want.href) return v.clone();
    }
    return undefined;
  }
  async put(r: Request | string, res: Response) {
    const k = this.key(r);
    this.entries.delete(k);
    this.entries.set(k, res);
  }
  async keys() {
    return [...this.entries.keys()].map((k) => new Request(k));
  }
  async delete(r: Request | string) {
    return this.entries.delete(this.key(r));
  }
}

type Handler = (event: unknown) => void;
let listeners: Record<string, Handler>;
let stores: Map<string, FakeCache>;
let network: (req: Request) => Promise<Response>;
let fetched: string[];
let claimed: boolean;

function boot() {
  listeners = {};
  stores = new Map();
  fetched = [];
  claimed = false;
  const caches = {
    open: async (n: string) => {
      if (!stores.has(n)) stores.set(n, new FakeCache());
      return stores.get(n)!;
    },
    keys: async () => [...stores.keys()],
    delete: async (n: string) => stores.delete(n),
  };
  const self = {
    location: { origin: ORIGIN },
    addEventListener: (type: string, fn: Handler) => (listeners[type] = fn),
    skipWaiting: () => Promise.resolve(),
    clients: { claim: async () => void (claimed = true) },
  };
  const fetchFn = (req: Request) => {
    fetched.push(req.url);
    return network(req);
  };
  vm.runInNewContext(source, { self, caches, fetch: fetchFn, Response, Request, URL, Promise, Map, Math });
}

/** Sends a request through the worker. Returns null when the worker did not answer it (the browser would go to the network itself). */
async function send(url: string, init: { method?: string; navigate?: boolean } = {}): Promise<Response | null> {
  const request = Object.assign(new Request(url, { method: init.method ?? "GET" }), {});
  Object.defineProperty(request, "mode", { value: init.navigate ? "navigate" : "no-cors" });
  let answer: Promise<Response> | null = null;
  listeners.fetch({ request, respondWith: (p: Promise<Response>) => (answer = p) });
  return answer ? await answer : null;
}

const ok = (body = "page", headers: Record<string, string> = {}) => new Response(body, { status: 200, headers });
const page = (p: string) => `${ORIGIN}${p}`;

beforeEach(() => {
  network = async () => ok();
  boot();
});

describe("service worker: pages", () => {
  it("serves the network and keeps a copy", async () => {
    network = async () => ok("mumbai live");
    const res = await send(page("/mumbai"), { navigate: true });
    expect(await res!.text()).toBe("mumbai live");
    expect(stores.get("ww-pages-v1")!.entries.has(page("/mumbai"))).toBe(true);
  });

  it("serves the saved copy when the network fails, also for another query string", async () => {
    network = async () => ok("saved one");
    await send(page("/mumbai"), { navigate: true });
    network = async () => Promise.reject(new TypeError("offline"));
    expect(await (await send(page("/mumbai"), { navigate: true }))!.text()).toBe("saved one");
    expect(await (await send(page("/mumbai?still=1"), { navigate: true }))!.text()).toBe("saved one");
  });

  it("says so, with a 503, when the page was never saved", async () => {
    network = async () => Promise.reject(new TypeError("offline"));
    const res = (await send(page("/berlin"), { navigate: true }))!;
    expect(res.status).toBe(503);
    expect(await res.text()).toContain("You are offline");
  });

  it("prefers the network over a saved copy, so a connection always shows the latest page", async () => {
    network = async () => ok("v1");
    await send(page("/mumbai"), { navigate: true });
    network = async () => ok("v2");
    expect(await (await send(page("/mumbai"), { navigate: true }))!.text()).toBe("v2");
    expect(await (await stores.get("ww-pages-v1")!.match(page("/mumbai")))!.text()).toBe("v2");
  });

  it("does not keep a page that asks for no-store or private, nor an error", async () => {
    network = async () => ok("secret", { "cache-control": "private, no-store" });
    await send(page("/a"), { navigate: true });
    network = async () => new Response("boom", { status: 500 });
    await send(page("/b"), { navigate: true });
    expect(stores.get("ww-pages-v1")!.entries.size).toBe(0);
  });

  it("keeps at most 30 pages, dropping the oldest", async () => {
    for (let i = 0; i < 35; i++) await send(page(`/p${i}`), { navigate: true });
    const keys = [...stores.get("ww-pages-v1")!.entries.keys()];
    expect(keys).toHaveLength(30);
    expect(keys[0]).toBe(page("/p5"));
  });
});

describe("service worker: what it leaves alone", () => {
  it.each(["/api/v1/city/mumbai", "/auth/signout", "/embed/mumbai", "/_vercel/insights/script.js"])("does not answer a page request for %s", async (p) => {
    expect(await send(page(p), { navigate: true })).toBeNull();
  });

  it("does not answer a POST, another site, or a fetch from the page to the API", async () => {
    expect(await send(page("/api/locate"), { method: "POST" })).toBeNull();
    expect(await send("https://example.com/mumbai", { navigate: true })).toBeNull();
    expect(await send(page("/api/v1/city/mumbai"))).toBeNull();
    expect(await send(page("/api/account/keys"))).toBeNull();
    expect(fetched).toEqual([]);
  });
});

describe("service worker: pictures and build files", () => {
  it("serves a hashed build file from the cache without asking the network again", async () => {
    await send(page("/_next/static/chunks/a.js"));
    await send(page("/_next/static/chunks/a.js"));
    expect(fetched).toHaveLength(1);
  });

  it("serves a plain asset from the cache and refreshes it behind", async () => {
    network = async () => ok("old art");
    await send(page("/city-art/mumbai-day.png"));
    network = async () => ok("new art");
    expect(await (await send(page("/city-art/mumbai-day.png")))!.text()).toBe("old art");
    await new Promise((r) => setTimeout(r, 0));
    expect(await (await stores.get("ww-assets-v1")!.match(page("/city-art/mumbai-day.png")))!.text()).toBe("new art");
  });

  it("serves a saved asset with no network", async () => {
    await send(page("/fonts/x.woff2"));
    network = async () => Promise.reject(new TypeError("offline"));
    expect(await (await send(page("/fonts/x.woff2")))!.text()).toBe("page");
  });
});

describe("service worker: updates", () => {
  it("removes caches from an older version and takes over the open pages", async () => {
    stores.set("ww-pages-v0", new FakeCache());
    stores.set("ww-pages-v1", new FakeCache());
    let done: Promise<unknown> = Promise.resolve();
    listeners.activate({ waitUntil: (p: Promise<unknown>) => (done = p) });
    await done;
    expect([...stores.keys()]).toEqual(["ww-pages-v1"]);
    expect(claimed).toBe(true);
  });
});
