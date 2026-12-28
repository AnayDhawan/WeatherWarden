import type { ReactNode } from "react";
import type { City } from "@/lib/ww/config";
import SceneHero from "../kit/SceneHero";

/**
 * The ward's hero: the city's drawn scene edge to edge (height cap 44vh), with the breadcrumb, the ward name and the city on a scrim at its bottom left.
 * Same component as the city page hero: sky poster, pre-paint, the one-line scene text.
 */
export default function WardBanner({ city, children }: { city: City; children: ReactNode }) {
  return (
    <div data-testid="ward-banner">
      <SceneHero slug={city.slug} capVh={44}>
        <div className="ww-wardhead">{children}</div>
      </SceneHero>
    </div>
  );
}
