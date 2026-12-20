// Minimal zip reader for single-entry archives (DWD files): reads the central directory, supports stored and deflate. node:zlib only.
import zlib from "node:zlib";

export function readFirstZipEntry(bytes: Uint8Array): { name: string; data: Buffer } {
  const buf = Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  // End of central directory record: signature 0x06054b50, searched from the end (22 bytes + up to 64 kB comment).
  let eocd = -1;
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 22 - 65535); i--) {
    if (buf.readUInt32LE(i) === 0x06054b50) {
      eocd = i;
      break;
    }
  }
  if (eocd < 0) throw new Error("zip: end of central directory not found");
  const entries = buf.readUInt16LE(eocd + 10);
  if (entries < 1) throw new Error("zip: empty archive");
  const cdOffset = buf.readUInt32LE(eocd + 16);
  if (buf.readUInt32LE(cdOffset) !== 0x02014b50) throw new Error("zip: bad central directory");
  const method = buf.readUInt16LE(cdOffset + 10);
  const compSize = buf.readUInt32LE(cdOffset + 20);
  const nameLen = buf.readUInt16LE(cdOffset + 28);
  const localOffset = buf.readUInt32LE(cdOffset + 42);
  const name = buf.toString("utf8", cdOffset + 46, cdOffset + 46 + nameLen);
  if (buf.readUInt32LE(localOffset) !== 0x04034b50) throw new Error("zip: bad local header");
  const lNameLen = buf.readUInt16LE(localOffset + 26);
  const lExtraLen = buf.readUInt16LE(localOffset + 28);
  const start = localOffset + 30 + lNameLen + lExtraLen;
  const raw = buf.subarray(start, start + compSize);
  if (method === 0) return { name, data: Buffer.from(raw) };
  if (method === 8) return { name, data: zlib.inflateRawSync(raw) };
  throw new Error(`zip: unsupported compression method ${method}`);
}
