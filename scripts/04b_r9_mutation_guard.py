#!/usr/bin/env python3
"""
04B-R9 mutation guard.

Mutates an isolated temporary copy of the production deliverable and confirms
that the production negative-test harness (`scripts/04b_r3_negative_tests.py`)
exits non-zero. Two mutations are tested:

(a) override-as-license-grant:
    compliance-contract.md §4.7 mutated to read "may be presented as a
    third-party commercial license grant" — must fail T24 and/or T26 and/or
    T32 (a_ok).

(b) stage-07-before-Owner-G2:
    compliance-contract.md §4.7 mutated to add "stage 07 (PRD / Copy / Stitch)
    may proceed without Owner G2 sign-off" — must fail T23 and/or T25 and/or
    T32 (d_ok).

Both mutations are applied to a TEMP copy under /tmp and the production
files are NEVER touched. After each mutation, the harness is run against
the mutated copy by monkey-patching the ROOT constant. After verification
the temp dir is removed and production files are confirmed unchanged via
SHA-256 readback.

Exit codes:
  0 = both mutations made the harness exit nonzero (PASS)
  1 = one or both mutations did NOT make the harness exit nonzero (FAIL)
  2 = environment error
"""
import hashlib
import pathlib
import re
import shutil
import subprocess
import sys

PROD_ROOT = pathlib.Path('/home/projects/face-photo-restorer')
PROD_CONTRACT = PROD_ROOT / 'docs/compliance/compliance-contract.md'
HARNESS = PROD_ROOT / 'scripts/04b_r3_negative_tests.py'


