// Replay current R9 symptom assertions against immutable historical Worker
// sources without checkout/reset, changing the shared worktree, or networking.
// Run from the repo: node apps/worker/test/oauth-r9-baseline.mjs 2f365d1 912a951
import { execFileSync, spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const testDirectory = dirname(fileURLToPath(import.meta.url));
const repo = execFileSync('git', ['rev-parse', '--show-toplevel'], { cwd: testDirectory, encoding: 'utf8' }).trim();
const revisions = process.argv.slice(2);
if (!revisions.length) revisions.push('2f365d1', '912a951');
let failed = false;
for (const revision of revisions) {
  const sha = execFileSync('git', ['rev-parse', '--verify', '--end-of-options', `${revision}^{commit}`], { cwd: repo, encoding: 'utf8' }).trim();
  const temporary = mkdtempSync(join(testDirectory, '.oauth-baseline-'));
  try {
    const archive = execFileSync('git', ['archive', sha, 'apps/worker/src', 'apps/worker/package.json'], { cwd: repo });
    const extracted = spawnSync('tar', ['-x', '-C', temporary], { input: archive, encoding: 'utf8' });
    if (extracted.error || extracted.status !== 0) throw new Error('baseline extraction failed');
    const destination = join(temporary, 'apps/worker/test');
    mkdirSync(destination);
    copyFileSync(join(testDirectory, 'oauth-r9-symptoms.test.js'), join(destination, 'oauth-r9-symptoms.test.js'));
    const result = spawnSync(process.execPath, ['--test', join(destination, 'oauth-r9-symptoms.test.js')], { encoding: 'utf8' });
    console.log(`BASELINE ${sha} EXIT ${result.status}`);
    process.stdout.write(result.stdout || '');
    process.stderr.write(result.stderr || '');
    if (result.error || result.status !== 0) failed = true;
  } finally {
    rmSync(temporary, { recursive: true, force: true });
  }
}
process.exitCode = failed ? 1 : 0;
