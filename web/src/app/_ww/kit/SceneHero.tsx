import type { ReactNode } from "react";
import { skyAt } from "@/lib/sky/sky";
import { loadCity } from "@/lib/ww/config";
import { hasDrawnScene } from "@/scenes/cities";
import DrawnScene from "@/scenes/ui/DrawnScene";
import PrepaintScript from "./PrepaintScript";
import SceneHeroFrame from "./SceneHeroFrame";

export type SceneHeroProps = {
  /** City slug from config/cities. */
  slug: string;
  /** Freeze the clock (previews and tests). Left out, the sky follows the city's real local time. */
  now?: Date;
  /** Height cap in vh on desktop (60 svh at most on a phone). Home uses 62, shorter pages 40 or 30. */
  capVh?: number;
  /** Show the whole 16:9 picture, edge to edge, uncropped at any width, with nothing laid over it and no dither seam. The height cap is ignored. */
  whole?: boolean;
  /** Overrides the scene. Left out, a city with a drawn scene gets it and any other city shows only the sky poster. */
  scene?: ReactNode;
  /** Goes in the scrim at the bottom left of the hero. */
  children?: ReactNode;
};

/**
 * Full-bleed hero for a city at its local time. The poster is a CSS sky (banded gradient from the sun's
 * altitude), never an image. The box is reserved with aspect-ratio, so nothing shifts when the scene loads.
 */
export default function SceneHero({
  slug,
  now,
  capVh = 62,
  whole = false,
  scene,
  children,
}: SceneHeroProps) {
  const city = loadCity(slug);
  if (!city) throw new Error(`SceneHero: no city config for "${slug}"`);
  const initial = skyAt(now ?? new Date(), city.geo.lat, city.geo.lon);
  // A city with a drawn scene gets it in the scene slot (lazy, after first paint); the CSS sky is the poster until it is ready.
  const drawn =
    scene ??
    (hasDrawnScene(slug) ? (
      <DrawnScene
        slug={slug}
        lat={city.geo.lat}
        lon={city.geo.lon}
        at={now?.toISOString()}
      />
    ) : undefined);
  return (
    <>
      <SceneHeroFrame
        cityName={city.name}
        lat={city.geo.lat}
        lon={city.geo.lon}
        initial={initial}
        live={now === undefined}
        capVh={capVh}
        whole={whole}
        scene={drawn}
      >
        {children}
      </SceneHeroFrame>
      {/* fixes the build-time sky above before it paints; a frozen clock (now) needs no fixing */}
      {now === undefined ? <PrepaintScript /> : null}
    </>
  );
}
