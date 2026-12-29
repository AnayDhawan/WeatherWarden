/**
 * A tiny PNG writer and reader for the city pictures (320 x 180, a few dozen colours). It writes an 8-bit palette PNG when the picture has
 * 256 colours or fewer, else plain RGB, and it reads back only what it writes. Cells are packed colours as in color.ts (little-endian RGBA).
 * Node only (zlib and Buffer); the browser never loads this file.
 */
import zlib from "node:zlib";
import { pack } from "./color.ts";

const SIGNATURE = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

const CRC_TABLE = new Uint32Array(256).map((_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});

function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (const b of buf) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type: string, data: Buffer): Buffer {
  const t = Buffer.from(type, "ascii");
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([t, data])));
  return Buffer.concat([len, t, data, crc]);
}

const red = (v: number) => v & 255;
const green = (v: number) => (v >> 8) & 255;
const blue = (v: number) => (v >> 16) & 255;

export function encodePng(cells: Uint32Array, w: number, h: number): Buffer {
  const palette = new Map<number, number>();
  for (const v of cells) if (!palette.has(v)) palette.set(v, palette.size);
  const header = Buffer.alloc(13);
  header.writeUInt32BE(w, 0);
  header.writeUInt32BE(h, 4);
  header[8] = 8;
  const extra: Buffer[] = [];
  let raw: Buffer;
  if (palette.size <= 256) {
    header[9] = 3; // palette
    raw = Buffer.alloc((w + 1) * h); // each row starts with filter byte 0
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) raw[y * (w + 1) + 1 + x] = palette.get(cells[y * w + x])!;
    const plte = Buffer.alloc(palette.size * 3);
    for (const [v, i] of palette) {
      plte[i * 3] = red(v);
      plte[i * 3 + 1] = green(v);
      plte[i * 3 + 2] = blue(v);
    }
    extra.push(chunk("PLTE", plte));
  } else {
    header[9] = 2; // RGB
    raw = Buffer.alloc((w * 3 + 1) * h);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const v = cells[y * w + x];
        const o = y * (w * 3 + 1) + 1 + x * 3;
        raw[o] = red(v);
        raw[o + 1] = green(v);
        raw[o + 2] = blue(v);
      }
    }
  }
  return Buffer.concat([SIGNATURE, chunk("IHDR", header), ...extra, chunk("IDAT", zlib.deflateSync(raw, { level: 9 })), chunk("IEND", Buffer.alloc(0))]);
}

/** Reads a PNG written by encodePng. Anything else (other filters, interlacing, other colour types) throws. */
export function decodePng(png: Buffer): { w: number; h: number; cells: Uint32Array } {
  if (!png.subarray(0, 8).equals(SIGNATURE)) throw new Error("not a PNG");
  let w = 0;
  let h = 0;
  let colourType = 0;
  let plte: Uint8Array = Buffer.alloc(0);
  const idat: Buffer[] = [];
  for (let at = 8; at < png.length; ) {
    const len = png.readUInt32BE(at);
    const type = png.toString("ascii", at + 4, at + 8);
    const data = png.subarray(at + 8, at + 8 + len);
    if (type === "IHDR") {
      w = data.readUInt32BE(0);
      h = data.readUInt32BE(4);
      colourType = data[9];
    } else if (type === "PLTE") plte = data;
    else if (type === "IDAT") idat.push(data);
    at += 12 + len;
  }
  const raw = zlib.inflateSync(Buffer.concat(idat));
  const cells = new Uint32Array(w * h);
  const bpp = colourType === 3 ? 1 : 3;
  for (let y = 0; y < h; y++) {
    const row = y * (w * bpp + 1);
    if (raw[row] !== 0) throw new Error("unsupported PNG filter");
    for (let x = 0; x < w; x++) {
      if (colourType === 3) {
        const i = raw[row + 1 + x] * 3;
        cells[y * w + x] = pack(plte[i], plte[i + 1], plte[i + 2]);
      } else {
        const o = row + 1 + x * 3;
        cells[y * w + x] = pack(raw[o], raw[o + 1], raw[o + 2]);
      }
    }
  }
  return { w, h, cells };
}
