import type { ReactNode } from "react";
import Chip from "./Chip";

export type PageHeaderProps = {
  title: string;
  /** Usually a <Breadcrumb />. */
  breadcrumb?: ReactNode;
  /** One row of label chips. */
  chips?: string[];
  /** Usually a <CopySlot />. */
  lede?: ReactNode;
};

/**
 * The top of a page: the breadcrumb, the h1 in Jersey 10, a row of chips and a lede, on the page's own background, with a hairline and a
 * short pixel-dash accent under it. The scenery strip with the nav on it is drawn by the shell above the page, not here.
 */
export default function PageHeader({ title, breadcrumb, chips, lede }: PageHeaderProps) {
  return (
    <header className="ww-pagehead" data-testid="page-head">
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
    </header>
  );
}
