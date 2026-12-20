import { useId, type ElementType, type ReactNode } from "react";

export type PixelPanelProps = {
  as?: "div" | "section" | "article" | "aside" | "li";
  /** Label text in the title bar. */
  title?: string;
  /** Small state badge (or any short node) at the right of the title bar. */
  badge?: ReactNode;
  /** No hard shadow, for a panel that sits inside another. */
  flat?: boolean;
  className?: string;
  children?: ReactNode;
};

/** A bordered surface with an optional title bar and a hard offset shadow. */
export default function PixelPanel({ as = "div", title, badge, flat = false, className, children }: PixelPanelProps) {
  const Tag: ElementType = as;
  const titleId = useId();
  const named = title && as !== "div" && as !== "li";
  return (
    <Tag
      className={`ww-panel${flat ? " ww-panel--flat" : ""}${className ? ` ${className}` : ""}`}
      aria-labelledby={named ? titleId : undefined}
      data-testid="pixel-panel"
    >
      {title || badge ? (
        <div className="ww-panel__bar">
          <span className="ww-panel__title" id={titleId}>
            {title}
          </span>
          {badge ? <span className="ww-panel__badge">{badge}</span> : null}
        </div>
      ) : null}
      <div className="ww-panel__body">{children}</div>
    </Tag>
  );
}
