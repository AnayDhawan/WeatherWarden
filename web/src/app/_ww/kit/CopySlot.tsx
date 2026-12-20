import Placeholder from "../Placeholder";

/** An unwritten text block. `id` is "<page>.<name>" so a teammate can search for the slot. Design for 1 to 3 lines. */
export default function CopySlot({ id, className }: { id: `${string}.${string}`; className?: string }) {
  return <Placeholder slot={id} className={className} />;
}
