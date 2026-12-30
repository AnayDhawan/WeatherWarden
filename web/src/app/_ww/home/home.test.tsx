import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import axe from "axe-core";
import fs from "node:fs";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { loadCities, loadWards } from "@/lib/ww/config";
import { REPO_URL } from "@/lib/ww/site";
import { leaks, textOutsideCode } from "@/lib/ww/visibleText";
import { HONEST_STATES } from "../kit/states";
import HeroCue from "./HeroCue";
import HomeCities from "./HomeCities";
import HomeFaq from "./HomeFaq";
import HomeFeatures from "./HomeFeatures";
import HomeFigures from "./HomeFigures";
import HomeOpen from "./HomeOpen";
import Reveal from "./Reveal";
import { FAQ_TOPICS } from "./faqTopics";
import { COUNTED_ON, FEATURED_SLUGS, cityCount, featuredCities, homeFacts } from "./homeData";
import { aqiNow, liveCity, nowTemp } from "./homeLive";
import { STATE_MEANING, stateExamples } from "./stateExamples";
import TileHeadlines from "./TileHeadlines";
import TileMac from "./TileMac";
import TileNavigate from "./TileNavigate";
import TileResearcher from "./TileResearcher";
import TileShare from "./TileShare";
import TileSources from "./TileSources";

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  window.history.replaceState(null, "", "/");
});

const HOME = path.join(process.cwd(), "src", "app", "_ww", "home");
const DASHES = /[\u2013\u2014]/;
const BANNED = /\b(delve|intricate|tapestry|pivotal|underscore|landscape|foster|testament|enhance|crucial|boast|elevate|robust|seamless|navigate|unlock|unleash|game-changer|leverage|realm|myriad|plethora|showcase|embark|harness|cutting-edge|state-of-the-art|meticulous|vibrant|bustling|stunning|renowned|world-class)\b/i;
const PLANNING = /\b(phase|roadmap|soon|later release|not yet|being rewritten|in build|coming|planned)\b/i;

/** Every section under the hero, rendered in page order. The async ones read the recorded snapshots. */
async function renderHome() {
  return render(
    <>
      <HomeFigures />
      <HomeCities />
      {await HomeFeatures()}
      <HomeFaq />
      <HomeOpen />
    </>,
  );
}

/** The words a visitor sees: no screen reader only text, no closed FAQ answers, no hidden pictures. */
function visibleWords(root: Element): number {
  const clone = root.cloneNode(true) as Element;
  clone.querySelectorAll(".ww-sr, details:not([open]) > p, [hidden], script, style").forEach((n) => n.remove());
  return (clone.textContent ?? "").split(/\s+/).filter(Boolean).length;
}

