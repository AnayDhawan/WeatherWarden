"use client";

import { useMemo, useSyncExternalStore, type CSSProperties, type ReactNode } from "react";
import { skyAt, skyGradient, skyText, type Sky } from "@/lib/sky/sky";
import DitherEdge from "./DitherEdge";
import Scrim from "./Scrim";

export type SceneHeroFrameProps = {
  cityName: string;
  lat: number;
  lon: number;
  /** The sky the server drew. */
  initial: Sky;
  /** Keep the sky in step with the city clock. Off when the time is frozen. */
  live: boolean;
  capVh: number;
  scene?: ReactNode;
  children?: ReactNode;
};

const subscribeMinute = (cb: () => void) => {
  const id = setInterval(cb, 30_000);
  return () => clearInterval(id);
};
const minuteNow = () => Math.floor(Date.now() / 60_000);

/** The hero box: sky poster, optional scene, scrim slot, dither seam and the one-line text equivalent. */
export default function SceneHeroFrame({ cityName, lat, lon, initial, live, capVh, scene, children }: SceneHeroFrameProps) {
  // A static page holds the build's sky. The inline pre-paint script (lib/sky/prepaint.ts) fixes the HTML before the first paint; React reads
  // the clock through a minute tick, so a client-side navigation renders the right sky at once and the sky stays current.
  const minute = useSyncExternalStore(subscribeMinute, minuteNow, () => null);
  const sky = useMemo<Sky>(() => (live && minute !== null ? skyAt(new Date(minute * 60_000), lat, lon) : initial), [live, minute, lat, lon, initial]);

  const caption = (
    <figcaption className="ww-scenehero__caption" data-testid="scene-text" data-prepaint-text="" suppressHydrationWarning>
      {skyText(cityName, sky.phase, sky.polar)}
    </figcaption>
  );
  return (
    <figure
      className="ww-scenehero"
      style={{ ["--cap-vh" as string]: capVh } as CSSProperties}
      data-phase={sky.phase}
      data-scene={scene ? "1" : undefined}
      data-testid="scene-hero"
      data-prepaint={live ? "sky" : undefined}
      data-lat={lat}
      data-lon={lon}
      data-city={cityName}
      suppressHydrationWarning
    >
      <div className="ww-scenehero__stage" style={{ backgroundImage: skyGradient(sky.bands) }} data-prepaint-bg="" suppressHydrationWarning>
        {scene ? (
          <div className="ww-scenehero__scene" aria-hidden="true">
            {scene}
          </div>
        ) : null}
        {/* Over a sky poster the scrim sits on the art; a drawn scene keeps its picture clear and the nameplate hangs off the frame below it. */}
        {children && !scene ? <Scrim className="ww-scenehero__scrim">{children}</Scrim> : null}
        {scene ? null : <DitherEdge />}
      </div>
      {scene ? (
        <div className="ww-scenehero__bar">
          {children ? <Scrim className="ww-scenehero__plate">{children}</Scrim> : null}
          {caption}
        </div>
      ) : (
        caption
      )}
    </figure>
  );
}
