// Browser half of `npm run perf`: scene frame time (1x and 4x CPU), the hidden tab, and heap growth over a soak.
// Needs Chrome and a build, or BASE_URL. Run: BASE_URL=https://weather-warden.vercel.app SOAK_MINUTES=30 node scripts/perf-browser.mjs
import { launchBrowser, openPage, startServer } from "../e2e/lib.mjs";

const CITIES = ["mumbai", "new-york-city", "singapore", "berlin"];
const SOAK_MINUTES = Number(process.env.SOAK_MINUTES ?? 30);
const SECONDS = 10;

const server = await startServer();
const browser = await launchBrowser();

async function open(city) {
  const { page, context } = await openPage(browser, server.base, `/${city}`, { theme: "night", width: 1280, height: 800, scene: true });
  const cdp = await context.newCDPSession(page);
  await cdp.send("Performance.enable");
  const metric = async (name) => (await cdp.send("Performance.getMetrics")).metrics.find((m) => m.name === name).value;
  return { page, context, cdp, metric };
}

/** The 95th percentile time of the animation frame callbacks over a few seconds, timed inside the page so throttling counts. */
async function frameP95(tab) {
  return tab.page.evaluate(async (ms) => {
    const real = window.requestAnimationFrame.bind(window);
    const times = [];
    window.requestAnimationFrame = (cb) =>
      real((t) => {
        const from = performance.now();
        cb(t);
        times.push(performance.now() - from);
      });
    await new Promise((r) => setTimeout(r, ms));
    window.requestAnimationFrame = real;
    times.sort((x, y) => x - y);
    // The screen calls twice as often as the scene draws, so the drawn frames are the slower half: their p95 is here.
    return { p95: times[Math.floor(times.length * 0.975)] ?? 0, frames: times.length };
  }, SECONDS * 1000);
}

/** All main thread work, as a share of one core. */
async function busy(tab) {
  const before = await tab.metric("TaskDuration");
  await tab.page.waitForTimeout(SECONDS * 1000);
  return (((await tab.metric("TaskDuration")) - before) / SECONDS) * 100;
}

for (const city of CITIES) {
  const tab = await open(city);
  // The first seconds are the browser still compiling, so they are not counted.
  await tab.page.waitForTimeout(SECONDS * 1000);
  const normal = await frameP95(tab);
  await tab.cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  const slow = await frameP95(tab);
  await tab.cdp.send("Emulation.setCPUThrottlingRate", { rate: 1 });
  // Headless Chrome does not hide background tabs, so the page is told it is hidden.
  await tab.page.evaluate(() => {
    Object.defineProperty(document, "hidden", { configurable: true, get: () => true });
    Object.defineProperty(document, "visibilityState", { configurable: true, get: () => "hidden" });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await tab.page.waitForTimeout(1000);
  const hidden = await busy(tab);
  console.log(`${city}: p95 ${normal.p95.toFixed(2)} ms at 1x (budget 3), ${slow.p95.toFixed(2)} ms at 4x (budget 8), ${normal.frames} and ${slow.frames} frames, ${hidden.toFixed(1)}% of a core when hidden`);
  await tab.context.close();
}

if (SOAK_MINUTES > 0) {
  const tab = await open("mumbai");
  const heap = async () => {
    await tab.cdp.send("HeapProfiler.collectGarbage");
    return (await tab.metric("JSHeapUsedSize")) / 1e6;
  };
  await tab.page.waitForTimeout(10_000);
  const start = await heap();
  await tab.page.waitForTimeout(SOAK_MINUTES * 60_000);
  const end = await heap();
  console.log(`mumbai soak, ${SOAK_MINUTES} min: heap ${start.toFixed(1)} MB to ${end.toFixed(1)} MB, ${(((end - start) / start) * 100).toFixed(1)}% (budget 10%)`);
}

await browser.close();
server.stop();
