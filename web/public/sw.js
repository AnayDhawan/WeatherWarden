/*
 * WeatherWarden service worker. It does two things and nothing else: keeps the pages and pictures you opened so they open again
 * without a network, and says so when there is none. No push, no background sync, and it never touches /api/, /auth/ or any
 * request that is not a plain GET. The network always wins when there is one: a saved page is only used when the fetch fails.
 * Plain JavaScript because it runs outside the app bundle; sw.test.ts runs it against a fake cache.
 */
const PAGES = "ww-pages-v1";
const ASSETS = "ww-assets-v1";
const MAX_PAGES = 30;
// Hashed build files never change under one URL. The other prefixes can, so they are served from the cache and refreshed behind it.
const HASHED = "/_next/static/";
const PLAIN = ["/fonts/", "/city-art/", "/scenery/", "/brand/"];
// Never answered from a cache, even as a page.
const SKIP = ["/api/", "/auth/", "/_next/", "/_vercel/", "/embed/"];

const OFFLINE_PAGE =
  '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="dark light"><title>Offline | WeatherWarden</title></head>' +
  '<body style="font-family:ui-monospace,Menlo,Consolas,monospace;max-width:32rem;margin:3rem auto;padding:0 1rem;line-height:1.5">' +
  "<h1>You are offline</h1><p>This page is not saved on this device. Pages you open while you have a connection are kept for the next time you do not.</p>" +
  '<p><a href="/">Try the home page</a></p></body></html>';

self.addEventListener("install", () => self.skipWaiting());

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== PAGES && k !== ASSETS).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

/** A response worth keeping: a good answer that did not ask to be kept private or fresh. */
function keepable(res) {
  if (!res || res.status !== 200 || res.type === "opaque") return false;
  return !/no-store|private/i.test(res.headers.get("cache-control") || "");
}

async function trim(cache) {
  const keys = await cache.keys();
  for (let i = 0; i < keys.length - MAX_PAGES; i++) await cache.delete(keys[i]);
}

async function page(req) {
  const cache = await caches.open(PAGES);
  try {
    const res = await fetch(req);
    if (keepable(res)) {
      await cache.put(req, res.clone());
      await trim(cache);
    }
    return res;
  } catch {
    const saved = (await cache.match(req)) || (await cache.match(req, { ignoreSearch: true }));
    return saved || new Response(OFFLINE_PAGE, { status: 503, headers: { "content-type": "text/html; charset=utf-8" } });
  }
}

async function asset(req, hashed) {
  const cache = await caches.open(ASSETS);
  const saved = await cache.match(req);
  const refresh = () =>
    fetch(req).then((res) => {
      if (keepable(res)) cache.put(req, res.clone());
      return res;
    });
  if (saved) {
    if (!hashed) refresh().catch(() => {});
    return saved;
  }
  return refresh();
}

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  const path = url.pathname;
  if (req.mode === "navigate") {
    if (SKIP.some((p) => path.startsWith(p))) return;
    event.respondWith(page(req));
    return;
  }
  if (path.startsWith(HASHED)) event.respondWith(asset(req, true));
  else if (PLAIN.some((p) => path.startsWith(p))) event.respondWith(asset(req, false));
});
