import { useId, type ReactNode } from "react";

/** A page section with a Jersey 10 heading and an 8 px rhythm gap. Leave `title` out for a bare wrapper. */
export default function Section({ title, children, className }: { title?: string; children: ReactNode; className?: string }) {
  const id = useId();
  return (
    <section className={`ww-section${className ? ` ${className}` : ""}`} aria-labelledby={title ? id : undefined}>
      {title ? <h2 id={id}>{title}</h2> : null}
      {children}
    </section>
  );
}
