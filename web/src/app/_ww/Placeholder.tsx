import { PLACEHOLDER } from "@/lib/ww/site";

/** The one line every unwritten text block shows. `slot` marks it so a teammate can find and fill it. */
export default function Placeholder({ slot, className }: { slot?: string; className?: string }) {
  return (
    <p data-testid="placeholder" data-copy-slot={slot} className={className}>
      {PLACEHOLDER}
    </p>
  );
}