describe("home data", () => {
  it("the featured cities are five real cities, in the order listed", () => {
    expect(FEATURED_SLUGS).toHaveLength(5);
    expect(featuredCities().map((c) => c.slug)).toEqual([...FEATURED_SLUGS]);
  });

  it("the four counts come from config and the registry, and carry the day they were counted", () => {
    const facts = homeFacts();
    expect(facts.map((f) => f.label)).toEqual(["cities", "time zones", "wards and districts", "data sources"]);
    expect(facts[0].value).toBe(loadCities().length);
    expect(cityCount()).toBe(loadCities().length);
    for (const f of facts) expect(f.value).toBeGreaterThan(0);
    expect(facts[1].value).toBeLessThanOrEqual(facts[0].value);
    expect(COUNTED_ON).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it("the recorded values the mocks use are the ones the city page shows", async () => {
    const sg = await liveCity("singapore");
    expect(sg).not.toBeNull();
    expect(nowTemp(sg!)).toMatchObject({ value: 29, unit: "°C", state: "observed" });
    expect(aqiNow(sg!)).toMatchObject({ value: 58, level: 2, state: "observed" });
    // Nairobi has no recording at all
    expect(await liveCity("nairobi")).toBeNull();
  });
});

describe("state examples", () => {
  it("one example per honest state, in order, each with a meaning", async () => {
    const ex = stateExamples(await liveCity("singapore"), { name: "Nairobi" });
    expect(ex.map((e) => e.state)).toEqual([...HONEST_STATES]);
    for (const e of ex) expect(e.meaning).toBe(STATE_MEANING[e.state]);
  });

  it("a number only where the recording has a real one: observed, modelled, partial and unvalidated carry Singapore values", async () => {
    const sg = (await liveCity("singapore"))!;
    const s = sg.snapshot;
    const by = Object.fromEntries(stateExamples(sg, { name: "Nairobi" }).map((e) => [e.state, e]));
    expect(by.observed.stat).toMatchObject({ label: "temperature", value: 29, unit: "°C", date: s.asOf });
    expect(by.modelled.stat).toMatchObject({ label: "feels like", value: 35, unit: "°C" });
    expect(by.partial.stat).toMatchObject({ label: "humidity", value: s.now.rhPct, unit: "%" });
    expect(by.unvalidated.stat).toMatchObject({ label: "WBGT in shade", unit: "°C", badge: { whyHref: "/methodology" } });
    for (const k of ["observed", "modelled", "partial", "unvalidated"]) {
      expect(by[k].where).toBe("Singapore");
      expect(by[k].recorded).toBe("recorded 2026-11-26 14:15 UTC, replayed");
    }
  });

  it("stale and outside coverage have no recorded example, so no number; no live data is a real city with nothing", async () => {
    const by = Object.fromEntries(stateExamples(await liveCity("singapore"), { name: "Nairobi" }).map((e) => [e.state, e]));
    expect(by.stale.stat).toBeNull();
    expect(by["outside coverage"].stat).toBeNull();
    expect(by["no live data"].stat).toEqual({ label: "temperature", value: null, date: null });
    expect(by["no live data"].where).toBe("Nairobi");
    expect(by["no live data"].recorded).toBeNull();
  });

  it("with no recording at all every example drops its number", () => {
    for (const e of stateExamples(null, null)) {
      expect(e.stat).toBeNull();
      expect(e.recorded).toBeNull();
    }
  });
});

describe("home sections", () => {
  it("cities: the head, one link to all of them, the five card stack and nothing else", () => {
    render(<HomeCities />);
    expect(screen.getByRole("heading", { level: 2 })).toHaveTextContent(`${cityCount()} cities. Each one drawn.`);
    expect(screen.getAllByTestId("stack-card").map((a) => a.getAttribute("href"))).toEqual(FEATURED_SLUGS.map((s) => `/${s}`));
    expect(screen.getAllByTestId("stack-card")[0]).toHaveTextContent("MumbaiIndia");
    expect(screen.getByTestId("view-more-cities")).toHaveAttribute("href", "/cities");
    expect(document.getElementById("cities")).not.toBeNull();
    expect(document.querySelectorAll("img.ww-cityart--day")).toHaveLength(5);
    // no index of all sixteen
    expect(screen.getAllByRole("link")).toHaveLength(6);
  });

  it("features: one head, six tiles in the owner's six, each with one mock and one caption of at most 14 words", async () => {
    render(await HomeFeatures());
    expect(screen.getAllByRole("heading", { level: 2 })).toHaveLength(1);
    expect(screen.getByRole("heading", { level: 2 })).toHaveTextContent("Everything the weather needs. Each part sourced.");
    const ids = ["feat-headlines", "feat-share", "feat-mac", "feat-sources", "feat-researcher", "feat-navigate"];
    const tiles = [...document.querySelectorAll("article.ww-hcard")];
    expect(tiles.map((t) => t.getAttribute("data-testid"))).toEqual(ids);
    for (const t of tiles) {
      const cap = t.querySelector(".ww-hcard__cap")!;
      expect(t.querySelectorAll(".ww-hcard__cap")).toHaveLength(1);
      expect(cap.querySelector("strong")).not.toBeNull();
      expect((cap.textContent ?? "").split(/\s+/).filter(Boolean).length).toBeLessThanOrEqual(14);
    }
    // the tiles are not six equal cards: four different widths on the 12 column grid
    const spans = [...document.querySelectorAll(".ww-hfeat > .ww-reveal")].map((e) => /ww-hfeat__(\d+)/.exec(e.className)![1]);
    expect(spans).toEqual(["8", "4", "4", "8", "7", "5"]);
  });

  it("headlines tile: a plain line built from the recorded air quality and heat band, with its reasons, states and dates", async () => {
    render(await TileHeadlines());
    const tile = screen.getByTestId("feat-headlines");
    expect(tile.querySelector(".ww-hhead__line")).toHaveTextContent("Moderate air, low heat stress.");
    const rows = within(tile).getAllByTestId("driver-row");
    expect(rows).toHaveLength(2);
    expect(rows[0]).toHaveTextContent("air quality");
    expect(rows[0]).toHaveTextContent("58");
    expect(rows[0]).toHaveTextContent("observed");
    // the air quality reading is a station reading from 14:00, the heat estimate is stamped with the snapshot's 14:14
    expect(rows[0]).toHaveTextContent("2026-11-26 14:00 UTC");
    expect(rows[1]).toHaveTextContent("heat stress");
    expect(rows[1]).toHaveTextContent("27 °C");
    expect(rows[1]).toHaveTextContent("unvalidated");
    expect(rows[1]).toHaveTextContent("2026-11-26 14:14 UTC");
  });

  it("sources tile: seven options in one radio group, the first is chosen, choosing one changes the card", async () => {
    render(await TileSources());
    const radios = screen.getAllByRole("radio");
    expect(radios).toHaveLength(7);
    expect(new Set(radios.map((r) => r.getAttribute("name"))).size).toBe(1);
    expect(radios.map((r) => (r as HTMLInputElement).value)).toEqual([...HONEST_STATES]);
    expect(radios[0]).toBeChecked();
    const result = screen.getByTestId("state-result");
    expect(result).toHaveAttribute("aria-live", "polite");
    expect(result).toHaveAttribute("data-state", "observed");
    expect(result).toHaveTextContent("Singapore");
    expect(result).toHaveTextContent("NEA Singapore via data.gov.sg");
    const expected: Record<string, RegExp> = {
      observed: /temperature.*29.*°C.*observed/,
      modelled: /feels like.*35.*°C.*modelled.*Open-Meteo forecast/,
      partial: /humidity.*87.*%.*partial/,
      stale: /no recorded example/,
      unvalidated: /WBGT in shade.*27.*°C.*unvalidated/,
      "no live data": /Nairobi.*no live data.*data date unknown/,
      "outside coverage": /no recorded example/,
    };
    for (const r of radios) {
      fireEvent.click(r);
      const v = (r as HTMLInputElement).value;
      expect(r).toBeChecked();
      expect(result.textContent ?? "").toMatch(expected[v]);
      expect(result).toHaveTextContent(STATE_MEANING[v as keyof typeof STATE_MEANING]);
      // a state with no recorded example never shows a number
      if (v === "stale" || v === "outside coverage") expect(result.querySelector(".ww-stat")).toBeNull();
    }
    // one quiet provenance line under a recorded number, none under a state without one
    fireEvent.click(radios[0]);
    expect(result).toHaveTextContent("recorded 2026-11-26 14:15 UTC, replayed");
    fireEvent.click(radios[3]);
    expect(result).not.toHaveTextContent("replayed");
  });

  it("sources tile: it is the only interactive tile, and nothing moves on its own", async () => {
    vi.useFakeTimers();
    render(await HomeFeatures());
    for (const t of document.querySelectorAll("article.ww-hcard")) {
      const controls = t.querySelectorAll("input, button, select, textarea");
      expect(controls.length).toBe(t.getAttribute("data-testid") === "feat-sources" ? 7 : 0);
    }
    const radios = screen.getAllByRole("radio");
    act(() => void vi.advanceTimersByTime(20_000));
    expect(radios[0]).toBeChecked();
  });

  it("share tile: a card with the recorded Singapore picture, two stats with their states, and the date with its source", async () => {
    render(await TileShare());
    const tile = screen.getByTestId("feat-share");
    expect(tile.querySelectorAll("img.ww-cityart")).toHaveLength(2);
    const rows = [...tile.querySelectorAll(".ww-hshare__stat")].map((r) => r.textContent);
    expect(rows).toEqual([expect.stringMatching(/temperature.*29 °C.*observed/), expect.stringMatching(/air quality.*58.*observed/)]);
    expect(tile.querySelector(".ww-hshare__foot")).toHaveTextContent("NEA Singapore via data.gov.sg, 2026-11-26 14:14 UTC");
  });

  it("researcher tile: one mode, a Mumbai ward dashboard of real wards each marked modelled, the endpoint and the export chips", async () => {
    render(await TileResearcher());
    const tile = screen.getByTestId("feat-researcher");
    const mumbai = (await liveCity("mumbai"))!;
    const wards = loadWards("mumbai");
    // the city's recorded number once, with its state and date
    const head = tile.querySelector(".ww-hres__head")!;
    expect(head).toHaveTextContent("Mumbai");
    expect(head).toHaveTextContent("29 °C");
    expect(head.querySelector("time")).toHaveTextContent("2026-11-26");
    // three real wards, in registry order, each modelled and none with a number of its own
    const rows = within(screen.getByTestId("ward-rows")).getAllByRole("listitem");
    expect(rows).toHaveLength(3);
    rows.forEach((r, i) => {
      expect(r.querySelector(".ww-hres__code")).toHaveTextContent(wards[i].name);
      expect(r.querySelector(".ww-hres__area")).toHaveTextContent(wards[i].areas[0]);
      expect(within(r).getByTestId("state-badge")).toHaveAttribute("data-state", "modelled");
      expect(r.textContent).not.toMatch(/\d/);
    });
    expect(tile.querySelector("code")!.textContent).toBe(`GET /api/v1/city/${mumbai.city.slug}/ward/${wards[0].id}`);
    expect([...tile.querySelectorAll(".ww-hres__chips li")].map((li) => li.textContent)).toEqual(["csv", "json", "citation"]);
    // one mode: no second "developer" mode and no name of the old project on screen
    expect(tile.textContent).not.toMatch(new RegExp(["developer mode", "research mode", "uc" + "ip"].join("|"), "i"));
    expect(tile.querySelector(".ww-hcard__cap")).toHaveTextContent("Researcher mode. A login opens API keys, MCP, developer tools and ward dashboards.");
  });

  it("mac tile: a menu bar item and a popover with three recorded cities", async () => {
    render(await TileMac());
    const mac = screen.getByTestId("feat-mac");
    expect(within(mac).getAllByRole("listitem").map((li) => li.textContent)).toEqual([
      expect.stringContaining("Singapore29 °C"),
      expect.stringContaining("Berlin0 °C"),
      expect.stringContaining("Mumbai29 °C"),
    ]);
    expect(mac.querySelector(".ww-hmac__bar")).toHaveTextContent("WeatherWarden29 °C");
  });

  it("navigate tile: the real search count, hit, units and theme drawn as stills, hidden from assistive tech and out of the Tab order", () => {
    render(<TileNavigate />);
    const tile = screen.getByTestId("feat-navigate");
    const mock = tile.querySelector(".ww-hnav")!;
    expect(mock).toHaveAttribute("aria-hidden", "true");
    expect(mock.hasAttribute("inert")).toBe(true);
    expect(mock).toHaveTextContent(`1 of ${cityCount()} cities`);
    expect(mock).toHaveTextContent("Singapore");
    expect(mock).toHaveTextContent("auto°C°F");
    expect(mock.querySelectorAll("svg")).toHaveLength(3);
    expect(mock.querySelector("input, button, a")).toBeNull();
  });

  it("status of unbuilt things lives in code comments next to the claim, never on screen", async () => {
    for (const f of ["TileHeadlines.tsx", "TileShare.tsx", "TileResearcher.tsx", "TileMac.tsx"]) {
      expect(fs.readFileSync(path.join(HOME, f), "utf8")).toContain("TODO(phase-3): not built yet");
    }
    const { container } = await renderHome();
    expect(container.textContent).not.toMatch(/TODO|not built/);
  });

  it("figures: four numbers over labels and the day they were counted, no head", () => {
    render(<HomeFigures />);
    const items = within(screen.getByTestId("home-facts")).getAllByRole("listitem");
    expect(items).toHaveLength(4);
    for (const li of items) expect(li.querySelectorAll("span")).toHaveLength(2);
    expect(screen.queryByRole("heading")).toBeNull();
    expect(screen.getByText(COUNTED_ON).tagName).toBe("TIME");
  });

  it("FAQ: six closed rows, one group, a short real answer each", () => {
    render(<HomeFaq />);
    expect(screen.getByRole("heading", { level: 2 })).toHaveTextContent("Frequently Asked Questions.");
    const rows = document.querySelectorAll("details");
    expect(rows).toHaveLength(6);
    expect(FAQ_TOPICS).toHaveLength(6);
    for (const d of rows) {
      expect(d).not.toHaveAttribute("open");
      expect(d.getAttribute("name")).toBe("home-faq");
      expect(d.querySelector("summary")!.textContent!.trim().endsWith("?")).toBe(true);
    }
    for (const t of FAQ_TOPICS) expect(t.a.length).toBeLessThanOrEqual(140);
    // a row opens by itself with no script
    (rows[0] as HTMLDetailsElement).open = true;
    expect(rows[0].querySelector("p")).toHaveTextContent(FAQ_TOPICS[0].a);
  });

  it("built in the open: four rows, repo links open in a new tab with noopener, site links stay inside", () => {
    render(<HomeOpen />);
    const links = within(screen.getByTestId("home-open")).getAllByRole("link");
    expect(links.map((a) => a.getAttribute("href"))).toEqual([REPO_URL, `${REPO_URL}/issues/new/choose`, "/docs/api", "/sources"]);
    for (const a of links.slice(0, 2)) {
      expect(a).toHaveAttribute("target", "_blank");
      expect(a.getAttribute("rel")).toContain("noopener");
    }
    for (const a of links.slice(2)) expect(a).not.toHaveAttribute("target");
    // no form, no avatars, no star count
    expect(screen.getByTestId("home-open").querySelector("form, input, img")).toBeNull();
  });
});

describe("home copy", () => {
  it("is final present tense copy: no dashes, no banned words, no planning words, no placeholders, no codes", async () => {
    const { container } = await renderHome();
    const text = textOutsideCode(container);
    expect(DASHES.test(container.textContent ?? "")).toBe(false);
    expect(/[\u2018\u2019\u201C\u201D\u2026]/.test(container.textContent ?? "")).toBe(false);
    expect(text).not.toMatch(BANNED);
    expect(text).not.toMatch(PLANNING);
    expect(/\bsample\b/i.test(text)).toBe(false);
    expect(leaks(text)).toEqual([]);
    expect(container.querySelector("[data-copy-slot], [data-testid=placeholder]")).toBeNull();
    // the FAQ answers are in the markup too, closed
    for (const t of FAQ_TOPICS) {
      expect(`${t.q} ${t.a}`).not.toMatch(BANNED);
      expect(`${t.q} ${t.a}`).not.toMatch(PLANNING);
      expect(DASHES.test(t.q + t.a)).toBe(false);
    }
  });

  it("stays at or under 300 visible words below the hero", async () => {
    const { container } = await renderHome();
    expect(visibleWords(container)).toBeLessThanOrEqual(300);
  });

  it("each section has one h2 and at most one lede line of 20 words", async () => {
    const { container } = await renderHome();
    const sections = [...container.querySelectorAll("section")];
    expect(sections).toHaveLength(5);
    for (const s of sections) {
      expect(s.querySelectorAll("h2").length).toBeLessThanOrEqual(1);
      expect(s.querySelectorAll(".ww-home-lede").length).toBeLessThanOrEqual(1);
      for (const l of s.querySelectorAll(".ww-home-lede")) expect((l.textContent ?? "").split(/\s+/).length).toBeLessThanOrEqual(20);
    }
  });

  it("has no axe structure violations in any section", async () => {
    const { container } = await renderHome();
    const run = () => axe.run(container, { rules: { "color-contrast": { enabled: false }, "heading-order": { enabled: false }, "landmark-unique": { enabled: false }, region: { enabled: false } } });
    expect((await run()).violations.map((v) => v.id)).toEqual([]);
    // and with every FAQ row and the last explorer state open
    document.querySelectorAll("details").forEach((d) => ((d as HTMLDetailsElement).open = true));
    fireEvent.click(screen.getAllByRole("radio")[6]);
    expect((await run()).violations.map((v) => v.id)).toEqual([]);
  });

  it("the old pieces are gone: no status chips, no sample tags, no now card, no wheel", async () => {
    for (const f of ["HomeSections.tsx", "HomeNow.tsx", "StateWheel.tsx", "homeFeatures.ts", "HomeNumbers.tsx", "HomeStates.tsx", "HomeBeyond.tsx", "TileModes.tsx"]) expect(fs.existsSync(path.join(HOME, f))).toBe(false);
    const { container } = await renderHome();
    expect(container.querySelector(".ww-status, .ww-desk__tag, [data-testid=feature-status], [data-testid=state-wheel], .ww-homenow")).toBeNull();
    // no pattern, band or backdrop in the home styles
    const css = fs.readFileSync(path.join(HOME, "home.css"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
    expect(css).not.toMatch(/conic-gradient|repeating-|hex-ward|pixelgrid|url\(/);
    expect(css).not.toContain("--ww-home-head-size");
    expect(css).toContain("var(--ww-section-size)");
  });
});

describe("section grounds and layout", () => {
  const css = fs.readFileSync(path.join(HOME, "home.css"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");

  it("each section rests on a quiet ground made with color-mix of existing tokens, with a full width hairline between sections", async () => {
    const { container } = await renderHome();
    const grounds = [...container.querySelectorAll("section")].map((s) => s.getAttribute("data-ground"));
    // figures keep the page ground (the hero dithers into it); neighbours always differ
    expect(grounds).toEqual([null, "b", "c", null, "b"]);
    expect(css).toMatch(/\[data-ground="b"\]::before \{ background: color-mix\(in srgb, var\(--ww-surface\) \d+%, var\(--ww-bg\)\)/);
    expect(css).toMatch(/\[data-ground="c"\]::before \{ background: color-mix\(in srgb, var\(--ww-fg\) \d+%, var\(--ww-bg\)\)/);
    expect(css).toMatch(/\.ww-home-section \+ \.ww-home-section::before \{ border-top: 1px solid var\(--ww-hline\)/);
    // no gradient, pattern or shadow came with it
    expect(css).not.toMatch(/gradient|box-shadow: 0 0 0 100|drop-shadow/);
  });

  it("the heading sits in the middle of the content in every two column section (cities, FAQ, built in the open)", () => {
    for (const sel of [".ww-citysec", ".ww-hfaq", ".ww-hopen"]) {
      const rule = new RegExp(`${sel.replace(".", "\\.")} \\{[^}]*align-items: center`);
      expect(css).toMatch(rule);
    }
  });
});

describe("hero cue", () => {
  it("is a decorative chevron: hidden from assistive tech, no link, no tab stop", () => {
    render(<HeroCue />);
    const cue = screen.getByTestId("hero-cue");
    expect(cue).toHaveAttribute("aria-hidden", "true");
    expect(cue.querySelector("a, button, [tabindex]")).toBeNull();
    // one nudge, in steps, once; reduced motion is honoured twice over (here and by the shell's own rule)
    const css = fs.readFileSync(path.join(HOME, "home.css"), "utf8");
    expect(css).toMatch(/\.ww-herocue\[data-nudge="1"\] \{ animation: ww-herocue-nudge 0\.6s steps\(3\) 1\.2s 1;/);
  });

  it("nudges only when motion is allowed", () => {
    render(<HeroCue />);
    expect(screen.getByTestId("hero-cue").dataset.nudge).toBe("1");
    cleanup();
    window.history.replaceState(null, "", "/?still=1");
    render(<HeroCue />);
    expect(screen.getByTestId("hero-cue").dataset.nudge).toBeUndefined();
    cleanup();
    window.history.replaceState(null, "", "/");
    vi.stubGlobal("matchMedia", () => ({ matches: true }));
    render(<HeroCue />);
    expect(screen.getByTestId("hero-cue").dataset.nudge).toBeUndefined();
  });

  it("a mouse in the top 48 px at scroll position 0 peeks the header, and it goes again after the pointer leaves", () => {
    vi.useFakeTimers();
    document.body.insertAdjacentHTML("beforeend", '<header data-testid="ww-header" class="ww-header ww-header--over"></header>');
    const header = document.querySelector<HTMLElement>("[data-testid=ww-header]")!;
    vi.spyOn(header, "getBoundingClientRect").mockReturnValue({ bottom: 60 } as DOMRect);
    render(<HeroCue />);
    const move = (clientY: number, pointerType = "mouse") => act(() => void window.dispatchEvent(Object.assign(new Event("pointermove"), { clientY, pointerType })));
    move(300);
    expect(header.dataset.peek).toBeUndefined();
    move(20);
    expect(header.dataset.peek).toBe("1");
    // on the header itself it stays
    move(55);
    act(() => void vi.advanceTimersByTime(1000));
    expect(header.dataset.peek).toBe("1");
    move(300);
    act(() => void vi.advanceTimersByTime(500));
    expect(header.dataset.peek).toBeUndefined();
    // touch never peeks
    move(10, "touch");
    expect(header.dataset.peek).toBeUndefined();
    header.remove();
  });

  it("the hero carries data-ww-hero and the cue; the rule that shows the header is in the home styles", () => {
    const page = fs.readFileSync(path.join(process.cwd(), "src", "app", "page.tsx"), "utf8");
    expect(page).toMatch(/<section className="ww-lander"[^>]*data-ww-hero/);
    expect(page).toContain("<HeroCue />");
    expect(fs.readFileSync(path.join(HOME, "home.css"), "utf8")).toContain('.ww-header--over[data-peek="1"] { opacity: 1;');
  });
});

describe("section heading token", () => {
  it("--ww-section-size is defined once in the web tokens and in the brand tokens, and the two files match", () => {
    const web = fs.readFileSync(path.join(process.cwd(), "tokens.css"), "utf8");
    const brand = fs.readFileSync(path.join(process.cwd(), "..", "brand", "guidelines", "tokens.css"), "utf8");
    expect(web).toBe(brand);
    expect(web.match(/--ww-section-size:/g)).toHaveLength(1);
  });
});

describe("Reveal", () => {
  let observed: { cb: IntersectionObserverCallback; el: Element }[];
  beforeEach(() => {
    observed = [];
    class FakeIO {
      constructor(private cb: IntersectionObserverCallback) {}
      observe(el: Element) {
        observed.push({ cb: this.cb, el });
      }
      disconnect() {}
      unobserve() {}
      takeRecords() {
        return [];
      }
    }
    vi.stubGlobal("IntersectionObserver", FakeIO);
  });

  it("hides a block that starts below the fold, then shows it once it is seen", () => {
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue({ top: 5000 } as DOMRect);
    render(<Reveal className="x">hello</Reveal>);
    const el = screen.getByText("hello");
    expect(el).toHaveClass("ww-reveal", "x");
    expect(el.dataset.reveal).toBe("hide");
    act(() => observed[0].cb([{ isIntersecting: true } as IntersectionObserverEntry], {} as IntersectionObserver));
    expect(el.dataset.reveal).toBe("seen");
  });

  it("leaves a block that is already on screen alone", () => {
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue({ top: 100 } as DOMRect);
    render(<Reveal>hello</Reveal>);
    expect(screen.getByText("hello").dataset.reveal).toBeUndefined();
    expect(observed).toHaveLength(0);
  });

  it("shows everything at once with ?still=1 and with reduced motion", () => {
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue({ top: 5000 } as DOMRect);
    window.history.replaceState(null, "", "/?still=1");
    render(<Reveal>still</Reveal>);
    expect(screen.getByText("still").dataset.reveal).toBeUndefined();
    cleanup();
    window.history.replaceState(null, "", "/");
    vi.stubGlobal("matchMedia", () => ({ matches: true }));
    render(<Reveal>calm</Reveal>);
    expect(screen.getByText("calm").dataset.reveal).toBeUndefined();
  });
});
