import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const OUTPUT_DIR = path.resolve('public', 'icons');
fs.mkdirSync(OUTPUT_DIR, { recursive: true });

// CRC32 table for PNG chunks
const CRC_TABLE = new Uint32Array(256);
for (let i = 0; i < 256; i++) {
  let c = i;
  for (let k = 0; k < 8; k++) {
    c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  CRC_TABLE[i] = c >>> 0;
}

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const typeBuf = Buffer.from(type, 'ascii');
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function insideRoundedRect(x, y, rx, ry, rw, rh, radius) {
  if (x < rx || x > rx + rw || y < ry || y > ry + rh) return false;
  const cx = x < rx + radius ? rx + radius : x > rx + rw - radius ? rx + rw - radius : x;
  const cy = y < ry + radius ? ry + radius : y > ry + rh - radius ? ry + rh - radius : y;
  const dx = x - cx;
  const dy = y - cy;
  return dx * dx + dy * dy <= radius * radius;
}

function samplePixel(nx, ny) {
  // Normalized coordinates [0, 512]
  const x = nx * 512;
  const y = ny * 512;

  // Background #09090b
  let r = 9;
  let g = 9;
  let b = 11;

  // Subtle dark border ring
  const inOuter = insideRoundedRect(x, y, 20, 20, 472, 472, 96);
  const inInner = insideRoundedRect(x, y, 28, 28, 456, 456, 88);
  if (inOuter && !inInner) {
    r = 39;
    g = 39;
    b = 42;
  }

  // Minimalist emerald #22c55e dumbbell centered at (256, 256)
  const inDumbbell =
    insideRoundedRect(x, y, 88, 192, 38, 128, 14) ||
    insideRoundedRect(x, y, 136, 152, 46, 208, 16) ||
    insideRoundedRect(x, y, 180, 236, 152, 40, 10) ||
    insideRoundedRect(x, y, 330, 152, 46, 208, 16) ||
    insideRoundedRect(x, y, 386, 192, 38, 128, 14);

  if (inDumbbell) {
    r = 34;
    g = 197;
    b = 94;
  }

  return [r, g, b, 255];
}

function renderPng(size) {
  const rowSize = 1 + size * 4;
  const raw = Buffer.alloc(size * rowSize);
  const samples = [
    [0.25, 0.25],
    [0.75, 0.25],
    [0.25, 0.75],
    [0.75, 0.75],
  ];

  for (let y = 0; y < size; y++) {
    const rowStart = y * rowSize;
    raw[rowStart] = 0; // PNG filter type 0 (None)
    for (let x = 0; x < size; x++) {
      let r = 0;
      let g = 0;
      let b = 0;
      let a = 0;
      for (const [ox, oy] of samples) {
        const [sr, sg, sb, sa] = samplePixel((x + ox) / size, (y + oy) / size);
        r += sr;
        g += sg;
        b += sb;
        a += sa;
      }
      const idx = rowStart + 1 + x * 4;
      raw[idx] = Math.round(r / 4);
      raw[idx + 1] = Math.round(g / 4);
      raw[idx + 2] = Math.round(b / 4);
      raw[idx + 3] = Math.round(a / 4);
    }
  }

  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // color type RGBA
  ihdr[10] = 0; // compression
  ihdr[11] = 0; // filter
  ihdr[12] = 0; // interlace

  const idat = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    signature,
    chunk('IHDR', ihdr),
    chunk('IDAT', idat),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

for (const size of [192, 512]) {
  const outPath = path.join(OUTPUT_DIR, `icon-${size}.png`);
  fs.writeFileSync(outPath, renderPng(size));
  const stat = fs.statSync(outPath);
  console.log(`Generated ${outPath} (${stat.size} bytes)`);
}
