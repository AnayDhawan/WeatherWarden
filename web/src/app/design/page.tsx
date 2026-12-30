import fs from "node:fs";
import path from "node:path";
import Image from "next/image";
import Link from "next/link";
import Breadcrumb from "../_ww/kit/Breadcrumb";
import PageHeader from "../_ww/kit/PageHeader";
import DataStates from "./DataStates";
import KitSpecimen from "./KitSpecimen";

export const metadata = {
  title: "Design | WeatherWarden",
  description: "Tokens, themes, monogram, wordmark and icons.",
};

type Token = { name: string; value: string };

/** Reads the variables straight from tokens.css, so this page cannot drift from the file. */
function readTokens() {
  const css = fs.readFileSync(path.join(process.cwd(), "tokens.css"), "utf-8");
  const decls = (block: string): Token[] =>
    [...block.matchAll(/(--ww-[a-z0-9-]+)\s*:\s*([^;]+);/g)].map((m) => ({ name: m[1], value: m[2].trim() }));

  const root = /:root\s*\{([^}]*)\}/.exec(css)?.[1] ?? "";
  const rootTokens = decls(root);
  const palette = rootTokens.filter((t) => /^--ww-(teal|emerald|charcoal|offwhite)$/.test(t.name));
  const risk = rootTokens.filter((t) => t.name.startsWith("--ww-risk-"));
  const fonts = rootTokens.filter((t) => t.name.startsWith("--ww-font-"));

  const themes: Record<"night" | "day", Token[]> = { night: [], day: [] };
  for (const m of css.matchAll(/\[data-theme="(night|day)"\]\s*\{([^}]*)\}/g)) {
    // Only the colours get swatches; border, shadow, scrim and dim are mixes, not swatch values.
    themes[m[1] as "night" | "day"] = decls(m[2]).filter((t) => t.value.startsWith("#"));
  }
  return { palette, risk, fonts, themes };
}

function listSvgs(dir: string): string[] {
  const full = path.join(process.cwd(), "public", "brand", "product", dir);
  return fs
    .readdirSync(full)
    .filter((f) => f.endsWith(".svg"))
    .sort()
    .map((f) => f.slice(0, -4));
}

function Swatches({ tokens }: { tokens: Token[] }) {
  return (
    <ul className="ww-swatches">
      {tokens.map((t) => (
        <li className="ww-swatch" key={t.name}>
          <i style={{ background: t.value }} />
          <span>
            {t.name}
            <code>{t.value}</code>
          </span>
        </li>
      ))}
    </ul>
  );
}

function Marks({ theme }: { theme: "night" | "day" }) {
  const dark = theme === "night";
  const suffix = dark ? "-on-dark" : "";
  const files = [
    { label: "monogram, side", src: `/brand/logo/monogram${suffix}.svg`, w: 114, h: 51 },
    { label: "monogram, stacked", src: `/brand/logo/monogram-stacked${suffix}.svg`, w: 64, h: 64 },
    { label: "monogram, small master", src: `/brand/logo/monogram-small-master${suffix}.svg`, w: 64, h: 40 },
    { label: "wordmark", src: `/brand/logo/wordmark${suffix}.svg`, w: 252, h: 30 },
  ];
  return (
    <div className="ww-marks">
      {files.map((f) => (
        <figure key={f.label}>
          <Image src={f.src} alt={`WeatherWarden ${f.label}, ${theme} theme`} width={f.w} height={f.h} unoptimized />
          <figcaption>{f.label}</figcaption>
        </figure>
      ))}
    </div>
  );
}

function IconGrid({ dir, kind }: { dir: string; kind: "icon" | "badge" }) {
  return (
    <ul className="ww-icons">
      {listSvgs(dir).map((name) => (
        <li key={name} className={kind === "badge" ? "ww-badge" : undefined}>
          <Image src={`/brand/product/${dir}/${name}.svg`} alt="" width={48} height={48} unoptimized />
          {name.replaceAll("-", " ")}
        </li>
      ))}
    </ul>
  );
}

export default function DesignPage() {
  const { palette, risk, fonts, themes } = readTokens();
  return (
    <>
      <PageHeader
        title="Design"
        breadcrumb={<Breadcrumb items={[{ label: "home", href: "/" }, { label: "design" }]} />}
        lede={
          <p>
            Palette and type are locked. The theme is system, day or dark: the footer and <Link href="/settings">Settings</Link> set it, and system follows
            the device. Everything below is read from <code>tokens.css</code> and the files in <code>brand/</code>.
          </p>
        }
      />

      <h2>Tokens</h2>
      <h3>Palette</h3>
      <Swatches tokens={palette} />
      <h3>Risk scale</h3>
      <p>Used for AQI and heat badges only, never for branding.</p>
      <Swatches tokens={risk} />
      <h3>Type</h3>
      <ul className="ww-list">
        {fonts.map((t) => (
          <li key={t.name}>
            <code>{t.name}</code>: <code>{t.value}</code>
          </li>
        ))}
      </ul>
      <p className="ww-display" style={{ fontSize: "1.75rem" }}>
        Jersey 10 for the page title only
      </p>
      <p>JetBrains Mono for everything else: section headings, card titles, big numbers, badges, body text and interface labels.</p>

      <h2>Themes</h2>
      <section className="ww-theme-panel" data-theme="night" aria-labelledby="theme-night">
        <h3 id="theme-night">Night (charcoal background, default)</h3>
        <Swatches tokens={themes.night} />
        <Marks theme="night" />
      </section>
      <section className="ww-theme-panel" data-theme="day" aria-labelledby="theme-day">
        <h3 id="theme-day">Day (off-white background)</h3>
        <Swatches tokens={themes.day} />
        <Marks theme="day" />
      </section>

      <h2>Icons</h2>
      <h3>Ward archetypes</h3>
      <IconGrid dir="ward-icons" kind="icon" />
      <h3>Weather</h3>
      <IconGrid dir="weather-icons" kind="icon" />
      <h3>AQI and heat badges</h3>
      <IconGrid dir="badges" kind="badge" />

      <KitSpecimen />
      <DataStates />
    </>
  );
}
