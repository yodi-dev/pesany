import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const crcTable = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) {
    c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  crcTable[n] = c;
}

function crc32(buf) {
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    crc = crcTable[(crc ^ buf[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function makeChunk(type, data) {
  const typeBuf = Buffer.from(type, 'ascii');
  const len = data ? data.length : 0;
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(len, 0);
  const toCrc = data ? Buffer.concat([typeBuf, data]) : typeBuf;
  const crcVal = crc32(toCrc);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crcVal, 0);
  return data ? Buffer.concat([lenBuf, typeBuf, data, crcBuf]) : Buffer.concat([lenBuf, typeBuf, crcBuf]);
}

function createPng(size, variant = 'customer') {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const raw = Buffer.alloc(size * (1 + size * 4));
  const cornerRadius = size * 0.22;

  for (let y = 0; y < size; y++) {
    const rowStart = y * (1 + size * 4);
    raw[rowStart] = 0; // filter none
    for (let x = 0; x < size; x++) {
      const idx = rowStart + 1 + x * 4;
      // Rounded square mask
      const dx = Math.max(0, cornerRadius - x, x - (size - 1 - cornerRadius));
      const dy = Math.max(0, cornerRadius - y, y - (size - 1 - cornerRadius));
      const insideBg = dx * dx + dy * dy <= cornerRadius * cornerRadius;

      if (!insideBg) {
        raw[idx] = 0;
        raw[idx + 1] = 0;
        raw[idx + 2] = 0;
        raw[idx + 3] = 0;
        continue;
      }

      // Normalized coords [-1, 1]
      const nx = (x - size / 2) / (size / 2);
      const ny = (y - size / 2) / (size / 2);

      // White bowl (lower semicircle) + base
      const inBowl = ny >= 0.02 && ny <= 0.52 && nx * nx + (ny - 0.02) * (ny - 0.02) <= 0.52 * 0.52;
      const inBase = ny >= 0.55 && ny <= 0.66 && Math.abs(nx) <= 0.26;
      // 3 steam lines above bowl
      const inSteam =
        ny >= -0.46 &&
        ny <= -0.14 &&
        (Math.abs(nx + 0.25) < 0.045 || Math.abs(nx) < 0.045 || Math.abs(nx - 0.25) < 0.045);

      if (inBowl) {
        raw[idx] = 255;
        raw[idx + 1] = 255;
        raw[idx + 2] = 255;
        raw[idx + 3] = 255;
      } else if (inBase || inSteam) {
        if (variant === 'owner') {
          // Chili Red accent on dark charcoal
          raw[idx] = 220;
          raw[idx + 1] = 38;
          raw[idx + 2] = 38;
        } else {
          raw[idx] = 254;
          raw[idx + 1] = 202;
          raw[idx + 2] = 202; // #FECACA
        }
        raw[idx + 3] = 255;
      } else {
        if (variant === 'owner') {
          // Dark Charcoal #1C1917 for Owner app
          raw[idx] = 28;
          raw[idx + 1] = 25;
          raw[idx + 2] = 23;
        } else {
          // Chili Red #DC2626 for Customer app
          raw[idx] = 220;
          raw[idx + 1] = 38;
          raw[idx + 2] = 38;
        }
        raw[idx + 3] = 255;
      }
    }
  }

  const idat = zlib.deflateSync(raw);
  return Buffer.concat([
    signature,
    makeChunk('IHDR', ihdr),
    makeChunk('IDAT', idat),
    makeChunk('IEND', null),
  ]);
}

const publicDir = path.resolve('public');
fs.mkdirSync(publicDir, { recursive: true });
fs.writeFileSync(path.join(publicDir, 'pwa-192x192.png'), createPng(192, 'customer'));
fs.writeFileSync(path.join(publicDir, 'pwa-512x512.png'), createPng(512, 'customer'));
fs.writeFileSync(path.join(publicDir, 'apple-touch-icon.png'), createPng(180, 'customer'));
fs.writeFileSync(path.join(publicDir, 'owner-192x192.png'), createPng(192, 'owner'));
fs.writeFileSync(path.join(publicDir, 'owner-512x512.png'), createPng(512, 'owner'));
fs.writeFileSync(path.join(publicDir, 'owner-apple-touch-icon.png'), createPng(180, 'owner'));
console.log('Generated Customer & Owner PWA icons in public/');
