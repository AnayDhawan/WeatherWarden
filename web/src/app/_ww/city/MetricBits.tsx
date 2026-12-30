import type { CSSProperties } from "react";
import { TEMP_WORDS, compass, tempStep } from "@/lib/ww/cityView";

const vars = (o: Record<string, string | number>) => o as CSSProperties;

/**
 * The thin coloured rule across the top of a key number card, in the metric's colour (temperature ramp, risk colour, teal, emerald).
 * It sits inside the card's border at the top of the body; city.css pulls it flush with the edge. Decorative: the number and its word carry the meaning.
 */
export function MetricRule({ color }: { color: string }) {
  return <span className="ww-metric__rule" style={vars({ "--ww-metric": color })} aria-hidden="true" />;
}

/** Six segments, one per temperature ramp step; the segment for this temperature is full strength, the rest are faint. A legend for the card's colour. */
export function TempScale({ tempC }: { tempC: number }) {
  const step = tempStep(tempC);
  return (
    <span className="ww-tscale" aria-hidden="true" title={`temperature colour: ${TEMP_WORDS[step]}`}>
      {([1, 2, 3, 4, 5, 6] as const).map((n) => (
        <i key={n} data-on={n === step ? "1" : undefined} style={vars({ "--ww-metric": `var(--ww-temp-${n})` })} />
      ))}
    </span>
  );
}

/** Humidity 0 to 100 as a thin fill bar in teal. */
export function HumidityBar({ pct }: { pct: number }) {
  const w = Math.max(0, Math.min(100, pct));
  return (
    <span className="ww-meter" aria-hidden="true">
      <i style={{ width: `${w}%` }} />
    </span>
  );
}

/** A small arrow for the way the wind blows (it comes from `fromDeg`, so it points the other way) and the compass point it comes from. */
export function WindCue({ fromDeg }: { fromDeg: number }) {
  return (
    <span className="ww-windcue" data-testid="wind-from">
      <svg className="ww-windcue__arrow" viewBox="0 0 12 12" width="12" height="12" aria-hidden="true" style={{ transform: `rotate(${Math.round(fromDeg + 180)}deg)` }}>
        <path d="M6 0 L11 6 H7.5 V12 H4.5 V6 H1 Z" fill="currentColor" />
      </svg>
      from {compass(fromDeg)}
    </span>
  );
}
