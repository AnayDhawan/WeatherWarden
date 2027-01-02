import fs from "node:fs";
import path from "node:path";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import axe from "axe-core";
import Link from "next/link";
import type { ReactElement } from "react";
import { describe, expect, it } from "vitest";
import { skyAt, skyText, type SkyPhase } from "@/lib/sky/sky";
import { loadCities } from "@/lib/ww/config";
import { hasDrawnScene } from "@/scenes/cities";
import Breadcrumb from "./Breadcrumb";
import Button from "./Button";
import Chip from "./Chip";
import CopySlot from "./CopySlot";
import Field from "./Field";
import { STATE_GLYPHS, levelGlyph } from "./glyphs";
import { WARD_ICON_NAMES, WEATHER_ICON_NAMES } from "./iconNames";
import PageHeader from "./PageHeader";
import PixelIcon from "./PixelIcon";
import PixelPanel from "./PixelPanel";
import RiskBadge, { AQI_RISK_TOKEN, AQI_WORDS, HEAT_RISK_TOKEN, HEAT_WORDS, riskInk, type AqiLevel, type HeatLevel } from "./RiskBadge";
import SceneHero from "./SceneHero";
import Section from "./Section";
import Sparkline from "./Sparkline";
import Stat from "./Stat";
import StateBadge from "./StateBadge";
import { HONEST_STATES } from "./states";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./Tabs";

// ---- contrast helpers (WCAG 2.x) ----
type Rgb = [number, number, number];
const hex = (h: string): Rgb => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const lin = (v: number) => {
  const c = v / 255;
  return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
};
const lum = ([r, g, b]: Rgb) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
const ratio = (a: Rgb, b: Rgb) => {
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};
const mix = (a: Rgb, b: Rgb, t: number): Rgb => [0, 1, 2].map((i) => a[i] * t + b[i] * (1 - t)) as Rgb;

const tokens = fs.readFileSync(path.join(process.cwd(), "tokens.css"), "utf-8");
const token = (name: string) => new RegExp(`${name}:\\s*(#[0-9A-Fa-f]{6})`).exec(tokens)![1];
const CHARCOAL = hex(token("--ww-charcoal"));
const OFFWHITE = hex(token("--ww-offwhite"));
const THEMES = {
  night: { bg: hex("#111827"), fg: hex("#FAFAFA") },
  day: { bg: hex("#FAFAFA"), fg: hex("#111827") },
};

