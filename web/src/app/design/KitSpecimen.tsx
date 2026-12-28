import Link from "next/link";
import type { ConditionIcon } from "@/lib/ww/cityView";
import ConditionGlyph from "../_ww/kit/ConditionGlyph";
import { CONDITION_GLYPHS } from "../_ww/kit/conditionGlyphs";
import {
  Breadcrumb,
  Button,
  Chip,
  CopySlot,
  DitherEdge,
  Field,
  HONEST_STATES,
  PageHeader,
  PixelIcon,
  PixelPanel,
  RiskBadge,
  SceneHero,
  Scrim,
  Section,
  Sparkline,
  Stat,
  StateBadge,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  type AqiLevel,
  type HeatLevel,
  type SparkPoint,
} from "../_ww/kit";
import { skyAt, skyGradient } from "@/lib/sky/sky";

// Sample values only. Everything with a number on this page carries the `sample data` chip.
const SAMPLE_POINTS: SparkPoint[] = Array.from({ length: 12 }, (_, i) => {
  const value = 20 + Math.round(6 * Math.sin(i / 2));
  return { label: `${String(i * 2).padStart(2, "0")}:00`, value, lo: value - 2, hi: value + 2 };
});

const AQI_LEVELS: AqiLevel[] = [1, 2, 3, 4, 5, 6];
const HEAT_LEVELS: HeatLevel[] = [1, 2, 3, 4, 5];

// One frozen moment per phase for Mumbai on 28 Nov 2026 (UTC).
const PHASES = [
  { phase: "night", now: "2026-11-27T19:00:00Z" },
  { phase: "dawn", now: "2026-11-28T01:00:00Z" },
  { phase: "day", now: "2026-11-28T06:50:00Z" },
  { phase: "dusk", now: "2026-11-28T12:35:00Z" },
] as const;

const SAMPLE_DATE = "2026-11-28T06:50:00Z";

function Spec({ title, props, children }: { title: string; props: string; children: React.ReactNode }) {
  return (
    <PixelPanel as="section" title={title} flat>
      <div className="ww-spec__row">{children}</div>
      <p className="ww-muted ww-spec__props">{props}</p>
    </PixelPanel>
  );
}

