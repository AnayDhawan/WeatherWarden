import type { ReactNode } from "react";
import type { City } from "@/lib/ww/config";
import SceneHero from "../kit/SceneHero";

/**
 * The ward name above the city's whole scene in a shorter frame (height cap 36vh), at the scene's own pixel scale, so it never reads as a zoomed
 * crop. Same component as the city page hero: sky poster, pre-paint, the one-line scene text.
 */
export default function WardBanner({ city, children }: { city: City; children: ReactNode }) {
  return (
    <>
      <div className="ww-wardhead">{children}</div>
      <div data-testid="ward-banner">
        <SceneHero slug={city.slug} capVh={36} />
      </div>
    </>
  );
}
