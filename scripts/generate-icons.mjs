import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const publicDir = path.resolve(process.cwd(), 'public');
const iconsDir = path.join(publicDir, 'icons');
fs.mkdirSync(iconsDir, { recursive: true });

// CRC32 table for valid PNG chunks
const crcTable = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) {
    c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  crcTable[n] = c >>> 0;
}

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function writePng(filePath, size, maskable = false) {
  const bg = [15, 23, 42]; // #0f172a
  const card = [30, 41, 59]; // #1e293b
  const teal = [20, 184, 166]; // #14b8a6
  const emerald = [16, 185, 129]; // #10b981
  const light = [248, 250, 252]; // #f8fafc

  const raw = Buffer.alloc((size * 4 + 1) * size);
  const pad = maskable ? size * 0.14 : size * 0.08;
  const rCorner = size * (maskable ? 0.0 : 0.22);

  function setPixel(x, y, col, a = 255) {
    if (x < 0 || y < 0 || x >= size || y >= size) return;
    const idx = y * (size * 4 + 1) + 1 + x * 4;
    const alpha = a / 255;
    raw[idx] = Math.round(raw[idx] * (1 - alpha) + col[0] * alpha);
    raw[idx + 1] = Math.round(raw[idx + 1] * (1 - alpha) + col[1] * alpha);
    raw[idx + 2] = Math.round(raw[idx + 2] * (1 - alpha) + col[2] * alpha);
    raw[idx + 3] = 255;
  }

  function inRoundedRect(px, py, x0, y0, x1, y1, r) {
    if (px < x0 || px > x1 || py < y0 || py > y1) return false;
    const cx = px < x0 + r ? x0 + r : px > x1 - r ? x1 - r : px;
    const cy = py < y0 + r ? y0 + r : py > y1 - r ? y1 - r : py;
    return (px - cx) ** 2 + (py - cy) ** 2 <= r * r;
  }

  for (let y = 0; y < size; y++) {
    raw[y * (size * 4 + 1)] = 0; // filter none
    for (let x = 0; x < size; x++) {
      const idx = y * (size * 4 + 1) + 1 + x * 4;
      raw[idx] = bg[0];
      raw[idx + 1] = bg[1];
      raw[idx + 2] = bg[2];
      raw[idx + 3] = 255;

      // Subtle inner deck border card
      if (inRoundedRect(x, y, pad, pad, size - pad, size - pad, rCorner || size * 0.12)) {
        raw[idx] = card[0];
        raw[idx + 1] = card[1];
        raw[idx + 2] = card[2];
      }
    }
  }

  // Draw crisp stacked-deck / architecture-node emblem centered
  const cx = size / 2;
  const cy = size / 2;
  const s = maskable ? size * 0.56 : size * 0.66;

  // Connecting bars (two diagonal links forming a triangle graph + bottom bar)
  const nodes = [
    [cx, cy - s * 0.27],
    [cx - s * 0.27, cy + s * 0.18],
    [cx + s * 0.27, cy + s * 0.18],
  ];

  function drawLine(x1, y1, x2, y2, thickness, col) {
    const steps = Math.ceil(Math.hypot(x2 - x1, y2 - y1) * 2);
    const r2 = (thickness / 2) ** 2;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const px = x1 + (x2 - x1) * t;
      const py = y1 + (y2 - y1) * t;
      const minX = Math.floor(px - thickness);
      const maxX = Math.ceil(px + thickness);
      const minY = Math.floor(py - thickness);
      const maxY = Math.ceil(py + thickness);
      for (let y = minY; y <= maxY; y++) {
        for (let x = minX; x <= maxX; x++) {
          if ((x - px) ** 2 + (y - py) ** 2 <= r2) setPixel(x, y, col, 255);
        }
      }
    }
  }

  function drawCircle(px, py, r, col) {
    const r2 = r * r;
    for (let y = Math.floor(py - r); y <= Math.ceil(py + r); y++) {
      for (let x = Math.floor(px - r); x <= Math.ceil(px + r); x++) {
        const d2 = (x - px) ** 2 + (y - py) ** 2;
        if (d2 <= r2) setPixel(x, y, col, 255);
      }
    }
  }

  // Edges
  drawLine(nodes[0][0], nodes[0][1], nodes[1][0], nodes[1][1], s * 0.08, teal);
  drawLine(nodes[0][0], nodes[0][1], nodes[2][0], nodes[2][1], s * 0.08, teal);
  drawLine(nodes[1][0], nodes[1][1], nodes[2][0], nodes[2][1], s * 0.08, emerald);

  // Outer rings & white centers
  nodes.forEach(([nx, ny], i) => {
    drawCircle(nx, ny, s * 0.145, i === 0 ? teal : emerald);
    drawCircle(nx, ny, s * 0.075, light);
  });

  // Base horizontal bar (representing deck card)
  const barY0 = Math.round(cy + s * 0.36);
  const barY1 = Math.round(cy + s * 0.43);
  const barX0 = Math.round(cx - s * 0.3);
  const barX1 = Math.round(cx + s * 0.3);
  for (let y = barY0; y <= barY1; y++) {
    for (let x = barX0; x <= barX1; x++) {
      if (inRoundedRect(x, y, barX0, barY0, barX1, barY1, (barY1 - barY0) / 2)) {
        setPixel(x, y, teal, 220);
      }
    }
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const compressed = zlib.deflateSync(raw, { level: 9 });
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const png = Buffer.concat([signature, chunk('IHDR', ihdr), chunk('IDAT', compressed), chunk('IEND', Buffer.alloc(0))]);
  fs.writeFileSync(filePath, png);
}

writePng(path.join(iconsDir, 'icon-192.png'), 192, false);
writePng(path.join(iconsDir, 'icon-512.png'), 512, false);
writePng(path.join(iconsDir, 'icon-maskable-512.png'), 512, true);
writePng(path.join(publicDir, 'apple-touch-icon.png'), 180, false);

const faviconSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <rect width="64" height="64" rx="14" fill="#0f172a"/>
  <rect x="6" y="6" width="52" height="52" rx="10" fill="#1e293b"/>
  <line x1="32" y1="19" x2="19" y2="39" stroke="#14b8a6" stroke-width="4" stroke-linecap="round"/>
  <line x1="32" y1="19" x2="45" y2="39" stroke="#14b8a6" stroke-width="4" stroke-linecap="round"/>
  <line x1="19" y1="39" x2="45" y2="39" stroke="#10b981" stroke-width="4" stroke-linecap="round"/>
  <circle cx="32" cy="19" r="6.5" fill="#14b8a6"/>
  <circle cx="32" cy="19" r="3" fill="#f8fafc"/>
  <circle cx="19" cy="39" r="6.5" fill="#10b981"/>
  <circle cx="19" cy="39" r="3" fill="#f8fafc"/>
  <circle cx="45" cy="39" r="6.5" fill="#10b981"/>
  <circle cx="45" cy="39" r="3" fill="#f8fafc"/>
  <rect x="17" y="48" width="30" height="4" rx="2" fill="#14b8a6"/>
</svg>`;
fs.writeFileSync(path.join(publicDir, 'favicon.svg'), faviconSvg);
console.log('Generated PWA icons & favicon.svg');
