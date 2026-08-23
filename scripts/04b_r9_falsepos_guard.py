#!/usr/bin/env python3
"""
04B-R9 false-positive guard for T31 current-authority scan.

Inject a candidate false-positive line into a TEMP copy of the
production tree and confirm that the negative-test harness (specifically
T31) still passes. This proves that legitimate Cloudflare R2 mentions,
legal section identifiers (§3.1 / §4.7 / §11.4), and other tokens
that look superficially like 04B-Rn are NOT rejected.

False positives tested (each injected as a single line into the temp
compliance-contract.md only):
  1. "Cloudflare R2 buckets store generated images."  → "R2 buckets" must not match R[1-9]-closure etc.
  2. "The §2258B safe-harbor and §2258A(h) preservation apply to §4.6 / §3.1 / §4.7." → legal section IDs
  3. "CIDR /24 IPv4 block range"  → /24 has dot-prefix not R[1-9]

Exit codes:
  0 = all false positives tolerated (PASS)
  1 = at least one false positive triggered a FAIL (regression)
  2 = environment error
"""
import hashlib
import pathlib
import re
import shutil
import subprocess
import sys

PROD_ROOT = pathlib.Path('/home/projects/face-photo-restorer')
HARNESS = PROD_ROOT / 'scripts/04b_r3_negative_tests.py'

INJECTIONS = [
    'FPR1: Cloudflare R2 buckets store generated images for retrieval.',
    'FPR2: §2258B safe-harbor and §2258A(h) preservation apply to §4.6 / §3.1 / §4.7.',
    'FPR3: CIDR /24 IPv4 block range is the default privacy-truncation window.',
]


def sha256(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def main():
    pre_hash = sha256(PROD_ROOT / 'docs/compliance/compliance-contract.md')
    tmp = pathlib.Path('/tmp/04b_r9_falsepos')
    if tmp.exists():
        shutil.rmtree(tmp)
    tmp.mkdir(parents=True)
    (tmp / 'docs' / 'compliance').mkdir(parents=True)
    shutil.copytree(PROD_ROOT / 'docs' / 'compliance' / 'legal', tmp / 'docs' / 'compliance' / 'legal')
    shutil.copy(PROD_ROOT / 'docs/compliance/compliance-contract.md',
                tmp / 'docs/compliance/compliance-contract.md')
    for f in ['data-flow-inventory.csv', 'third-party-service-matrix.csv', 'legal-sample-manifest.csv',
              'legal-sample-admission-policy.md', 'compliance-validation.md',
              'claims-and-forbidden-language.md',
              'fal-codeformer-commercial-use-verification.md',
              'release-owner-inputs-minimal.md']:
        shutil.copy(PROD_ROOT / f'docs/compliance/{f}', tmp / f'docs/compliance/{f}')
    harness_text = HARNESS.read_text(encoding='utf-8')
    patched = harness_text.replace(
        "ROOT = pathlib.Path('/home/projects/face-photo-restorer')",
        f"ROOT = pathlib.Path('{tmp}')"
    )
    (tmp / 'harness.py').write_text(patched, encoding='utf-8')

    contract = tmp / 'docs/compliance/compliance-contract.md'
    text = contract.read_text(encoding='utf-8')
    for inj in INJECTIONS:
        text += '\n' + inj + '\n'
    contract.write_text(text, encoding='utf-8')

    proc = subprocess.run([sys.executable, str(tmp / 'harness.py')],
                          capture_output=True, text=True, timeout=60)
    out, err = proc.stdout, proc.stderr

    t31_line = ''
    for line in out.splitlines():
        if line.startswith('[PASS] T31') or line.startswith('[FAIL] T31'):
            t31_line = line
            break

    shutil.rmtree(tmp, ignore_errors=True)
    post_hash = sha256(PROD_ROOT / 'docs/compliance/compliance-contract.md')
    if pre_hash != post_hash:
        print('FAIL: production contract hash changed during false-positive guard run')
        return 2

    print('=' * 70)
    print('04B-R9 false-positive guard for T31 current-authority scan')
    print('=' * 70)
    print(f'injections tested: {len(INJECTIONS)}')
    for inj in INJECTIONS:
        print(f'  - {inj}')
    print(f'harness exit: {proc.returncode}')
    print(f'T31 result:   {t31_line or "(T31 not found in output)"}')
    print(f'production contract sha256 (unchanged): {post_hash}')
    print('=' * 70)

    if proc.returncode == 0 and '[PASS] T31' in t31_line:
        print('PASS: all false-positive candidates tolerated by T31')
        return 0
    print('FAIL: at least one false-positive candidate triggered a regression')
    return 1


if __name__ == '__main__':
    sys.exit(main())
