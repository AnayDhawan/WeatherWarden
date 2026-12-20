// Contact sheets for review, written to _shots/scenes/<slug>/. Usage: node scripts/scenes/sheet.ts <contact|matrix|season|hero> <slug> [args]
// contact: all sprites at 1x and 4x + palette strip. matrix [day|night]: 12 states x day/night. season: each season + crossfade midpoints.
// hero [state] [day|night] [scale].
import fs from "node:fs";
import path from "node:path";
import { artDir, loadAssets } from "./lib.ts";
import { drawText, encodePng, textWidth, upscale } from "./png.ts";
import { buildPalette } from "../../web/src/scenes/engine/palette.ts";
import { pack, parseHex } from "../../web/src/scenes/engine/color.ts";
import { MATRIX_STATES, type PreviewState } from "../../web/src/scenes/state/mock.ts";
import { renderOnce } from "../../web/src/scenes/state/renderOnce.ts";
import { ordinalOfMD } from "../../web/src/scenes/engine/season.ts";
import type { SceneAssets } from "../../web/src/scenes/engine/types.ts";
import { LEAF1, LEAF3, SNOWTOK, T, WIN, resolveSprite } from "../../web/src/scenes/engine/bake.ts";

const WHITE = pack(250, 250, 250);
const INK = pack(17, 24, 39);

function canvas(w: number, h: number, bg: number) {
  return { w, h, px: new Uint32Array(w * h).fill(bg) };
}
function blit(dst: { w: number; px: Uint32Array }, src: Uint32Array, sw: number, sh: number, x0: number, y0: number) {
  for (let y = 0; y < sh; y++) for (let x = 0; x < sw; x++) dst.px[(y0 + y) * dst.w + x0 + x] = src[y * sw + x];
}
function save(slug: string, name: string, c: { w: number; h: number; px: Uint32Array }) {
  const dir = path.join(artDir(), slug);
  fs.mkdirSync(dir, { recursive: true });
  const f = path.join(dir, name);
  fs.writeFileSync(f, encodePng(c.w, c.h, c.px));
  console.log(f);
}

function slotColor(pal: ReturnType<typeof buildPalette>, i: number, night: boolean): number {
  const a = night ? pal.night : pal.day;
  return pack(a[i * 3], a[i * 3 + 1], a[i * 3 + 2]);
}

function contact(slug: string, assets: SceneAssets) {
  const pal = buildPalette(assets.config);
  const names = Object.keys(assets.sprites);
  const cell = 4;
  const bgDay = slotColor(pal, pal.index.sky3, false);
  const bgNight = slotColor(pal, pal.index.sky2, true);
  const W = 1400;
  let x = 8;
  let y = 8;
  let rowH = 0;
  const items: Array<{ name: string; x: number; y: number; w: number; h: number }> = [];
  for (const n of names) {
    const s = assets.sprites[n];
    const w = Math.max(s.w * cell * 2 + 24, textWidth(n) + 8);
    if (x + w > W) {
      x = 8;
      y += rowH + 12;
      rowH = 0;
    }
    items.push({ name: n, x, y, w, h: s.h * cell + 18 });
    x += w + 8;
    rowH = Math.max(rowH, s.h * cell + 18);
  }
  const H = y + rowH + 90;
  const c = canvas(W, H, pack(60, 68, 80));
  for (const it of items) {
    const s = assets.sprites[it.name];
    const r = resolveSprite(s, pal);
    drawText(c.px, c.w, it.x, it.y, `${it.name} ${s.w}X${s.h}`, WHITE);
    for (const night of [false, true]) {
      const f = r.frames[0];
      const px = new Uint32Array(s.w * s.h).fill(night ? bgNight : bgDay);
      for (let i = 0; i < f.length; i++) {
        let v = f[i];
        if (v === T) continue;
        if (v >= LEAF1 && v <= LEAF3) v = pal.leaf.leafy[v - LEAF1];
        else if (v === WIN) v = pal.index.win;
        else if (v === SNOWTOK) v = pal.index.snow;
        px[i] = slotColor(pal, v, night);
      }
      const big = upscale(px, s.w, s.h, cell);
      blit(c, big.px, big.w, big.h, it.x + (night ? s.w * cell + 4 : 0), it.y + 8);
      // 1x copy under the name
      if (!night) for (let yy = 0; yy < s.h; yy++) for (let xx = 0; xx < s.w; xx++) c.px[(it.y + 8 + s.h * cell + 2 + yy) * c.w + it.x + xx] = px[yy * s.w + xx];
    }
    it.h += s.h + 4;
  }
  // palette strip
  const py = H - 80;
  drawText(c.px, c.w, 8, py - 8, "PALETTE DAY / NIGHT", WHITE);
  const per = Math.floor((W - 16) / 14);
  pal.names.forEach((nm, i) => {
    const col = i % per;
    const row = Math.floor(i / per);
    const sx = 8 + col * 14;
    const sy = py + row * 16;
    if (sy + 14 > H) return;
    for (let yy = 0; yy < 7; yy++) for (let xx = 0; xx < 12; xx++) {
      c.px[(sy + yy) * W + sx + xx] = slotColor(pal, i, false);
      c.px[(sy + 7 + yy) * W + sx + xx] = slotColor(pal, i, true);
    }
  });
  save(slug, "contact.png", c);
}

