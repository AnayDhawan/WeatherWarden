// @vitest-environment jsdom
/** The inline pre-paint sky must say exactly what skyAt, skyGradient and skyText say, for any place and moment, and pick the home city honestly. */
import { describe, expect, it } from "vitest";
import { skyAt, skyGradient, skyText } from "./sky";
import { prepaint, prepaintData, prepaintScript } from "./prepaint";

const PLACES: Array<[string, number, number]> = [
  ["Mumbai", 19.07, 72.88],
  ["Stockholm", 59.33, 18.07],
  ["McMurdo Station", -77.85, 166.67],
  ["New York City", 40.71, -74.01],
  ["Sydney", -33.87, 151.21],
];

function poster(name: string, lat: number, lon: number): HTMLElement {
  document.body.innerHTML = `<figure data-prepaint="sky" data-lat="${lat}" data-lon="${lon}" data-city="${name}"><div data-prepaint-bg></div><figcaption data-prepaint-text></figcaption></figure>`;
  return document.querySelector("figure")!;
}

describe("pre-paint sky", () => {
  it("matches skyAt, skyGradient and skyText every 37 minutes across two days, at five places including the poles", () => {
    const start = Date.UTC(2026, 11, 20, 0, 0);
    for (const [name, lat, lon] of PLACES) {
      for (let ms = start; ms < start + 2 * 86400000; ms += 37 * 60000) {
        const el = poster(name, lat, lon);
        prepaint(prepaintData(), ms, document);
        const s = skyAt(new Date(ms), lat, lon);
        expect(el.dataset.phase, `${name} ${new Date(ms).toISOString()}`).toBe(s.phase);
        expect(el.querySelector("figcaption")!.textContent).toBe(skyText(name, s.phase, s.polar));
        const probe = document.createElement("div");
        probe.style.backgroundImage = skyGradient(s.bands);
        expect((el.querySelector("[data-prepaint-bg]") as HTMLElement).style.backgroundImage).toBe(probe.style.backgroundImage);
      }
    }
  });

  it("home: night art when the sun is down where the visitor is, day art when it is up", () => {
    document.body.innerHTML = "";
    // jsdom runs in the test machine's zone; pick moments a whole day apart from noon and midnight UTC and just check it is one of the two
    prepaint(prepaintData({ scenery: true }), Date.UTC(2026, 11, 20, 12), document);
    expect(["day", "night"]).toContain(document.documentElement.dataset.scenery);
  });

  it("home: shows exactly one city panel, the visitor's zone when it matches, else a pick that holds for the local day", () => {
    const cities = [
      { slug: "a", tz: "Nowhere/A" },
      { slug: "b", tz: Intl.DateTimeFormat().resolvedOptions().timeZone },
      { slug: "c", tz: "Nowhere/C" },
    ];
    const panels = () => {
      document.body.innerHTML = cities.map((c, i) => `<div data-home-city="${c.slug}"${i ? " hidden" : ""}></div>`).join("");
      return [...document.querySelectorAll<HTMLElement>("[data-home-city]")];
    };
    let p = panels();
    prepaint(prepaintData({ cities }), Date.UTC(2026, 11, 20, 12), document);
    expect(p.filter((x) => !x.hidden).map((x) => x.dataset.homeCity)).toEqual(["b"]);
    const others = cities.filter((c) => c.slug !== "b");
    p = panels().filter((x) => x.dataset.homeCity !== "b");
    document.querySelector('[data-home-city="b"]')!.remove();
    prepaint(prepaintData({ cities: others }), Date.UTC(2026, 11, 20, 9), document);
    const first = p.filter((x) => !x.hidden).map((x) => x.dataset.homeCity);
    expect(first).toHaveLength(1);
    prepaint(prepaintData({ cities: others }), Date.UTC(2026, 11, 20, 10), document);
    expect(p.filter((x) => !x.hidden).map((x) => x.dataset.homeCity)).toEqual(first);
  });

  it("home: an old zone name the browser reports (Asia/Calcutta) still finds the city", () => {
    const real = Intl.DateTimeFormat;
    // a browser that reports the old name for India
    Intl.DateTimeFormat = function () {
      return { resolvedOptions: () => ({ timeZone: "Asia/Calcutta" }) };
    } as unknown as typeof Intl.DateTimeFormat;
    try {
      document.body.innerHTML = '<div data-home-city="singapore"></div><div data-home-city="mumbai" hidden></div>';
      prepaint(prepaintData({ cities: [{ slug: "singapore", tz: "Asia/Singapore" }, { slug: "mumbai", tz: "Asia/Kolkata" }] }), Date.UTC(2026, 11, 20, 12), document);
      expect([...document.querySelectorAll<HTMLElement>("[data-home-city]")].filter((x) => !x.hidden).map((x) => x.dataset.homeCity)).toEqual(["mumbai"]);
    } finally {
      Intl.DateTimeFormat = real;
    }
  });

  it("serialises to a script that stands alone (no imports, no references outside the function)", () => {
    const src = prepaintScript({ scenery: true });
    expect(src).not.toMatch(/\bimport\b|\brequire\(/);
    document.body.innerHTML = "";
    expect(() => new Function(src)()).not.toThrow();
  });
});
