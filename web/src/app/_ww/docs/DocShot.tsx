import shots from "@/lib/ww/docShots.json";

/** One screenshot from scripts/docs-shots.mjs with its dates. */
export default function DocShot({ id, alt }: { id: keyof typeof shots; alt: string }) {
  const shot = shots[id];
  return (
    <figure className="ww-docshot">
      <img src={`/docs/${id}.png`} alt={alt} width={shot.width} height={shot.height} loading="lazy" decoding="async" />
      <figcaption>
        Screenshot taken {shot.takenOn}. Data of {shot.dataDate}.
      </figcaption>
    </figure>
  );
}
