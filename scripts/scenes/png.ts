// Minimal PNG encoder (node:zlib only) and a 3x5 bitmap font for contact-sheet labels. No dependencies.
import zlib from "node:zlib";

const CRC = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(buf: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC[(c ^ buf[i]) & 255] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type: string, data: Uint8Array): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type, "ascii"), Buffer.from(data)]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}

const SIG = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

/** RGBA from a Uint32Array of little-endian packed pixels (0xAABBGGRR) or a Uint8Array of RGBA bytes. */
export function encodePng(w: number, h: number, pixels: Uint32Array | Uint8Array): Buffer {
  const bytes = pixels instanceof Uint32Array ? new Uint8Array(pixels.buffer, pixels.byteOffset, pixels.byteLength) : pixels;
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) {
    raw[y * (w * 4 + 1)] = 0;
    Buffer.from(bytes.buffer, bytes.byteOffset + y * w * 4, w * 4).copy(raw, y * (w * 4 + 1) + 1);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  return Buffer.concat([SIG, chunk("IHDR", ihdr), chunk("IDAT", zlib.deflateSync(raw, { level: 9 })), chunk("IEND", new Uint8Array(0))]);
}

/** Indexed PNG from packed pixels when they use at most 256 colours; otherwise falls back to RGBA. */
export function encodePngIndexed(w: number, h: number, pixels: Uint32Array): Buffer {
  const map = new Map<number, number>();
  const pal: number[] = [];
  const idx = new Uint8Array(w * h);
  for (let i = 0; i < pixels.length; i++) {
    let k = map.get(pixels[i]);
    if (k === undefined) {
      if (pal.length >= 256) return encodePng(w, h, pixels);
      k = pal.length;
      map.set(pixels[i], k);
      pal.push(pixels[i]);
    }
    idx[i] = k;
  }
  const bits = pal.length <= 2 ? 1 : pal.length <= 4 ? 2 : pal.length <= 16 ? 4 : 8;
  const rowBytes = Math.ceil((w * bits) / 8);
  const raw = Buffer.alloc((rowBytes + 1) * h);
  for (let y = 0; y < h; y++) {
    const o = y * (rowBytes + 1);
    raw[o] = 0;
    for (let x = 0; x < w; x++) {
      const v = idx[y * w + x];
      if (bits === 8) raw[o + 1 + x] = v;
      else raw[o + 1 + ((x * bits) >> 3)] |= v << (8 - bits - ((x * bits) & 7));
    }
  }
  const plte = Buffer.alloc(pal.length * 3);
  pal.forEach((c, i) => {
    plte[i * 3] = c & 255;
    plte[i * 3 + 1] = (c >> 8) & 255;
    plte[i * 3 + 2] = (c >> 16) & 255;
  });
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = bits;
  ihdr[9] = 3;
  return Buffer.concat([SIG, chunk("IHDR", ihdr), chunk("PLTE", plte), chunk("IDAT", zlib.deflateSync(raw, { level: 9 })), chunk("IEND", new Uint8Array(0))]);
}

/** Nearest-neighbour integer upscale of packed pixels. */
export function upscale(src: Uint32Array, w: number, h: number, k: number): { px: Uint32Array; w: number; h: number } {
  const out = new Uint32Array(w * k * h * k);
  for (let y = 0; y < h * k; y++) {
    const sy = Math.floor(y / k);
    for (let x = 0; x < w * k; x++) out[y * w * k + x] = src[sy * w + Math.floor(x / k)];
  }
  return { px: out, w: w * k, h: h * k };
}

// 3x5 font: each glyph is 5 rows of 3 bits (MSB left).
const G: Record<string, number[]> = {
  "0": [7, 5, 5, 5, 7], "1": [2, 6, 2, 2, 7], "2": [7, 1, 7, 4, 7], "3": [7, 1, 7, 1, 7], "4": [5, 5, 7, 1, 1],
  "5": [7, 4, 7, 1, 7], "6": [7, 4, 7, 5, 7], "7": [7, 1, 1, 1, 1], "8": [7, 5, 7, 5, 7], "9": [7, 5, 7, 1, 7],
  A: [7, 5, 7, 5, 5], B: [6, 5, 6, 5, 6], C: [7, 4, 4, 4, 7], D: [6, 5, 5, 5, 6], E: [7, 4, 6, 4, 7], F: [7, 4, 6, 4, 4],
  G: [7, 4, 5, 5, 7], H: [5, 5, 7, 5, 5], I: [7, 2, 2, 2, 7], J: [1, 1, 1, 5, 7], K: [5, 5, 6, 5, 5], L: [4, 4, 4, 4, 7],
  M: [5, 7, 7, 5, 5], N: [6, 5, 5, 5, 5], O: [7, 5, 5, 5, 7], P: [7, 5, 7, 4, 4], Q: [7, 5, 5, 7, 1], R: [7, 5, 6, 5, 5],
  S: [7, 4, 7, 1, 7], T: [7, 2, 2, 2, 2], U: [5, 5, 5, 5, 7], V: [5, 5, 5, 5, 2], W: [5, 5, 7, 7, 5], X: [5, 5, 2, 5, 5],
  Y: [5, 5, 2, 2, 2], Z: [7, 1, 2, 4, 7], "-": [0, 0, 7, 0, 0], ".": [0, 0, 0, 0, 2], ":": [0, 2, 0, 2, 0], " ": [0, 0, 0, 0, 0],
  "/": [1, 1, 2, 4, 4], "+": [0, 2, 7, 2, 0], "<": [1, 2, 4, 2, 1], ">": [4, 2, 1, 2, 4], "=": [0, 7, 0, 7, 0], "%": [5, 1, 2, 4, 5],
};

export function drawText(px: Uint32Array, w: number, x: number, y: number, text: string, color: number, scale = 1): void {
  let cx = x;
  for (const ch of text.toUpperCase()) {
    const g = G[ch] ?? G[" "];
    for (let r = 0; r < 5; r++) {
      for (let c = 0; c < 3; c++) {
        if (g[r] & (4 >> c)) {
          for (let sy = 0; sy < scale; sy++) for (let sx = 0; sx < scale; sx++) {
            const X = cx + c * scale + sx;
            const Y = y + r * scale + sy;
            if (X >= 0 && X < w && Y >= 0 && Y * w + X < px.length) px[Y * w + X] = color;
          }
        }
      }
    }
    cx += 4 * scale;
  }
}

export const textWidth = (t: string, scale = 1) => t.length * 4 * scale;
