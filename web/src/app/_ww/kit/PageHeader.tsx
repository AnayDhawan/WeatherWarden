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

/** The top of a page: breadcrumb, the h1 in Jersey 10, a row of chips and a lede. */
export default function PageHeader({ title, breadcrumb, chips, lede }: PageHeaderProps) {
  return (
    <header className="ww-pagehead">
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
