/** Turns a text grid into the path of whole-pixel rects: one run of '#' per row. */
export function gridPath(rows: string[]): string {
  let d = "";
  rows.forEach((row, y) => {
    let x = 0;
    while (x < row.length) {
      if (row[x] !== "#") {
        x++;
        continue;
      }
      let end = x;
      while (end < row.length && row[end] === "#") end++;
      d += `M${x} ${y}h${end - x}v1h-${end - x}z`;
      x = end;
    }
  });
  return d;
}

/** A decorative pixel glyph in the current text colour. `scale` is whole CSS pixels per cell. */
export default function PixelGlyph({ rows, scale = 1 }: { rows: string[]; scale?: number }) {
  const w = rows[0].length;
  const h = rows.length;
  return (
    <svg
      className="ww-glyph"
      viewBox={`0 0 ${w} ${h}`}
      width={w * scale}
      height={h * scale}
      shapeRendering="crispEdges"
      fill="currentColor"
      aria-hidden="true"
      focusable="false"
    >
      <path d={gridPath(rows)} />
    </svg>
  );
}
