/**
 * A strip of ordered dither that fades a hero into the page background (the density grows downward).
 * Pure CSS: a masked block in --ww-bg, one cell = --ww-cell. Place it at the bottom of the hero.
 */
export default function DitherEdge({ className }: { className?: string }) {
  return <div className={`ww-dither${className ? ` ${className}` : ""}`} aria-hidden="true" data-testid="dither-edge" />;
}