/** Every component of the pixel kit in the states it has. Page 14 grows this into the full style guide. */
export default function KitSpecimen() {
  const mumbai = { lat: 19.07283, lon: 72.88261 };
  const skyStrip = PHASES.map((p) => skyAt(new Date(p.now), mumbai.lat, mumbai.lon));
  return (
    <>
      <h2>Kit specimen</h2>
      <p>
        The shared components every page uses. Numbers here are sample data and say so.
      </p>
      <div className="ww-spec">
        <Spec title="StateBadge" props="state, detail (partial), ageMin + staleAfterMin (stale), whyHref (unvalidated), nearest (outside coverage)">
          {HONEST_STATES.map((s) => (
            <StateBadge
              key={s}
              state={s}
              detail={s === "partial" ? "no humidity" : undefined}
              ageMin={s === "stale" ? 95 : undefined}
              staleAfterMin={s === "stale" ? 60 : undefined}
              whyHref={s === "unvalidated" ? "/methodology" : undefined}
              nearest={s === "outside coverage" ? <Link href="/mumbai">Mumbai</Link> : undefined}
            />
          ))}
          <StateBadge state="stale" ageMin={20} staleAfterMin={60} />
        </Spec>

        <Spec title="RiskBadge" props="kind aqi (6 levels) or heat (5 levels), level, value (optional). Risk colours live only here.">
          <Chip>sample data</Chip>
          <div className="ww-spec__line">
            {AQI_LEVELS.map((l) => (
              <RiskBadge key={l} kind="aqi" level={l} value={l === 2 ? 72 : undefined} />
            ))}
          </div>
          <div className="ww-spec__line">
            {HEAT_LEVELS.map((l) => (
              <RiskBadge key={l} kind="heat" level={l} value={l === 3 ? 31 : undefined} />
            ))}
          </div>
        </Spec>

        <Spec title="Stat" props="label, value, unit, state, date (required: no date shows no live data), badge props">
          <Stat label="temperature" value={29} unit="°C" state="observed" date={SAMPLE_DATE} />
          <Stat label="temperature" value={29} unit="°C" state="observed" date={null} />
          <Chip>sample data</Chip>
        </Spec>

        <Spec title="Sparkline" props="points (label, value, lo, hi), unit, caption, band. Arrow keys move between points.">
          <Chip>sample data</Chip>
          <Sparkline points={SAMPLE_POINTS} unit="°C" caption="Sample temperature, 24 hours, with band" band />
          <Sparkline points={SAMPLE_POINTS} unit="°C" caption="Sample temperature, 24 hours, no band" />
        </Spec>

        <Spec title="PixelIcon" props="set (weather or ward), name, scale 1 to 6, label (empty = decorative)">
          <PixelIcon set="weather" name="rain" scale={2} />
          <PixelIcon set="weather" name="rain" scale={3} />
          <PixelIcon set="ward" name="coastal" scale={3} />
          <PixelIcon set="weather" name="clear-day" scale={6} label="Clear day icon" />
        </Spec>

        <Spec title="ConditionGlyph" props="name (a forecast condition), scale, label. Text colour and secondary text colour on a transparent ground.">
          <ul className="ww-glyphrow">
            {(Object.keys(CONDITION_GLYPHS) as ConditionIcon[]).map((n) => (
              <li key={n}>
                <ConditionGlyph name={n} scale={3} />
                <span>{n.replaceAll("-", " ")}</span>
              </li>
            ))}
          </ul>
        </Spec>

        <Spec title="Button, Chip, Field" props="Button variant primary or ghost, href makes it a link. Field label, hint, error.">
          <Button>primary</Button>
          <Button variant="ghost">ghost</Button>
          <Button disabled>disabled</Button>
          <Button href="/cities">link</Button>
          <Chip>chip</Chip>
          <Chip href="/cities">chip link</Chip>
          <Field label="city" hint="Type a city name." placeholder="Mumbai" />
          <Field label="city" error="No such city." defaultValue="Atlantis" />
        </Spec>

        <Spec title="Tabs" props="Radix tabs, pixel tokens. Arrow keys, Home and End move between tabs.">
          <Tabs defaultValue="one">
            <TabsList aria-label="Specimen tabs">
              <TabsTrigger value="one">one</TabsTrigger>
              <TabsTrigger value="two">two</TabsTrigger>
              <TabsTrigger value="three">three</TabsTrigger>
            </TabsList>
            <TabsContent value="one">
              <CopySlot id="design.tab-one" />
            </TabsContent>
            <TabsContent value="two">
              <CopySlot id="design.tab-two" />
            </TabsContent>
            <TabsContent value="three">
              <CopySlot id="design.tab-three" />
            </TabsContent>
          </Tabs>
        </Spec>

        <Spec title="PageHeader, Breadcrumb, Section, CopySlot" props="PageHeader title, breadcrumb, chips, lede. CopySlot id is page.name.">
          <div>
            <PageHeader
              plain
              title="Page title"
              breadcrumb={<Breadcrumb items={[{ label: "Home", href: "/" }, { label: "Cities", href: "/cities" }, { label: "Mumbai" }]} />}
              chips={["wave 2", "unvalidated"]}
              lede={<CopySlot id="design.lede" />}
            />
            <Section title="Section heading">
              <CopySlot id="design.section" />
            </Section>
          </div>
        </Spec>

        <Spec title="PixelPanel, Scrim, DitherEdge" props="PixelPanel title, badge, flat, as. Scrim holds text over a scene. DitherEdge fades a hero into the page.">
          <PixelPanel title="panel title" badge={<StateBadge state="modelled" />}>
            <CopySlot id="design.panel" />
          </PixelPanel>
          <div className="ww-spec__sky" style={{ backgroundImage: skyGradient(skyStrip[3].bands) }}>
            <Scrim>
              <span className="ww-display">Scrim over the sky</span>
            </Scrim>
            <DitherEdge />
          </div>
        </Spec>
      </div>

      <h3>SceneHero at four times of day</h3>
      <p>Mumbai, 28 Nov 2026, clock frozen. The sky comes from the sun&apos;s altitude and is drawn as banded CSS, never an image.</p>
      {PHASES.map((p) => (
        <SceneHero key={p.phase} slug="mumbai" now={new Date(p.now)} capVh={30}>
          <span className="ww-display">Mumbai</span> <Chip>{p.phase}</Chip>
        </SceneHero>
      ))}
    </>
  );
}
