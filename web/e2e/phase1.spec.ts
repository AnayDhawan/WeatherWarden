import { test, expect } from "@playwright/test";

test.describe.configure({ timeout: 120_000 });

const widths = [320, 360, 390, 768, 1280];
const terms = ["good", "moderate", "unhealthy for sensitive groups", "unhealthy", "very unhealthy", "hazardous"];

for (const width of widths) {
  for (const colorScheme of ["dark", "light"] as const) {
    test(`phase one geometry ${width} ${colorScheme}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
      for (const route of ["/mumbai", "/london", "/docs", "/methodology", "/sources", "/about", "/settings", "/?still=1"]) {
        await page.goto(route, { waitUntil: "networkidle" });
        await page.evaluate(() => document.fonts.ready);
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), route).toBe(true);
        if (route === "/mumbai") {
          const dates = page.locator(".ww-metric .ww-stat__date time");
          expect(await dates.count()).toBe(4);
          for (const date of await dates.all()) {
            expect(await date.evaluate((el) => {
              const card = el.closest(".ww-metric")!.getBoundingClientRect();
              const range = document.createRange();
              range.selectNodeContents(el);
              return [...range.getClientRects()].every((rect) => rect.right <= card.right && rect.left >= card.left);
            })).toBe(true);
            await expect(date).toContainText("UTC");
          }
          const badge = page.locator(".ww-metric .ww-risk").first();
          await expect(badge).toBeVisible();
          for (const term of terms) {
            const fits = await badge.evaluate((el, word) => {
              const label = el.querySelector(".ww-risk__word")!;
              label.textContent = word;
              const bounds = el.getBoundingClientRect();
              const card = el.closest(".ww-metric")!.getBoundingClientRect();
              const node = label.firstChild!;
              const range = document.createRange();
              for (const match of word.matchAll(/\S+/g)) {
                range.setStart(node, match.index!);
                range.setEnd(node, match.index! + match[0].length);
                const lines = [...range.getClientRects()];
                if (lines.length !== 1 || lines[0].right > bounds.right || lines[0].right > card.right) return false;
              }
              return true;
            }, term);
            expect(fits, term).toBe(true);
          }
        }
        if (route === "/london") {
          await expect(page.getByTestId("no-live-reason")).toHaveText("not in the recorded set");
          await expect(page.getByTestId("cities-with-data").getByRole("link", { name: "Mumbai" })).toBeVisible();
          await expect(page.locator(".ww-cityhead__row")).toHaveCount(0);
          await page.getByRole("button", { name: "Cities", exact: true }).click();
          await expect(page.getByRole("link", { name: "London no live data" })).toBeVisible();
          const menu = page.locator(".ww-nav__panel:not([hidden])");
          expect(await menu.evaluate((el) => el.getBoundingClientRect().right <= innerWidth)).toBe(true);
        }
        if (route === "/docs") {
          const sizes = await page.getByTestId("docs-list").locator("li").evaluateAll((els) => els.map(el => Math.round(el.getBoundingClientRect().top)));
          const rows = [...new Set(sizes)].map(y => sizes.filter(n => n === y).length);
          expect(rows.every(n => n === rows[0])).toBe(true);
        }
        if (route.startsWith("/?")) {
          const cue = page.getByTestId("hero-cue");
          await expect(cue).toBeInViewport();
          expect(await cue.evaluate(el => getComputedStyle(el, "::after").animationName)).toBe("none");
        }
      }
    });
  }
}

test("390px internal link and button height audit", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const route of ["/", "/about", "/sources", "/settings", "/docs"]) {
    await page.goto(route, { waitUntil: "networkidle" });
    const audit = async () => page.locator("a[href], button, summary").evaluateAll(elements => elements.flatMap(el => {
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height || getComputedStyle(el).visibility === "hidden" || el.closest("[aria-hidden=true]")) return [];
      if (el instanceof HTMLAnchorElement && el.origin !== location.origin) return [];
      if (r.height >= 44) return [];
      return [{ label: el.textContent?.trim().replace(/\s+/g, " "), height: Math.round(r.height * 10) / 10 }];
    }));
    const short = await audit();
    if (route === "/") {
      await page.evaluate(() => window.scrollTo({ top: 3, behavior: "instant" }));
      await expect(page.getByRole("button", { name: "Cities", exact: true })).toBeVisible();
    }
    const menuShort = [];
    for (const name of ["Cities", "Data", "Docs", "About"]) {
      await page.getByRole("button", { name, exact: true }).click();
      menuShort.push(...await audit());
      await page.keyboard.press("Escape");
    }
    // This is a measurement, not a blanket 44px requirement for inline prose links.
    console.log(`touch audit ${route}: ${JSON.stringify([...new Map([...short, ...menuShort].map(item => [JSON.stringify(item), item])).values()])}`);
  }
});

test("emulated touch viewport: real device review remains separate", async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  const page = await context.newPage();
  for (const colorScheme of ["dark", "light"] as const) {
    await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
    for (const route of ["/", "/cities", "/mumbai", "/mumbai/A", "/dashboard", "/settings", "/docs/getting-started", "/docs/api", "/sources", "/methodology", "/about", "/not-a-real-ww-page"]) {
      await page.goto(route, { waitUntil: "networkidle" });
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), route).toBe(true);
      await page.evaluate(() => window.scrollTo({ top: 500, behavior: "instant" }));
      expect(await page.locator("[data-testid=scroll-track]").evaluate(el => el.hasAttribute("hidden") || getComputedStyle(el).display === "none" || getComputedStyle(el).visibility === "hidden"), route).toBe(true);
      expect(await page.getByTestId("ww-header").evaluate(el => el.getBoundingClientRect().bottom <= innerHeight / 4), route).toBe(true);
    }
  }
  await context.close();
});
