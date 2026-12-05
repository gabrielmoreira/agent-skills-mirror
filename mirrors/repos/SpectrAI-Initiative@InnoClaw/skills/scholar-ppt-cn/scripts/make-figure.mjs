import fs from "node:fs";
import zlib from "node:zlib";
import path from "node:path";

function crc32(buf) {
  let c;
  const table = [];
  for (let n = 0; n < 256; n++) {
    c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  let crc = 0xffffffff;
  for (const b of buf) crc = table[(crc ^ b) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}

function png(width, height, draw) {
  const raw = Buffer.alloc((width * 3 + 1) * height);
  for (let y = 0; y < height; y++) {
    const off = y * (width * 3 + 1);
    raw[off] = 0;
    for (let x = 0; x < width; x++) {
      const [r, g, b] = draw(x, y);
      const p = off + 1 + x * 3;
      raw[p] = r; raw[p + 1] = g; raw[p + 2] = b;
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; ihdr[9] = 2; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", zlib.deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

const OUT = process.argv[2] || "assets/figures/demo-bars.png";
const W = 1200;
const H = 760;
const paper = [247, 244, 238];
const ink = [31, 58, 95];
const accent = [200, 85, 61];
const grid = [217, 212, 201];
const values = [0.42, 0.61, 0.55, 0.78, 0.92];
const left = 120;
const right = W - 80;
const top = 90;
const bottom = H - 110;
const barH = 62;
const gap = 48;

const buf = png(W, H, (x, y) => {
  if (x < left - 10 || x > right || y < top - 20 || y > bottom + 20) return paper;
  for (let i = 0; i <= 4; i++) {
    const gy = bottom - ((bottom - top) * i) / 4;
    if (Math.abs(y - gy) < 1 && x >= left && x <= right) return grid;
  }
  for (let i = 0; i < values.length; i++) {
    const y0 = top + i * (barH + gap);
    if (y >= y0 && y <= y0 + barH) {
      const x1 = left + (right - left) * values[i];
      if (x >= left && x <= x1) return i === values.length - 1 ? accent : ink;
    }
  }
  return paper;
});

fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, buf);
console.log(JSON.stringify({ ok: true, out: OUT, bytes: buf.length, width: W, height: H }, null, 2));
