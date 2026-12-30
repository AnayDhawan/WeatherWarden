import type { ReactNode } from "react";

/** A section's head: one h2 in two tones (the second clause dimmed) and at most one lede line. Used by every section under the hero. */
export default function SectionHead({ id, first, second, lede, children }: { id: string; first: string; second?: string; lede?: string; children?: ReactNode }) {
  return (
    <>
      <h2 id={id} className="ww-home-head">
        {first}
        {second ? (
          <>
            {" "}
            <span>{second}</span>
          </>
        ) : null}
      </h2>
      {lede ? <p className="ww-home-lede">{lede}</p> : null}
      {children}
    </>
  );
}