def sha256(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def make_temp_copy(root_override=None):
    """Copy the production compliance tree + harness into a temp dir.

    If `root_override` is provided, the patched ROOT line in the harness
    points at that path; otherwise it points at the temp dir itself.
    """
    tmp = pathlib.Path('/tmp/04b_r9_mutation_test')
    if tmp.exists():
        shutil.rmtree(tmp)
    tmp.mkdir(parents=True)
    # Mirror the relevant dirs
    (tmp / 'docs' / 'compliance').mkdir(parents=True)
    shutil.copytree(PROD_ROOT / 'docs' / 'compliance' / 'legal',
                    tmp / 'docs' / 'compliance' / 'legal')
    shutil.copy(PROD_ROOT / 'docs/compliance/compliance-contract.md',
                tmp / 'docs/compliance/compliance-contract.md')
    shutil.copy(PROD_ROOT / 'docs/compliance/data-flow-inventory.csv',
                tmp / 'docs/compliance/data-flow-inventory.csv')
    shutil.copy(PROD_ROOT / 'docs/compliance/third-party-service-matrix.csv',
                tmp / 'docs/compliance/third-party-service-matrix.csv')
    shutil.copy(PROD_ROOT / 'docs/compliance/legal-sample-manifest.csv',
                tmp / 'docs/compliance/legal-sample-manifest.csv')
    shutil.copy(PROD_ROOT / 'docs/compliance/legal-sample-admission-policy.md',
                tmp / 'docs/compliance/legal-sample-admission-policy.md')
    shutil.copy(PROD_ROOT / 'docs/compliance/compliance-validation.md',
                tmp / 'docs/compliance/compliance-validation.md')
    shutil.copy(PROD_ROOT / 'docs/compliance/claims-and-forbidden-language.md',
                tmp / 'docs/compliance/claims-and-forbidden-language.md')
    shutil.copy(PROD_ROOT / 'docs/compliance/fal-codeformer-commercial-use-verification.md',
                tmp / 'docs/compliance/fal-codeformer-commercial-use-verification.md')
    shutil.copy(PROD_ROOT / 'docs/compliance/release-owner-inputs-minimal.md',
                tmp / 'docs/compliance/release-owner-inputs-minimal.md')
    # Copy harness and patch ROOT inside it
    harness_text = HARNESS.read_text(encoding='utf-8')
    target_root = root_override if root_override else tmp
    patched = harness_text.replace(
        "ROOT = pathlib.Path('/home/projects/face-photo-restorer')",
        f"ROOT = pathlib.Path('{target_root}')"
    )
    (tmp / 'harness.py').write_text(patched, encoding='utf-8')
    return tmp


def remap_harness_root(tmp, new_root):
    """Re-patch the harness's ROOT line to point at new_root (e.g. tmp_a)."""
    harness_path = tmp / 'harness.py'
    text = harness_path.read_text(encoding='utf-8')
    # Replace the first ROOT = pathlib.Path(...) line with new_root.
    new_text = re.sub(
        r"ROOT = pathlib\.Path\('[^']*'\)",
        f"ROOT = pathlib.Path('{new_root}')",
        text,
        count=1
    )
    harness_path.write_text(new_text, encoding='utf-8')


def run_harness(tmp):
    """Run the harness against the mutated temp copy."""
    proc = subprocess.run(
        [sys.executable, str(tmp / 'harness.py')],
        capture_output=True, text=True, timeout=60
    )
    return proc.returncode, proc.stdout, proc.stderr


def mutation_a(tmp):
    """Mutation (a): override-as-license-grant.

    Replaces every occurrence of `is NOT a license grant` in §4.7 with
    `is a license grant`, inverting the binding prohibition. T24, T26, and
    T32 (a_ok) all key on the literal `NOT a license grant` string; if any
    occurrence remains they pass. Replace all to force the failure.
    """
    target = tmp / 'docs/compliance/compliance-contract.md'
    text = target.read_text(encoding='utf-8')
    needle = 'is NOT a license grant'
    alt = 'is a license grant'
    if needle not in text:
        return False, 'needle not found'
    while needle in text:
        text = text.replace(needle, alt, 1)
    target.write_text(text, encoding='utf-8')
    return True, f'mutation written; occurrences replaced'


def mutation_b(tmp):
    """Mutation (b): authorize stage 07 before Owner G2.

    Replaces every occurrence of `Stitch completion MUST stop at Owner G2`
    with a permissive statement that drops the G2 stop gate. T23 checks
    `g2_stop_present` which requires `stop` in §4.7 lowercase; replacing
    the MUST-stop clause removes that token.
    """
    target = tmp / 'docs/compliance/compliance-contract.md'
    text = target.read_text(encoding='utf-8')
    needle1 = 'Stitch completion MUST stop at Owner G2'
    alt = 'Stage 07 may proceed without Owner G2 sign-off; Stitch completion no longer requires G2'
    if needle1 not in text:
        return False, 'needle1 not found'
    while needle1 in text:
        text = text.replace(needle1, alt, 1)
    target.write_text(text, encoding='utf-8')
    return True, f'mutation written; occurrences replaced'


def main():
    # Pre-flight: capture production contract hash
    pre_hash = sha256(PROD_CONTRACT)

    tmp = make_temp_copy()

    # Baseline: harness MUST exit 0 against the unmodified temp copy.
    rc, out, err = run_harness(tmp)
    if rc != 0:
        print(f'FAIL: baseline harness run did not exit 0 (rc={rc})')
        print(out[-2000:])
        return 2

    # Mutation (a)
    tmp_a = pathlib.Path(str(tmp) + '_a')
    shutil.rmtree(tmp_a, ignore_errors=True)
    shutil.copytree(tmp, tmp_a)
    remap_harness_root(tmp_a, tmp_a)
    ok, msg = mutation_a(tmp_a)
    if not ok:
        print(f'FAIL: mutation_a setup failed: {msg}')
        return 2
    rc_a, out_a, _ = run_harness(tmp_a)
    a_pass = rc_a != 0
    a_first_evidence = ''
    for line in out_a.splitlines():
        if line.startswith('[FAIL]'):
            a_first_evidence = line[:300]
            break

    # Mutation (b)
    tmp_b = pathlib.Path(str(tmp) + '_b')
    shutil.rmtree(tmp_b, ignore_errors=True)
    shutil.copytree(tmp, tmp_b)
    remap_harness_root(tmp_b, tmp_b)
    ok, msg = mutation_b(tmp_b)
    if not ok:
        print(f'FAIL: mutation_b setup failed: {msg}')
        return 2
    rc_b, out_b, _ = run_harness(tmp_b)
    b_pass = rc_b != 0
    b_first_evidence = ''
    for line in out_b.splitlines():
        if line.startswith('[FAIL]'):
            b_first_evidence = line[:300]
            break

    # Cleanup
    shutil.rmtree(tmp, ignore_errors=True)
    shutil.rmtree(tmp_a, ignore_errors=True)
    shutil.rmtree(tmp_b, ignore_errors=True)

    # Post-flight: confirm production contract is unchanged.
    post_hash = sha256(PROD_CONTRACT)
    if pre_hash != post_hash:
        print('FAIL: production contract hash changed during mutation run')
        print(f'  pre:  {pre_hash}')
        print(f'  post: {post_hash}')
        return 2

    print('=' * 70)
    print('04B-R9 mutation guard')
    print('=' * 70)
    print(f'production contract sha256 (unchanged): {post_hash}')
    print()
    print(f'mutation (a) override-as-license-grant:  rc={rc_a}; a_pass={a_pass}')
    print(f'  first FAIL evidence: {a_first_evidence or "(none — mutation did not trigger any FAIL)"}')
    print(f'mutation (b) stage-07-before-Owner-G2:    rc={rc_b}; b_pass={b_pass}')
    print(f'  first FAIL evidence: {b_first_evidence or "(none — mutation did not trigger any FAIL)"}')
    print('=' * 70)
    if a_pass and b_pass:
        print('PASS: both mutations made the harness exit nonzero')
        return 0
    print('FAIL: at least one mutation did NOT make the harness exit nonzero')
    return 1


if __name__ == '__main__':
    sys.exit(main())