async function axeViolations(ui: ReactElement) {
  const { container } = render(ui);
  // jsdom has no layout or paint, so colour contrast is checked by the numbers in this file and in the browser run.
  const result = await axe.run(container, { rules: { "color-contrast": { enabled: false } } });
  const found = result.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.html).join(" | ")}`);
  cleanup();
  return found;
}

describe("tokens", () => {
  it("define the kit tokens in both theme blocks and the spacing and cell tokens once", () => {
    for (const name of ["--ww-border", "--ww-border-strong", "--ww-shadow-hard", "--ww-scrim", "--ww-dim"]) {
      expect(tokens.match(new RegExp(`${name}:`, "g"))).toHaveLength(2);
    }
    for (let i = 1; i <= 8; i++) expect(tokens).toContain(`--ww-space-${i}:`);
    expect(tokens).toMatch(/--ww-cell:\s*4px/);
    expect(tokens).toMatch(/@media \(max-width: 40rem\)\s*\{\s*:root\s*\{\s*--ww-cell:\s*6px/);
  });
});

describe("glyphs", () => {
  it("every state glyph is a 16 x 16 grid of # and .", () => {
    for (const rows of Object.values(STATE_GLYPHS)) {
      expect(rows).toHaveLength(16);
      for (const row of rows) expect(row).toMatch(/^[#.]{16}$/);
    }
  });

  it("level meters are 16 x 16 and fill more cells as the level rises", () => {
    const filled = (rows: string[]) => rows.join("").split("#").length - 1;
    for (const max of [5, 6]) {
      let prev = 0;
      for (let level = 1; level <= max; level++) {
        const rows = levelGlyph(level, max);
        expect(rows).toHaveLength(16);
        for (const row of rows) expect(row).toMatch(/^[#.]{16}$/);
        expect(filled(rows)).toBeGreaterThan(prev);
        prev = filled(rows);
      }
    }
  });
});

describe("StateBadge", () => {
  it("renders all seven states with an icon, a lowercase word and a state attribute", () => {
    render(
      <div>
        {HONEST_STATES.map((s) => (
          <StateBadge key={s} state={s} />
        ))}
      </div>,
    );
    const badges = screen.getAllByTestId("state-badge");
    expect(badges).toHaveLength(7);
    const attrs = ["observed", "modelled", "partial", "stale", "unvalidated", "no-live-data", "outside-coverage"];
    HONEST_STATES.forEach((s, i) => {
      expect(badges[i]).toHaveTextContent(s);
      expect(badges[i].querySelector("svg")).not.toBeNull();
      expect(badges[i]).toHaveAttribute("data-state", attrs[i]);
    });
  });

  it("names what is missing, shows the age, links the why and offers the nearest city", () => {
    render(
      <div>
        <StateBadge state="partial" detail="no humidity" />
        <StateBadge state="stale" ageMin={95} staleAfterMin={60} />
        <StateBadge state="unvalidated" whyHref="/methodology" />
        <StateBadge state="outside coverage" nearest={<Link href="/mumbai">Mumbai</Link>} />
      </div>,
    );
    expect(screen.getByText("no humidity")).toBeInTheDocument();
    expect(screen.getByText("95 min old")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "unvalidated" })).toHaveAttribute("href", "/methodology");
    expect(screen.getByRole("link", { name: "Mumbai" })).toBeInTheDocument();
  });

  it("dims a stale badge only after its limit", () => {
    render(
      <div>
        <StateBadge state="stale" ageMin={20} staleAfterMin={60} />
        <StateBadge state="stale" ageMin={61} staleAfterMin={60} />
      </div>,
    );
    const [fresh, old] = screen.getAllByTestId("state-badge");
    expect(fresh).not.toHaveAttribute("data-dim");
    expect(old).toHaveAttribute("data-dim", "1");
  });
});

describe("RiskBadge", () => {
  it("renders 6 AQI and 5 heat levels with icon and word, and the number when given", () => {
    render(
      <div>
        {([1, 2, 3, 4, 5, 6] as AqiLevel[]).map((l) => (
          <RiskBadge key={l} kind="aqi" level={l} value={l === 2 ? 72 : undefined} />
        ))}
        {([1, 2, 3, 4, 5] as HeatLevel[]).map((l) => (
          <RiskBadge key={l} kind="heat" level={l} />
        ))}
      </div>,
    );
    const badges = screen.getAllByTestId("risk-badge");
    expect(badges).toHaveLength(11);
    for (const b of badges) expect(b.querySelector("svg")).not.toBeNull();
    expect(badges[0]).toHaveTextContent(AQI_WORDS[1]);
    expect(badges[2]).toHaveTextContent("unhealthy for sensitive groups");
    expect(badges[1]).toHaveTextContent("72");
    expect(badges[10]).toHaveTextContent(HEAT_WORDS[5]);
  });

  it("the ink on every risk fill passes WCAG AA (4.5:1)", () => {
    const pairs: Array<[string, number]> = [
      ...Object.values(AQI_RISK_TOKEN).map((t): [string, number] => ["aqi", t]),
      ...Object.values(HEAT_RISK_TOKEN).map((t): [string, number] => ["heat", t]),
    ];
    expect(pairs).toHaveLength(11);
    for (const [, t] of pairs) {
      const fill = hex(token(`--ww-risk-${t}`));
      const ink = riskInk(t) === "dark" ? CHARCOAL : OFFWHITE;
      expect(ratio(fill, ink), `risk ${t}`).toBeGreaterThanOrEqual(4.5);
    }
  });
});

describe("Stat", () => {
  it("shows the number, unit, state and data date", () => {
    render(<Stat label="temperature" value={29} unit="°C" state="observed" date="2026-11-28T06:50:00Z" />);
    const stat = screen.getByTestId("stat");
    expect(stat).toHaveTextContent("29");
    expect(stat).toHaveTextContent("°C");
    expect(stat).toHaveTextContent("observed");
    expect(within(stat).getByText("2026-11-28 06:50 UTC")).toBeInTheDocument();
  });

  it("with no date it shows no live data and no number", () => {
    render(<Stat label="temperature" value={29} unit="°C" state="observed" date={null} />);
    const stat = screen.getByTestId("stat");
    expect(stat).not.toHaveTextContent("29");
    expect(stat).toHaveTextContent("no live data");
    expect(within(stat).getByTestId("state-badge")).toHaveAttribute("data-state", "no-live-data");
  });

  it("with no value it shows no live data even when a date is given", () => {
    render(<Stat label="aqi" value={null} state="observed" date="2026-11-28T06:50:00Z" />);
    expect(screen.getByTestId("stat")).toHaveTextContent("no live data");
  });

  it("says no live data once, in the badge, not again in the value line (#142)", () => {
    render(<Stat label="aqi" value={null} state="observed" date={null} />);
    const stat = screen.getByTestId("stat");
    expect(stat.textContent?.match(/no live data/g)).toHaveLength(1);
    expect(within(stat).getByTestId("state-badge")).toHaveTextContent("no live data");
    expect(stat).toHaveTextContent("data date unknown");
  });
});

describe("Sparkline", () => {
  const points = [
    { label: "00:00", value: 20, lo: 18, hi: 22 },
    { label: "02:00", value: 22, lo: 20, hi: 24 },
    { label: "04:00", value: 21, lo: 19, hi: 23 },
  ];

  it("has a hidden table with every point and a band only when asked", () => {
    const { container, rerender } = render(<Sparkline points={points} unit="°C" caption="Temperature" band />);
    expect(container.querySelectorAll("tbody tr")).toHaveLength(3);
    expect(container.querySelector("pattern")).not.toBeNull();
    rerender(<Sparkline points={points} unit="°C" caption="Temperature" />);
    expect(container.querySelector("pattern")).toBeNull();
  });

  it("keeps one tab stop and moves it with the arrow keys", () => {
    const { container } = render(<Sparkline points={points} unit="°C" caption="Temperature" />);
    const hits = Array.from(container.querySelectorAll<SVGRectElement>(".ww-spark__hit"));
    expect(hits).toHaveLength(3);
    expect(hits.filter((h) => h.getAttribute("tabindex") === "0")).toHaveLength(1);
    hits[0].focus();
    fireEvent.keyDown(hits[0], { key: "ArrowRight" });
    expect(document.activeElement).toBe(hits[1]);
    expect(hits[1]).toHaveAttribute("tabindex", "0");
    expect(hits[0]).toHaveAttribute("tabindex", "-1");
    fireEvent.keyDown(hits[1], { key: "End" });
    expect(document.activeElement).toBe(hits[2]);
    expect(hits[2]).toHaveAttribute("aria-label", "04:00: 21 °C (19 to 23)");
  });
});

describe("PixelIcon", () => {
  it("scales whole cells: x2 is 32 px, x3 is 48 px, and is decorative without a label", () => {
    const { container } = render(
      <div>
        <PixelIcon set="weather" name="rain" scale={2} />
        <PixelIcon set="ward" name="coastal" scale={3} label="Coastal" />
      </div>,
    );
    const imgs = container.querySelectorAll("img");
    expect(imgs[0]).toHaveAttribute("width", "32");
    expect(imgs[0]).toHaveAttribute("alt", "");
    expect(imgs[1]).toHaveAttribute("width", "48");
    expect(imgs[1]).toHaveAttribute("alt", "Coastal");
  });

  it("every icon name exists as a file in public/brand/product", () => {
    for (const [dir, names] of [
      ["weather-icons", WEATHER_ICON_NAMES],
      ["ward-icons", WARD_ICON_NAMES],
    ] as const) {
      const files = fs
        .readdirSync(path.join(process.cwd(), "public", "brand", "product", dir))
        .filter((f) => f.endsWith(".svg"))
        .map((f) => f.slice(0, -4))
        .sort();
      expect([...names].sort()).toEqual(files);
    }
  });
});

describe("small components", () => {
  it("CopySlot renders the placeholder line with its slot id", () => {
    render(<CopySlot id="home.lede" />);
    const p = screen.getByTestId("placeholder");
    expect(p).toHaveTextContent("Placeholder: final copy not written yet.");
    expect(p).toHaveAttribute("data-copy-slot", "home.lede");
  });

  it("Button is a button, or a link with href", () => {
    render(
      <div>
        <Button>go</Button>
        <Button href="/cities" variant="ghost">
          cities
        </Button>
      </div>,
    );
    expect(screen.getByRole("button", { name: "go" })).toHaveAttribute("type", "button");
    expect(screen.getByRole("link", { name: "cities" })).toHaveAttribute("href", "/cities");
  });

  it("Field ties the label, hint and error to the input", () => {
    render(<Field label="city" hint="Type a name." error="No such city." />);
    const input = screen.getByLabelText("city");
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input).toHaveAccessibleDescription("Type a name. No such city.");
  });

  it("Breadcrumb marks the last item as the current page and does not link it", () => {
    render(<Breadcrumb items={[{ label: "Home", href: "/" }, { label: "Cities", href: "/cities" }, { label: "Mumbai" }]} />);
    expect(screen.getByRole("navigation", { name: "Breadcrumb" })).toBeInTheDocument();
    expect(screen.getByText("Mumbai")).toHaveAttribute("aria-current", "page");
    expect(screen.queryByRole("link", { name: "Mumbai" })).toBeNull();
  });

  it("PixelPanel names a section by its title, and Section by its heading", () => {
    render(
      <div>
        <PixelPanel as="section" title="Panel" badge={<StateBadge state="modelled" />}>
          body
        </PixelPanel>
        <Section title="Heading">body</Section>
      </div>,
    );
    expect(screen.getByRole("region", { name: "Panel" })).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Heading" })).toBeInTheDocument();
  });

  it("PageHeader has one h1, the chips and the lede", () => {
    render(<PageHeader title="Cities" chips={["16 cities"]} lede={<CopySlot id="cities.lede" />} breadcrumb={<Breadcrumb items={[{ label: "Cities" }]} />} />);
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.getByText("16 cities")).toBeInTheDocument();
    expect(screen.getByTestId("placeholder")).toBeInTheDocument();
  });

  it("Tabs expose the tab roles", () => {
    render(
      <Tabs defaultValue="a">
        <TabsList aria-label="t">
          <TabsTrigger value="a">a</TabsTrigger>
          <TabsTrigger value="b">b</TabsTrigger>
        </TabsList>
        <TabsContent value="a">first</TabsContent>
        <TabsContent value="b">second</TabsContent>
      </Tabs>,
    );
    expect(screen.getByRole("tablist")).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "a" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("tab", { name: "b" })).toHaveAttribute("aria-selected", "false");
    expect(screen.getByRole("tabpanel")).toHaveTextContent("first");
  });
});

describe("axe (structure, in jsdom)", () => {
  it("every component together has no violations", async () => {
    const found = await axeViolations(
      <main>
        <PageHeader title="Kit" breadcrumb={<Breadcrumb items={[{ label: "Home", href: "/" }, { label: "Kit" }]} />} chips={["a", "b"]} lede={<CopySlot id="kit.lede" />} />
        <Section title="States">
          {HONEST_STATES.map((s) => (
            <StateBadge key={s} state={s} detail="no humidity" ageMin={95} staleAfterMin={60} whyHref="/methodology" nearest={<Link href="/mumbai">Mumbai</Link>} />
          ))}
        </Section>
        <Section title="Risk">
          <RiskBadge kind="aqi" level={3} value={120} />
          <RiskBadge kind="heat" level={5} />
        </Section>
        <PixelPanel as="section" title="Stat" badge={<StateBadge state="observed" />}>
          <Stat label="temperature" value={29} unit="°C" state="observed" date="2026-11-28T06:50:00Z" />
          <Stat label="temperature" value={null} state="observed" date={null} />
          <Sparkline points={[{ label: "a", value: 1, lo: 0, hi: 2 }, { label: "b", value: 2, lo: 1, hi: 3 }]} unit="°C" caption="Sample" band />
        </PixelPanel>
        <PixelIcon set="weather" name="rain" label="Rain" />
        <Button>go</Button>
        <Button href="/cities">link</Button>
        <Chip>chip</Chip>
        <Field label="city" hint="hint" error="error" />
        <Tabs defaultValue="a">
          <TabsList aria-label="t">
            <TabsTrigger value="a">a</TabsTrigger>
          </TabsList>
          <TabsContent value="a">x</TabsContent>
        </Tabs>
        <SceneHero slug="mumbai" now={new Date("2026-11-28T06:50:00Z")}>
          <span>Mumbai</span>
        </SceneHero>
      </main>,
    );
    expect(found).toEqual([]);
  });
});

describe("SceneHero", () => {
  const cities = loadCities();
  const MOMENTS = ["2026-11-28T00:00:00Z", "2026-11-28T06:00:00Z", "2026-11-28T12:00:00Z", "2026-11-28T18:00:00Z"];

  it("renders for all 16 configured cities with the one-line text equivalent and no image", () => {
    expect(cities).toHaveLength(16);
    for (const c of cities) {
      for (const iso of MOMENTS) {
        const { container, unmount } = render(<SceneHero slug={c.slug} now={new Date(iso)} />);
        const fig = screen.getByTestId("scene-hero");
        const phase = fig.getAttribute("data-phase");
        expect(["night", "dawn", "day", "dusk"]).toContain(phase);
        const polar = skyAt(new Date(iso), c.geo.lat, c.geo.lon).polar;
        expect(screen.getByTestId("scene-text")).toHaveTextContent(skyText(c.name, phase as SkyPhase, polar));
        if (polar === "up") expect(screen.getByTestId("scene-text")).not.toHaveTextContent(/dawn|dusk/);
        if (polar === "down") expect(screen.getByTestId("scene-text")).not.toHaveTextContent(/ day /);
        if (!polar) expect(screen.getByTestId("scene-text")).toHaveTextContent(`Scene shows local time in ${c.name}: ${phase}`);
        // no image of any kind; a city with a drawn scene has one decorative canvas, drawn in code after first paint (it holds nothing until then)
        expect(container.querySelector("img, picture, video")).toBeNull();
        const canvases = container.querySelectorAll("canvas");
        expect(canvases.length).toBe(hasDrawnScene(c.slug) ? 1 : 0);
        canvases.forEach((cv) => {
          expect(cv.getAttribute("aria-hidden")).toBe("true");
          expect(cv.getAttribute("data-ready")).toBe("0");
        });
        expect(container.querySelector(".ww-scenehero__stage")!.getAttribute("style")).toContain("linear-gradient");
        unmount();
      }
    }
  });

  it("shows night, dawn, day and dusk for Mumbai at the right local times", () => {
    const at = (iso: string) => {
      const { unmount } = render(<SceneHero slug="mumbai" now={new Date(iso)} />);
      const phase = screen.getByTestId("scene-hero").getAttribute("data-phase");
      unmount();
      return phase;
    };
    expect(at("2026-11-27T19:00:00Z")).toBe("night");
    expect(at("2026-11-28T01:00:00Z")).toBe("dawn");
    expect(at("2026-11-28T06:50:00Z")).toBe("day");
    expect(at("2026-11-28T12:35:00Z")).toBe("dusk");
  });

  it("whole: shows the picture at 16:9 with no scrim and no dither seam over the art, and keeps the caption", () => {
    render(
      <SceneHero slug="rio-de-janeiro" now={new Date("2026-11-28T06:50:00Z")} whole>
        <span>Title that must not sit on the art</span>
      </SceneHero>,
    );
    expect(screen.getByTestId("scene-hero").getAttribute("data-fit")).toBe("whole");
    expect(screen.queryByTestId("scrim")).toBeNull();
    expect(screen.queryByTestId("dither-edge")).toBeNull();
    expect(screen.queryByText("Title that must not sit on the art")).toBeNull();
    expect(screen.getByTestId("scene-text")).toHaveTextContent("Scene shows local time in Rio de Janeiro");
  });

  it("the default hero is not whole: it keeps the scrim and the dither seam", () => {
    render(
      <SceneHero slug="mumbai" now={new Date("2026-11-28T06:50:00Z")}>
        <span>Mumbai chip</span>
      </SceneHero>,
    );
    expect(screen.getByTestId("scene-hero").getAttribute("data-fit")).toBeNull();
    expect(screen.getByTestId("dither-edge")).toBeInTheDocument();
  });

  it("puts children in the scrim and throws for a city with no config", () => {
    render(
      <SceneHero slug="mumbai" now={new Date("2026-11-28T06:50:00Z")}>
        <span>Mumbai chip</span>
      </SceneHero>,
    );
    expect(within(screen.getByTestId("scrim")).getByText("Mumbai chip")).toBeInTheDocument();
    cleanup();
    expect(() => SceneHero({ slug: "atlantis" })).toThrow(/no city config/);
  });

  it("text on the scrim passes AA over the sky at midday, midnight and both twilights, in both themes", () => {
    // Scan one day per city and pick midday (highest sun), midnight (lowest) and the two moments the sun crosses -3 degrees.
    const days = ["2026-11-28", "2026-06-21"];
    for (const c of cities) {
      for (const day of days) {
        const samples = Array.from({ length: 144 }, (_, i) => {
          const t = new Date(Date.parse(`${day}T00:00:00Z`) + i * 10 * 60_000);
          return { t, sky: skyAt(t, c.geo.lat, c.geo.lon) };
        });
        const byAlt = [...samples].sort((a, b) => a.sky.altitudeDeg - b.sky.altitudeDeg);
        const twilight = samples.filter((s) => Math.abs(s.sky.altitudeDeg + 3) < 3);
        const picks = [byAlt[0], byAlt[byAlt.length - 1], ...twilight];
        for (const { sky } of picks) {
          for (const theme of Object.values(THEMES)) {
            const dim = mix(theme.fg, theme.bg, 0.72);
            for (const band of sky.bands) {
              const under = mix(theme.bg, hex(band), 0.9);
              expect(ratio(theme.fg, under), `${c.slug} ${day} fg`).toBeGreaterThanOrEqual(4.5);
              expect(ratio(dim, under), `${c.slug} ${day} dim`).toBeGreaterThanOrEqual(4.5);
            }
          }
        }
      }
    }
  });
});
