"use client";
// The home hero: the brand scenery (brand/backgrounds, synced to /scenery) in seven stacked layers. Night or day follows the visitor's own clock,
// never the site theme: the inline pre-paint script (lib/sky/prepaint.ts) sets it before the first paint and this component re-checks every
// ten minutes. The motion is CSS (kit.css): clouds drift, the land and the far hills sway a cell or two, stars twinkle at night. It stops when the
// animations setting is off; prefers-reduced-motion is handled in CSS. Decorative, so aria-hidden.
import { useEffect } from "react";
import { useSettings } from "@/lib/settings/browser";
import { prepaint, prepaintData } from "@/lib/sky/prepaint";

const LAYERS = ["sky", "stars-1", "stars-2", "stars-3", "clouds", "far", "land"] as const;

/**
 * `band`: the short strip at the top of an inner page (the picture sits low in it, so the trees and hills show).
 * `night`: stay on the night art whatever the visitor's clock says (the strip behind the header, where the nav is always set in night colours).
 */
export default function HeroScenery({ band = false, night = false }: { band?: boolean; night?: boolean }) {
  const animations = useSettings().animations;
  useEffect(() => {
    const timer = setInterval(() => prepaint(prepaintData({ scenery: true })), 600_000);
    return () => clearInterval(timer);
  }, []);
  return (
    <div className={`ww-scenery${band ? " ww-scenery--band" : ""}${night ? " ww-scenery--night" : ""}`} aria-hidden="true" data-motion={animations}>
      <div className="ww-scenery__stage">
        {LAYERS.map((l) => (
          <div key={l} className={`ww-scenery__layer ww-scenery__layer--${l}`} />
        ))}
      </div>
    </div>
  );
}
