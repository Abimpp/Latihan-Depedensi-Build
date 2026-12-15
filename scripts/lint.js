const { execFileSync } = require('child_process');
const path = require('path');

const filesToCheck = [
  path.join(__dirname, '..', 'index.js'),
  path.join(__dirname, 'build.js'),
  path.join(__dirname, '..', 'tests', 'index.test.js'),
];

for (const file of filesToCheck) {
  execFileSync(process.execPath, ['--check', file], { stdio: 'inherit' });
}

console.log(`Lint passed for ${filesToCheck.length} files.`);
