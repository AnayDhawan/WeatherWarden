// A figure for a docs screenshot. By default it draws a placeholder frame (dashed edge, a 16 by 9 box, one line on what to capture) under a caption.
// Pass `id` (a shot from scripts/docs-shots.mjs, listed in lib/ww/docShots.json, saved as public/docs/<id>.png) and `alt` to draw the picture instead,
// captioned with the day it was taken and the date of its data. The docs show placeholders until the pages stop changing: a picture goes stale with the next UI pass.
import shots from "@/lib/ww/docShots.json";
import "./docs.css";

type Props = {
  /** What the screenshot shows, in one sentence. Shown inside the placeholder frame. */
  what: string;
  /** The line under a placeholder. */
  caption: string;
  /** A picture to show instead of the placeholder. */
  id?: keyof typeof shots;
  alt?: string;
};

export default function DocShot({ what, caption, id, alt }: Props) {
  if (id) {
    const shot = shots[id];
    return (
      <figure className="ww-docshot" data-testid="doc-shot">
        <img src={`/docs/${id}.png`} alt={alt ?? caption} width={shot.width} height={shot.height} loading="lazy" decoding="async" />
        <figcaption>
          Screenshot taken {shot.takenOn}. Data of {shot.dataDate}.
        </figcaption>
      </figure>
    );
  }
  return (
    <figure className="ww-shot" data-testid="doc-shot" data-placeholder="1">
      <div className="ww-shot__frame" role="img" aria-label={`Screenshot to add: ${what}`}>
        <span className="ww-shot__tag">screenshot</span>
        <span className="ww-shot__what">{what}</span>
      </div>
      <figcaption>{caption}</figcaption>
    </figure>
  );
}
