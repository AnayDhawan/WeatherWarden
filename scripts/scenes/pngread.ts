// Minimal PNG reader for the comparison sheets: 8-bit, non-interlaced, colour type 2 (RGB), 6 (RGBA) or 3 (palette).
// Dev only. It reads a reference illustration so a sheet can show it next to the rebuild; the pixels are never copied into the scene.
import zlib from "node:zlib";

export type Decoded = { w: number; h: number; /** packed ABGR like the renderer's Uint32Array */ px: Uint32Array };

export function decodePng(buf: Buffer): Decoded {
  if (buf.readUInt32BE(0) !== 0x89504e47) throw new Error("not a PNG");
  let off = 8;
  let w = 0;
  let h = 0;
  let depth = 0;
  let ctype = 0;
  let interlace = 0;
  let plte: Buffer | null = null;
  const idat: Buffer[] = [];
  while (off < buf.length) {
    const len = buf.readUInt32BE(off);
    const type = buf.toString("ascii", off + 4, off + 8);
    const data = buf.subarray(off + 8, off + 8 + len);
    if (type === "IHDR") {
      w = data.readUInt32BE(0);
      h = data.readUInt32BE(4);
      depth = data[8];
      ctype = data[9];
      interlace = data[12];
    } else if (type === "PLTE") plte = Buffer.from(data);
    else if (type === "IDAT") idat.push(Buffer.from(data));
    else if (type === "IEND") break;
    off += 12 + len;
  }
  if (depth !== 8 || interlace !== 0 || ![2, 3, 6].includes(ctype)) throw new Error(`unsupported PNG (depth ${depth}, type ${ctype}, interlace ${interlace})`);
  const bpp = ctype === 2 ? 3 : ctype === 6 ? 4 : 1;
  const raw = zlib.inflateSync(Buffer.concat(idat));
  const stride = w * bpp;
  const cur = Buffer.alloc(stride);
  let prev = Buffer.alloc(stride);
  const px = new Uint32Array(w * h);
  let p = 0;
  for (let y = 0; y < h; y++) {
    const f = raw[p++];
    for (let i = 0; i < stride; i++) {
      const x = raw[p++];
      const a = i >= bpp ? cur[i - bpp] : 0;
      const b = prev[i];
      const c = i >= bpp ? prev[i - bpp] : 0;
      let v: number;
      if (f === 0) v = x;
      else if (f === 1) v = x + a;
      else if (f === 2) v = x + b;
      else if (f === 3) v = x + ((a + b) >> 1);
      else {
        const pp = a + b - c;
        const pa = Math.abs(pp - a);
        const pb = Math.abs(pp - b);
        const pc = Math.abs(pp - c);
        v = x + (pa <= pb && pa <= pc ? a : pb <= pc ? b : c);
      }
      cur[i] = v & 255;
    }
    for (let x = 0; x < w; x++) {
      let r: number;
      let g: number;
      let b: number;
      if (ctype === 3) {
        const k = cur[x] * 3;
        r = plte![k];
        g = plte![k + 1];
        b = plte![k + 2];
      } else {
        r = cur[x * bpp];
        g = cur[x * bpp + 1];
        b = cur[x * bpp + 2];
      }
      px[y * w + x] = ((255 << 24) | (b << 16) | (g << 8) | r) >>> 0;
    }
    prev = Buffer.from(cur);
  }
  return { w, h, px };
}
