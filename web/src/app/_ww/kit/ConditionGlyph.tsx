import type { ConditionIcon } from "@/lib/ww/cityView";
import { CONDITION_GLYPHS } from "./conditionGlyphs";
import { gridPath } from "./PixelGlyph";

/** A weather condition as a two-tone pixel glyph on a transparent ground. `label` names it for screen readers; without one it is decorative. */
export default function ConditionGlyph({ name, scale = 2, label }: { name: ConditionIcon; scale?: number; label?: string }) {
  const rows = CONDITION_GLYPHS[name];
  const second = rows.map((r) => r.replace(/#/g, ".").replace(/o/g, "#"));
  return (
    <svg
      className="ww-condglyph"
      viewBox="0 0 16 16"
      width={16 * scale}
      height={16 * scale}
      shapeRendering="crispEdges"
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : "true"}
      focusable="false"
    >
      <path className="ww-condglyph__main" d={gridPath(rows)} />
      <path className="ww-condglyph__detail" d={gridPath(second)} />
    </svg>
  );
}
