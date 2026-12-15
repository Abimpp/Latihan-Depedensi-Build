const fs = require('fs');
const path = require('path');

const distDir = path.join(__dirname, '..', 'dist');
const srcFile = path.join(__dirname, '..', 'index.js');
const destFile = path.join(distDir, 'index.js');

fs.rmSync(distDir, { recursive: true, force: true });
fs.mkdirSync(distDir, { recursive: true });
fs.copyFileSync(srcFile, destFile);

console.log('Build succeeded: dist/index.js created.');
