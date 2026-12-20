import type { ReactNode } from "react";

/** The panel text sits on when it is over a scene: solid page background at 90 percent, 2 px border. */
export default function Scrim({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={`ww-scrim${className ? ` ${className}` : ""}`} data-testid="scrim">
      {children}
    </div>
  );
}
