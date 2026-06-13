'use strict';
// Wraps the existing 256x256 PNG into a valid .ico file (single frame).
const fs = require('fs');
const path = require('path');

const pngPath = path.join(__dirname, '../assets/icon.png');
const icoPath = path.join(__dirname, '../assets/icon.ico');

const png = fs.readFileSync(pngPath);

// ICO header: 6 bytes
const header = Buffer.alloc(6);
header.writeUInt16LE(0, 0);   // reserved
header.writeUInt16LE(1, 2);   // type: 1 = icon
header.writeUInt16LE(1, 4);   // count: 1 image

// Directory entry: 16 bytes
const entry = Buffer.alloc(16);
entry.writeUInt8(0, 0);           // width: 0 = 256
entry.writeUInt8(0, 1);           // height: 0 = 256
entry.writeUInt8(0, 2);           // color count
entry.writeUInt8(0, 3);           // reserved
entry.writeUInt16LE(1, 4);        // planes
entry.writeUInt16LE(32, 6);       // bit count
entry.writeUInt32LE(png.length, 8); // size of image data
entry.writeUInt32LE(6 + 16, 12);  // offset from start of file

const ico = Buffer.concat([header, entry, png]);
fs.writeFileSync(icoPath, ico);
console.log('icon.ico created (' + ico.length + ' bytes)');
