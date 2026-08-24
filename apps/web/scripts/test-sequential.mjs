import { readdirSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const testsRoot = join(root, 'tests');
const jestBin = join(root, 'node_modules', 'jest', 'bin', 'jest.js');

function collect(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return collect(path);
    return /\.test\.(ts|tsx)$/.test(entry.name) ? [path] : [];
  });
}

const files = collect(testsRoot).sort();
if (!files.length) {
  console.error('No Jest test files found.');
  process.exit(1);
}

console.log(`Running ${files.length} Jest files in isolated processes...`);
for (const file of files) {
  const display = relative(root, file);
  console.log(`\n=== ${display} ===`);
  const result = spawnSync(
    process.execPath,
    [
      '--experimental-vm-modules',
      jestBin,
      '--runInBand',
      '--runTestsByPath',
      file,
    ],
    { cwd: root, env: process.env, stdio: 'inherit' },
  );
  if (result.error) {
    console.error(result.error);
    process.exit(1);
  }
  if (result.status !== 0) process.exit(result.status ?? 1);
}

console.log(`\nAll ${files.length} isolated Jest files passed.`);
