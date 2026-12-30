"use client";

import Image from "next/image";
import { useSyncExternalStore, type CSSProperties } from "react";
import { skyAt, type SkyPhase } from "@/lib/sky/sky";
import DitherEdge from "../kit/DitherEdge";
import { artFocus } from "./wardArt";

const subscribeMinute = (cb: () => void) => {
  const id = setInterval(cb, 30_000);
  return () => clearInterval(id);
};
const minuteNow = () => Math.floor(Date.now() / 60_000);

/**
 * The art strip at the top of a ward page: the same short band the inner pages carry (the nav sits on it, solid after the first scroll), but with the
 * city's own picture in it instead of the forest. The day picture shows while the sun is up in the city, the night picture otherwise; the inline
 * pre-paint script (lib/sky/prepaint.ts) sets data-phase before the first paint and the minute tick keeps it right after a client-side navigation.
 * Decorative, so aria-hidden: the city's name is the breadcrumb and the lede under it. The ward page carries <PrepaintScript /> right after it.
 */
export default function WardStrip({ slug, lat, lon, initialPhase }: { slug: string; lat: number; lon: number; initialPhase: SkyPhase }) {
  const minute = useSyncExternalStore(subscribeMinute, minuteNow, () => null);
  const phase = minute === null ? initialPhase : skyAt(new Date(minute * 60_000), lat, lon).phase;
  return (
    <div
      className="ww-strip ww-wardstrip"
      style={{ ["--ww-art-focus" as string]: artFocus(slug) } as CSSProperties}
      aria-hidden="true"
      data-ww-hero=""
      data-testid="ward-strip"
      data-prepaint="sky"
      data-lat={lat}
      data-lon={lon}
      data-phase={phase}
      suppressHydrationWarning
    >
      <Image className="ww-wardstrip__img ww-wardstrip__img--day" src={`/city-art/${slug}-day.png`} alt="" width={320} height={180} unoptimized />
      <Image className="ww-wardstrip__img ww-wardstrip__img--night" src={`/city-art/${slug}-night.png`} alt="" width={320} height={180} unoptimized />
      <DitherEdge />
    </div>
  );
}
