"use client";

import { useId, useRef, useState, type KeyboardEvent } from "react";

export type SparkPoint = { label: string; value: number; lo?: number; hi?: number };

export type SparklineProps = {
  points: SparkPoint[];
  unit: string;
  /** Names the chart for assistive tech and captions the hidden table. */
  caption: string;
  /** Draw the dithered lo-hi band when the points have one. */
  band?: boolean;
};

const W = 160;
const H = 40;
const PAD = 4;

/** A stepped (pixel) line chart in SVG, with an optional dithered uncertainty band and a hidden table. */
export default function Sparkline({ points, unit, caption, band = false }: SparklineProps) {
  const patternId = useId();
  const [active, setActive] = useState(0);
  const [shown, setShown] = useState<number | null>(null);
  const hits = useRef<Array<SVGRectElement | null>>([]);

  const n = points.length;
  const lows = points.map((p) => p.lo ?? p.value);
  const highs = points.map((p) => p.hi ?? p.value);
  const min = Math.min(...lows);
  const max = Math.max(...highs);
  const range = max - min || 1;
  const dx = n > 1 ? (W - 2 * PAD) / (n - 1) : 0;
  const xAt = (i: number) => PAD + i * dx;
  const yAt = (v: number) => Math.round(H - PAD - ((v - min) / range) * (H - 2 * PAD));

  // Step after each point: hold the value until the next x, then jump.
  const stepPath = (values: number[]) =>
    values.map((v, i) => (i === 0 ? `M${xAt(0)} ${yAt(v)}` : `H${xAt(i)}V${yAt(v)}`)).join("");

  const hasBand = band && points.some((p) => p.lo !== undefined && p.hi !== undefined);
  const bandPath = () => {
    const top = stepPath(highs);
    const back = [...lows]
      .reverse()
      .map((v, k) => {
        const i = n - 1 - k;
        return k === 0 ? `V${yAt(v)}` : `H${xAt(i)}V${yAt(v)}`;
      })
      .join("");
    return `${top}${back}Z`;
  };

  const move = (e: KeyboardEvent, i: number) => {
    let next = i;
    if (e.key === "ArrowRight") next = Math.min(n - 1, i + 1);
    else if (e.key === "ArrowLeft") next = Math.max(0, i - 1);
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = n - 1;
    else return;
    e.preventDefault();
    setActive(next);
    setShown(next);
    hits.current[next]?.focus();
  };

  const text = (i: number) => {
    const p = points[i];
    const spread = p.lo !== undefined && p.hi !== undefined ? ` (${p.lo} to ${p.hi})` : "";
    return `${p.label}: ${p.value} ${unit}${spread}`;
  };

  if (n === 0) return null;
  return (
    <figure className="ww-spark" data-testid="sparkline">
      <svg viewBox={`0 0 ${W} ${H}`} role="group" aria-label={caption} shapeRendering="crispEdges" className="ww-spark__svg">
        {hasBand ? (
          <>
            <defs>
              <pattern id={patternId} width="2" height="2" patternUnits="userSpaceOnUse">
                <rect width="1" height="1" />
                <rect x="1" y="1" width="1" height="1" />
              </pattern>
            </defs>
            <path d={bandPath()} fill={`url(#${patternId})`} className="ww-spark__band" />
          </>
        ) : null}
        <path d={stepPath(points.map((p) => p.value))} fill="none" strokeWidth="2" className="ww-spark__line" />
        {shown !== null ? (
          <rect x={xAt(shown) - 2} y={yAt(points[shown].value) - 2} width="4" height="4" className="ww-spark__mark" />
        ) : null}
        {points.map((p, i) => (
          <rect
            key={i}
            ref={(el) => {
              hits.current[i] = el;
            }}
            className="ww-spark__hit"
            x={xAt(i) - Math.max(dx, 4) / 2}
            y={0}
            width={Math.max(dx, 4)}
            height={H}
            role="img"
            aria-label={text(i)}
            tabIndex={i === active ? 0 : -1}
            onFocus={() => {
              setActive(i);
              setShown(i);
            }}
            onBlur={() => setShown(null)}
            onKeyDown={(e) => move(e, i)}
            onMouseEnter={() => setShown(i)}
            onMouseLeave={() => setShown(null)}
          />
        ))}
      </svg>
      <p className="ww-spark__readout" aria-hidden="true">
        {shown !== null ? text(shown) : " "}
      </p>
      <table className="ww-sr">
        <caption>{caption}</caption>
        <thead>
          <tr>
            <th scope="col">time</th>
            <th scope="col">value ({unit})</th>
            {hasBand ? <th scope="col">low</th> : null}
            {hasBand ? <th scope="col">high</th> : null}
          </tr>
        </thead>
        <tbody>
          {points.map((p, i) => (
            <tr key={i}>
              <th scope="row">{p.label}</th>
              <td>{p.value}</td>
              {hasBand ? <td>{p.lo}</td> : null}
              {hasBand ? <td>{p.hi}</td> : null}
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}
