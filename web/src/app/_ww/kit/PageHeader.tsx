import type { ReactNode } from "react";
import Chip from "./Chip";
import DitherEdge from "./DitherEdge";
import HeroScenery from "./HeroScenery";
import PrepaintScript from "./PrepaintScript";
import Scrim from "./Scrim";

export type PageHeaderProps = {
  title: string;
  /** Usually a <Breadcrumb />. */
  breadcrumb?: ReactNode;
  /** One row of label chips. */
  chips?: string[];
  /** Usually a <CopySlot />. */
  lede?: ReactNode;
  /** Only the text, with no scenery behind it (the /design specimen uses this). */
  plain?: boolean;
};

/**
 * The top of a page: a hero band with the brand scenery behind it and, on a scrim in front, the breadcrumb, the h1 in Jersey 10, a row of chips and a lede.
 * Night or day art follows the visitor's clock, like the home page. The band is full-bleed and sits right under the sticky header.
 */
export default function PageHeader({ title, breadcrumb, chips, lede, plain = false }: PageHeaderProps) {
  const body = (
    <>
      {breadcrumb}
      <h1>{title}</h1>
      {chips && chips.length > 0 ? (
        <ul className="ww-pagehead__chips">
          {chips.map((c) => (
            <li key={c}>
              <Chip>{c}</Chip>
            </li>
          ))}
        </ul>
      ) : null}
      {lede ? <div className="ww-pagehead__lede">{lede}</div> : null}
    </>
  );
  if (plain) return <header className="ww-pagehead">{body}</header>;
  return (
    <header className="ww-pagehead ww-pagehero" data-testid="page-hero">
      <HeroScenery band />
      <PrepaintScript scenery />
      <div className="ww-pagehero__inner">
        <Scrim className="ww-pagehero__plate">{body}</Scrim>
      </div>
      <DitherEdge />
    </header>
  );
}
