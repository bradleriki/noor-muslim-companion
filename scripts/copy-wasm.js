// Copies the ZXing WebAssembly decoder into public/ so Noor serves it itself
// (no third-party CDN, and it works offline). Runs before `start` and `build`.
const fs = require('fs');
const path = require('path');

const src = require.resolve('zxing-wasm/reader/zxing_reader.wasm');
const destDir = path.join(__dirname, '..', 'public', 'wasm');
fs.mkdirSync(destDir, { recursive: true });
fs.copyFileSync(src, path.join(destDir, 'zxing_reader.wasm'));
console.log('Copied zxing_reader.wasm to public/wasm/');
