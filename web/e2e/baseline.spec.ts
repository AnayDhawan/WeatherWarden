import { expect, test, type Page } from "@playwright/test";

const CITIES = [
  "new-york-city",
  "mumbai",
  "singapore",
  "berlin",
  "delhi-ncr",
  "london",
  "paris",
  "sydney",
  "melbourne",
  "san-francisco",
  "dubai",
  "nairobi",
  "stockholm",
  "bengaluru",
  "rio-de-janeiro",
  "mcmurdo-antarctica",
];

async function canvasHash(page: Page): Promise<string> {
  return page.evaluate(() => {
    const c = document.querySelector<HTMLCanvasElement>("canvas.ww-drawn");
    if (!c) return "missing";
    const d = c.getContext("2d")!.getImageData(0, 0, 320, 180).data;
    let h = 2166136261;
    for (let i = 0; i < d.length; i += 4) {
      h = Math.imul(h ^ d[i] ^ (d[i + 1] << 8) ^ (d[i + 2] << 16), 16777619) >>> 0;
    }
    return h.toString(16);
  });
}

async function readyScene(page: Page, route: string) {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(route, { waitUntil: "networkidle" });
  await page.waitForSelector('canvas.ww-drawn[data-ready="1"]', { timeout: 15_000 });
  return errors;
}

test.describe("every city mounts and the scene is ready", () => {
  for (const city of CITIES) {
    test(city, async ({ page }) => {
      const errors = await readyScene(page, `/${city}?still=1`);
      const scene = await page.evaluate(() => {
        const c = document.querySelector<HTMLCanvasElement>("canvas.ww-drawn")!;
        const d = c.getContext("2d")!.getImageData(0, 0, 320, 180).data;
        const seen = new Set<number>();
        for (let i = 0; i < d.length; i += 4) seen.add((d[i] << 16) | (d[i + 1] << 8) | d[i + 2]);
        const r = c.getBoundingClientRect();
        const stage = (c.closest(".ww-scenehero__stage") ?? c.parentElement!).getBoundingClientRect();
        return {
          colours: seen.size,
          ratio: r.width / r.height,
          // the drawn scene is the full-bleed hero, so it covers its stage (it may be cropped), never leaves a gap
          covers: r.left <= stage.left + 1 && r.right >= stage.right - 1 && r.top <= stage.top + 1 && r.bottom >= stage.bottom - 1,
          hidden: c.getAttribute("aria-hidden"),
        };
      });
      expect(errors).toEqual([]);
      expect(scene.colours).toBeGreaterThanOrEqual(20);
      expect(Math.abs(scene.ratio - 16 / 9)).toBeLessThan(0.02);
      expect(scene.covers).toBe(true);
      expect(scene.hidden).toBe("true");
    });
  }
});

test.describe("theme toggle keeps the scene pixels", () => {
  for (const city of ["mumbai", "berlin"]) {
    test(city, async ({ page }) => {
      await readyScene(page, `/${city}?still=1`);
      await expect(page.locator("[data-testid=ww-shell]")).toHaveAttribute("data-theme", "night");
      const before = await canvasHash(page);
      await page.getByTestId("theme-toggle").click();
      await expect(page.locator("[data-testid=ww-shell]")).toHaveAttribute("data-theme", "day");
      await page.waitForTimeout(300);
      const after = await canvasHash(page);
      expect(before).not.toBe("missing");
      expect(after).toBe(before);
    });
  }
});

test.describe("settings persist across a reload", () => {
  test("units, aqi standard and language survive", async ({ page }) => {
    await page.goto("/settings", { waitUntil: "networkidle" });
    await page.getByTestId("setting-units").getByLabel("imperial").check();
    await page.getByTestId("setting-aqiStandard").getByLabel("local index").check();
    await page.getByTestId("setting-language").selectOption("en");
    await expect(page.getByRole("status")).toHaveText("saved on this device");
    await page.reload({ waitUntil: "networkidle" });
    await expect(page.getByTestId("setting-units").getByLabel("imperial")).toBeChecked();
    await expect(page.getByTestId("setting-aqiStandard").getByLabel("local index")).toBeChecked();
    expect(await page.getByTestId("setting-language").inputValue()).toBe("en");
    const saved = await page.evaluate(() => JSON.parse(localStorage.getItem("ww-settings") ?? "{}"));
    expect(saved.settings.units).toBe("imperial");
  });
});