function frameToPx(assets: SceneAssets, o: Parameters<typeof renderOnce>[1]) {
  const { renderer } = renderOnce(assets, o);
  return { px: renderer.out.slice(), w: renderer.w, h: renderer.h };
}

function matrix(slug: string, assets: SceneAssets, which: "day" | "night") {
  const scale = 2;
  const cols = 2;
  const states = MATRIX_STATES;
  const fw = assets.config.width ?? 320;
  const fh = assets.config.height ?? 72;
  const pad = 6;
  const lab = 9;
  const rows = Math.ceil(states.length / cols);
  const c = canvas(cols * (fw * scale + pad) + pad, rows * (fh * scale + lab + pad) + pad, INK);
  states.forEach((st, i) => {
    const o = frameToPx(assets, { state: st, time: which, seconds: st.startsWith("rain") || st.startsWith("snow") || st === "wind" || st === "thunder" ? 3 : 2 });
    const big = upscale(o.px, o.w, o.h, scale);
    const x0 = pad + (i % cols) * (fw * scale + pad);
    const y0 = pad + Math.floor(i / cols) * (fh * scale + lab + pad);
    drawText(c.px, c.w, x0, y0, `${which} ${st}`, WHITE);
    blit(c, big.px, big.w, big.h, x0, y0 + lab - 1);
  });
  save(slug, `matrix-${which}.png`, c);
}

function season(slug: string, assets: SceneAssets) {
  const cfg = assets.config;
  const MD = [0, 31, 60, 91, 121, 152, 182, 213, 244, 274, 305, 335];
  const toMD = (o: number) => {
    let m = 11;
    while (MD[m] > o) m--;
    return { y: 2026, m: m + 1, d: o - MD[m] + 1 };
  };
  const dates: Array<{ label: string; d: { y: number; m: number; d: number } }> = [];
  cfg.seasons.forEach((s, i) => {
    const a = ordinalOfMD(s.from);
    let b = ordinalOfMD(s.to);
    if (b < a) b += 366;
    dates.push({ label: s.id, d: toMD(Math.floor((a + b) / 2) % 366) });
    const nxt = cfg.seasons[(i + 1) % cfg.seasons.length];
    dates.push({ label: `${s.id}>${nxt.id}`, d: toMD(ordinalOfMD(nxt.from) % 366) });
  });
  const scale = 2;
  const fw = cfg.width ?? 320;
  const fh = cfg.height ?? 72;
  const cols = 2;
  const rows = Math.ceil(dates.length / cols);
  const pad = 6;
  const lab = 9;
  const c = canvas(cols * (fw * scale + pad) + pad, rows * (fh * scale + lab + pad) + pad, INK);
  dates.forEach((it, i) => {
    const o = frameToPx(assets, { state: "clear", time: "day", date: it.d, seconds: 1 });
    const big = upscale(o.px, o.w, o.h, scale);
    const x0 = pad + (i % cols) * (fw * scale + pad);
    const y0 = pad + Math.floor(i / cols) * (fh * scale + lab + pad);
    drawText(c.px, c.w, x0, y0, `${it.label} ${it.d.m}-${it.d.d}`, WHITE);
    blit(c, big.px, big.w, big.h, x0, y0 + lab - 1);
  });
  save(slug, "season.png", c);
}

function hero(slug: string, assets: SceneAssets, state: PreviewState, time: "day" | "night", scale: number, x0 = 0, x1 = 0) {
  const o = frameToPx(assets, { state, time, seconds: 2 });
  let { px, w, h } = o;
  if (x1 > x0) {
    const cw = x1 - x0;
    const crop = new Uint32Array(cw * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < cw; x++) crop[y * cw + x] = px[y * w + x0 + x];
    px = crop;
    w = cw;
  }
  const big = upscale(px, w, h, scale);
  save(slug, `hero-${state}-${time}${x1 > x0 ? `-${x0}` : ""}.png`, { w: big.w, h: big.h, px: big.px });
}

const [cmd, slug, a3, a4, a5, a6, a7] = process.argv.slice(2);
if (!cmd || !slug) {
  console.error("usage: sheet.ts contact|matrix|season|hero <slug> [...]");
  process.exit(2);
}
const assets = await loadAssets(slug);
if (cmd === "contact") contact(slug, assets);
else if (cmd === "matrix") {
  if (a3) matrix(slug, assets, a3 as "day" | "night");
  else {
    matrix(slug, assets, "day");
    matrix(slug, assets, "night");
  }
} else if (cmd === "season") season(slug, assets);
else if (cmd === "hero") hero(slug, assets, (a3 ?? "clear") as PreviewState, (a4 ?? "day") as "day" | "night", Number(a5 ?? 3), Number(a6 ?? 0), Number(a7 ?? 0));
else process.exit(2);
void parseHex;
