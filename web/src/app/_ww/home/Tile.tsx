import type { ReactNode } from "react";
import Reveal from "./Reveal";
import "./home.css";

/**
 * One feature tile: a flat plate, an inset desk that holds one real mock, and one caption line with a bold lead-in.
 * `span` is the tile's width on the 12 column grid (4, 5, 7, 8 or 12); on a phone every tile is full width.
 */
export default function Tile({ id, span, delay = 0, lead, rest, children }: { id: string; span: 4 | 5 | 7 | 8 | 12; delay?: number; lead: string; rest: string; children: ReactNode }) {
  return (
    <Reveal className={`ww-hfeat__${span}`} delay={delay}>
      <article className="ww-hcard" data-testid={id}>
        <div className="ww-hcard__desk">{children}</div>
        <p className="ww-hcard__cap">
          <strong>{lead}</strong> {rest}
        </p>
      </article>
    </Reveal>
  );
}
