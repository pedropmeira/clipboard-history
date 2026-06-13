'use strict';
// Generates a minimal PNG icon without external dependencies.
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

function crc32(buf) {
  let c = 0xffffffff;
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let v = i;
    for (let j = 0; j < 8; j++) v = (v & 1) ? (0xedb88320 ^ (v >>> 1)) : (v >>> 1);
    table[i] = v;
  }
  for (const byte of buf) c = table[(c ^ byte) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const typeBytes = Buffer.from(type, 'ascii');
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const crcInput = Buffer.concat([typeBytes, data]);
  const crcBuf = Buffer.alloc(4); crcBuf.writeUInt32BE(crc32(crcInput));
  return Buffer.concat([len, typeBytes, data, crcBuf]);
}

function makePng(size, drawFn) {
  const pixels = new Uint8Array(size * size * 4);

  // Fill transparent
  pixels.fill(0);

  // Draw callback sets RGBA
  drawFn(pixels, size);

  // Build raw image data (filter byte 0 before each row)
  const rawRows = [];
  for (let y = 0; y < size; y++) {
    rawRows.push(0); // filter none
    for (let x = 0; x < size; x++) {
      const i = (y * size + x) * 4;
      rawRows.push(pixels[i], pixels[i+1], pixels[i+2], pixels[i+3]);
    }
  }

  const compressed = zlib.deflateSync(Buffer.from(rawRows));

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; ihdr[9] = 6; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;

  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr),
    chunk('IDAT', compressed),
    chunk('IEND', Buffer.alloc(0))
  ]);
}

function setPixel(pixels, size, x, y, r, g, b, a) {
  if (x < 0 || y < 0 || x >= size || y >= size) return;
  const i = (y * size + x) * 4;
  pixels[i] = r; pixels[i+1] = g; pixels[i+2] = b; pixels[i+3] = a;
}

function fillRect(pixels, size, x1, y1, w, h, r, g, b, a) {
  for (let y = y1; y < y1 + h; y++)
    for (let x = x1; x < x1 + w; x++)
      setPixel(pixels, size, x, y, r, g, b, a);
}

function fillRoundRect(pixels, size, x1, y1, w, h, rx, r, g, b, a) {
  for (let y = y1; y < y1 + h; y++) {
    for (let x = x1; x < x1 + w; x++) {
      const dx = Math.max(x1 + rx - x, 0, x - (x1 + w - rx - 1));
      const dy = Math.max(y1 + rx - y, 0, y - (y1 + h - rx - 1));
      if (Math.sqrt(dx*dx + dy*dy) <= rx) setPixel(pixels, size, x, y, r, g, b, a);
    }
  }
}

function drawLine(pixels, size, x0, y0, x1, y1, thick, r, g, b, a) {
  const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) * 2;
  for (let i = 0; i <= steps; i++) {
    const x = Math.round(x0 + (x1 - x0) * i / steps);
    const y = Math.round(y0 + (y1 - y0) * i / steps);
    for (let dy = -thick; dy <= thick; dy++)
      for (let dx = -thick; dx <= thick; dx++)
        if (dx*dx + dy*dy <= thick*thick)
          setPixel(pixels, size, x + dx, y + dy, r, g, b, a);
  }
}

function drawIcon(pixels, size) {
  const s = size / 256;

  // Background rounded rect
  fillRoundRect(pixels, size, 0, 0, size, size, Math.round(52 * s), 15, 15, 20, 255);

  // Clipboard body
  fillRoundRect(pixels, size, Math.round(72*s), Math.round(40*s), Math.round(112*s), Math.round(176*s), Math.round(12*s), 30, 30, 45, 255);

  // Accent border effect
  fillRoundRect(pixels, size, Math.round(72*s), Math.round(40*s), Math.round(112*s), Math.round(176*s), Math.round(12*s), 124, 110, 247, 255);
  fillRoundRect(pixels, size, Math.round(78*s), Math.round(46*s), Math.round(100*s), Math.round(164*s), Math.round(10*s), 22, 22, 34, 255);

  // Clip tab
  fillRoundRect(pixels, size, Math.round(104*s), Math.round(28*s), Math.round(48*s), Math.round(28*s), Math.round(7*s), 124, 110, 247, 255);

  // Lines
  const lx1 = Math.round(96*s), lx2 = Math.round(160*s), lt = Math.round(4*s);
  drawLine(pixels, size, lx1, Math.round(100*s), lx2, Math.round(100*s), lt, 124, 110, 247, 255);
  drawLine(pixels, size, lx1, Math.round(128*s), lx2, Math.round(128*s), lt, 124, 110, 247, 178);
  drawLine(pixels, size, lx1, Math.round(156*s), Math.round(136*s), Math.round(156*s), lt, 124, 110, 247, 100);
}

const assetsDir = path.join(__dirname, '../assets');

// 256x256
fs.writeFileSync(path.join(assetsDir, 'icon.png'), makePng(256, drawIcon));
console.log('icon.png created');

// 16x16 tray icon (simplified — just accent square)
const trayPng = makePng(16, (pixels, size) => {
  fillRoundRect(pixels, size, 0, 0, size, size, 3, 15, 15, 20, 255);
  fillRoundRect(pixels, size, 1, 1, 14, 14, 3, 124, 110, 247, 255);
  fillRoundRect(pixels, size, 2, 3, 12, 10, 2, 22, 22, 34, 255);
  drawLine(pixels, size, 4, 6, 12, 6, 1, 124, 110, 247, 255);
  drawLine(pixels, size, 4, 9, 12, 9, 1, 124, 110, 247, 180);
  drawLine(pixels, size, 4, 12, 9, 12, 1, 124, 110, 247, 120);
});
fs.writeFileSync(path.join(assetsDir, 'tray-icon.png'), trayPng);
console.log('tray-icon.png created');
