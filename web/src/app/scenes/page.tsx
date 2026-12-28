import { Suspense } from "react";
import Link from "next/link";
import { loadCities } from "@/lib/ww/config";
import Breadcrumb from "../_ww/kit/Breadcrumb";
import PageHeader from "../_ww/kit/PageHeader";
import { DRAWN_SLUGS, loadSceneConfig, SCENE_SLUGS } from "@/scenes/cities";
import ScenesPreview, { type DrawnPreviewCity, type PreviewCity } from "@/scenes/ui/ScenesPreview";

export const metadata = {
  title: "City scenes | WeatherWarden",
  description: "Preview of the live city scenes. Scripted weather, not live data.",
};

export default async function ScenesPage() {
  const cities = loadCities();
  const built: PreviewCity[] = [];
  for (const slug of SCENE_SLUGS) {
    const config = await loadSceneConfig(slug);
    const city = cities.find((c) => c.slug === slug);
    if (config && city) built.push({ slug, name: city.name, config });
  }
  const drawn: DrawnPreviewCity[] = [];
  for (const slug of DRAWN_SLUGS) {
    const city = cities.find((c) => c.slug === slug);
    if (city) drawn.push({ slug, name: city.name, lat: city.geo.lat, lon: city.geo.lon });
  }
  return (
    <>
      <PageHeader title="City scenes" breadcrumb={<Breadcrumb items={[{ label: "home", href: "/" }, { label: "scenes" }]} />} />
      {/* the fallback reserves the preview's height (controls plus a 16:9 frame) so the page does not shift when it loads */}
      <Suspense fallback={<div style={{ minHeight: "calc(min(100vw - 2rem, 72rem) * 9 / 16 + 6rem)" }}>Placeholder: final copy not written yet.</div>}>
        <ScenesPreview cities={built} drawn={drawn} />
      </Suspense>

      <h2>{cities.length} scenes</h2>
      <ul className="ww-list" data-testid="scene-list" style={{ listStyle: "none", paddingLeft: 0 }}>
        {cities.map((c) => (
          <li key={c.slug} style={{ marginBottom: "1rem" }}>
            <strong>
              <Link href={`/${c.slug}`}>{c.name}</Link>
            </strong>{" "}
            <span className="ww-label">{SCENE_SLUGS.includes(c.slug) || DRAWN_SLUGS.includes(c.slug) ? "built" : c.scene.status}</span>
            <div className="ww-muted">{c.scene.terrain}</div>
            <div>
              Landmarks ({c.scene.status}): {c.scene.landmarks.join(", ")}
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
