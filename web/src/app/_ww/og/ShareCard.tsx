/**
 * The share card: the city scene, the city's name, two numbers with their words, the data date, the sources and the mark.
 * Laid out for Satori (next/og): inline styles only, every box a flex box, sizes in px on a 1200 x 630 canvas.
 */
import { PALETTE } from "./palette";
import type { CardStat, ShareCardModel } from "./model";
import { SCENE_SCALE } from "./scenePng";

export const CARD = { width: 1200, height: 630 } as const;
const PANEL = 244;

function colour(scale: CardStat["scale"]): string {
  if (!scale) return PALETTE.fg;
  return scale.kind === "temp" ? PALETTE.temp[scale.step - 1] : PALETTE.risk[scale.step - 1];
}

/** Long names step down so the plate stays on one line and inside the card. */
export function titleSize(name: string): number {
  return name.length <= 14 ? 88 : name.length <= 22 ? 68 : 52;
}

function Stat({ stat }: { stat: CardStat }) {
  const c = colour(stat.scale);
  return (
    <div style={{ display: "flex", flexDirection: "column", marginRight: 64 }}>
      <div style={{ display: "flex", fontSize: 22, color: PALETTE.dim }}>{stat.label}</div>
      <div style={{ display: "flex", alignItems: "center", marginTop: 6 }}>
        <div style={{ display: "flex", fontSize: 60, fontWeight: 700, color: PALETTE.fg, lineHeight: 1 }}>{stat.value}</div>
        <div style={{ display: "flex", width: 18, height: 18, marginLeft: 20, marginRight: 10, background: c }} />
        <div style={{ display: "flex", fontSize: 28, color: PALETTE.fg }}>{stat.word}</div>
      </div>
    </div>
  );
}

export default function ShareCard({ model, scene, mark }: { model: ShareCardModel; scene: string | null; mark: string }) {
  return (
    <div style={{ display: "flex", position: "relative", width: CARD.width, height: CARD.height, background: PALETTE.bg, fontFamily: "JetBrains Mono", color: PALETTE.fg }}>
      {scene ? (
        // 4x cells, offset in whole cells so the pixels stay sharp
        // eslint-disable-next-line @next/next/no-img-element
        <img src={scene} alt="" width={320 * SCENE_SCALE} height={180 * SCENE_SCALE} style={{ position: "absolute", left: -40, top: -45 }} />
      ) : null}
      <div style={{ display: "flex", flexDirection: "column", position: "absolute", left: 48, top: 40, maxWidth: 780, padding: "10px 24px 14px", background: "rgba(17, 24, 39, 0.9)", border: `2px solid ${PALETTE.border}`, borderRadius: 8 }}>
        <div style={{ display: "flex", fontFamily: "Jersey 10", fontSize: titleSize(model.name), lineHeight: 1 }}>{model.name}</div>
        {model.country !== model.name ? <div style={{ display: "flex", fontSize: 22, color: PALETTE.dim, marginTop: 2 }}>{model.country}</div> : null}
      </div>
      <div style={{ display: "flex", position: "absolute", right: 48, top: 40, padding: "14px 20px", background: "rgba(17, 24, 39, 0.9)", border: `2px solid ${PALETTE.border}`, borderRadius: 8 }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={mark} alt="" width={240} height={31} />
      </div>
      <div style={{ display: "flex", flexDirection: "column", position: "absolute", left: 0, right: 0, bottom: 0, height: PANEL, padding: "26px 48px 24px", background: PALETTE.bg, borderTop: `2px solid ${PALETTE.border}` }}>
        <div style={{ display: "flex" }}>
          {model.stats.length ? (
            <div style={{ display: "flex" }}>
              {model.stats.map((s) => (
                <Stat key={s.label} stat={s} />
              ))}
            </div>
          ) : (
            <div style={{ display: "flex", fontSize: 40, fontWeight: 700 }}>No live data right now</div>
          )}
        </div>
        <div style={{ display: "flex", flexGrow: 1 }} />
        <div style={{ display: "flex", flexDirection: "column" }}>
          {model.dateLine ? <div style={{ display: "flex", fontSize: 24 }}>{model.dateLine}</div> : null}
          <div style={{ display: "block", fontSize: 20, color: PALETTE.dim, marginTop: 6, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", width: 1100 }}>{model.provenanceLine}</div>
        </div>
      </div>
    </div>
  );
}
