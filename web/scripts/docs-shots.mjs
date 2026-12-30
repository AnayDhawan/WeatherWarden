// Screenshots for the docs pages, from a built site: npm run build && npm run docs:shots
// Day theme, 1280 px, no keys and signed out, so no account detail can appear.
import fs from "node:fs";
import path from "node:path";
import { launchBrowser, openPage, startServer, WEB } from "../e2e/lib.mjs";

const OUT = path.join(WEB, "public", "docs");
const SHOTS = [
  { id: "home", route: "/", width: 1280, height: 800 },
  { id: "city", route: "/mumbai", width: 1280, height: 800, scene: true },
  { id: "ward", route: "/mumbai/A", width: 1280, height: 800, scene: true },
  { id: "dashboard", route: "/dashboard", width: 1280, height: 800, scene: true },
  { id: "settings", route: "/settings", width: 1280, height: 800 },
  // The widget is a plain page of its own, at the size the recipe embeds it. It builds from live sources.
  { id: "embed", route: "/embed/mumbai?theme=day", width: 320, height: 340 },
];

const day = (iso) => iso.slice(0, 10);
const recorded = day(JSON.parse(fs.readFileSync(path.join(WEB, "src/lib/data/sources/__fixtures__/RECORDED_AT.json"), "utf8")).iso);
const takenOn = day(new Date().toISOString());

fs.mkdirSync(OUT, { recursive: true });
const server = await startServer();
const browser = await launchBrowser();
const manifest = {};
try {
  for (const shot of SHOTS) {
    const file = path.join(OUT, `${shot.id}.png`);
    let dataDate = recorded;
    if (shot.id === "embed") {
      const page = await browser.newPage({ viewport: { width: shot.width, height: shot.height } });
      const res = await page.goto(server.base + shot.route, { waitUntil: "networkidle" });
      if (res?.status() !== 200) throw new Error(`${shot.route}: HTTP ${res?.status()}`);
      dataDate = /as of (\d{4}-\d{2}-\d{2})/.exec(await page.content())[1];
      await page.screenshot({ path: file });
      await page.close();
    } else {
      const { page, context } = await openPage(browser, server.base, shot.route, { theme: "day", width: shot.width, height: shot.height, scene: shot.scene, reducedMotion: true });
      await page.screenshot({ path: file });
      await context.close();
    }
    manifest[shot.id] = { width: shot.width, height: shot.height, takenOn, dataDate };
    console.log(`${shot.id}: ${Math.round(fs.statSync(file).size / 1024)} kB`);
  }
} finally {
  await browser.close();
  server.stop();
}
fs.writeFileSync(path.join(WEB, "src", "lib", "ww", "docShots.json"), `${JSON.stringify(manifest, null, 2)}\n`);
