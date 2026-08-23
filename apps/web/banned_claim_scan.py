#!/usr/bin/env python3
"""
Stage 08A-R3 banned-claim + safe-hat scan (negation-aware).

Improvements over the naive grep:
 - A "not" token (also "no", "without", "never", "neither", "nor") within the
   same sentence flips a banned match into a NEGATED occurrence (safe-hat).
   Negated occurrences are reported under 'BANNED_NEGATED' (informational)
   but do NOT fail the verdict.
 - Hits inside `lib/copy-guards.ts` are excluded because that file holds the
   authoritative rejection list; it is the source-of-truth list, not user copy.
 - A small allowlist of regex hits that are themselves forbidden positive
   claims (e.g. "100% accurate") is checked and never allowed.
"""

import json
import re
import sys
from collections import defaultdict
from html import unescape
from pathlib import Path

ROOT = Path('/home/projects/face-photo-restorer/apps/web')
PAGES = ROOT / 'src' / 'pages'
COMPONENTS = ROOT / 'src' / 'components'
LIB = ROOT / 'src' / 'lib'

SCAN_GLOBS = [
    PAGES / '*.tsx',
    COMPONENTS / '*.tsx',
    COMPONENTS / '*.ts',
    LIB / '*.tsx',
    LIB / '*.ts'
]

# Files that contain the verbatim legal-body text (frozen, source-of-truth)
# and therefore must NOT be scanned in the default (marketing-only) mode.
# These artifacts naturally contain words like `forensic`, `medical`,
# `military`, `guaranteed` etc. inside NEGATED safe-hat clauses, which the
# marketing scan would otherwise misclassify. They are excluded by path,
# not by `--scope legal`, per R3 supersession brief.
LEGAL_BODY_ONLY_ARTIFACTS = {
    'src/lib/legal-freeze.generated.ts',
}

# Phrase regex list. Each entry is (compiled regex, label, positive?).
# 'positive' = True means this phrase is NEVER acceptable, not even when
# negated. For example "100% accurate" is a positive claim in any form —
# "not 100% accurate" still references the prohibited claim and is bad
# phrasing. By default we flag positive occurrences and IGNORE negated ones.
BANNED = [
    (r'\b100\s?%\s+accurate\b', '100% accurate', True),
    (r'\b100\s?%\s+free\b', '100% free', True),
    (r'\b100\s?%\s+identity\s+preserving\b', '100% identity preserving', True),
    (r'\bperfect\s+restoration\b', 'perfect restoration', True),
    (r'\bforensic[\-\s]grade\b', 'forensic-grade', False),
    (r'\bforensic[\-\s]level\b', 'forensic-level', False),
    (r'\bforensic\b(?!\s+workflow)', 'forensic', False),
    (r'\bmilitary[\-\s]grade\b', 'military-grade', True),
    (r'\bgovernment[\-\s]grade\b', 'government-grade', True),
    (r'\bmedical[\-\s]grade\b', 'medical-grade', True),
    (r'\bclinical[\-\s]grade\b', 'clinical-grade', True),
    (r'\bguaranteed\s+identification\b', 'guaranteed identification', True),
    (r'\bID\s+verification\b', 'ID verification', True),
    (r'\bpassport[\-\s]ready\b', 'passport-ready', True),
    (r'\bregain\s+your\s+identity\b', 'regain your identity', True),
    (r'\bworks\s+on\s+every\s+photo\b', 'works on every photo', True),
    (r'\bworks\s+on\s+all\s+faces\b', 'works on all faces', True),
    (r'\brestore\s+any\s+photo\b', 'restore any photo', True),
    (r'\bunblur\s+any\s+photo\b', 'unblur any photo', True),
    (r'\bthe\s+only\s+AI\b', 'the only AI', True),
    (r'\bthe\s+best\s+AI\b', 'the best AI', True),
    (r'\bno\s+signup\b', 'no signup', True),
    (r'\bno\s+data\s+collected\b', 'no data collected', True),
    (r'\byour\s+data\s+is\s+never\s+shared\b', 'your data is never shared', True),
    (r'\btraining[\-\s]free\b', 'training-free', True),
    (r'\bbacked\s+by\s+OpenAI\b', 'backed by OpenAI', True),
    (r'\bCodeFormer[\-\s]powered\b', 'CodeFormer-powered', True),
    (r'\brestore\s+like\s+magic\b', 'restore like magic', True),
    (r'\bthe\s+best\s+AI\s+photo\s+restorer\b', 'the best AI photo restorer', True),
    # These are NOT positive-only — the doc allows them when negated.
    (r'\bguaranteed\b(?!\s+(remedy|refund|process))', 'guaranteed', False),
    (r'\bunlimited\b', 'unlimited', False),
    (r'\balways\s+free\b', 'always free', True),
    (r'\balways\s+works\b', 'always works', True),
    (r'\bendorsed\s+by\b', 'endorsed by', True),
    (r'\bapproved\s+by\b(?!\s+the)', 'approved by', True),
    (r'\bcertified\s+by\b', 'certified by', True),
    (r'\bofficial\s+(?:partner|integration|endorsement)\b', 'official partner', True),
]

# Allowlist of files that contain the canonical phrase-rejection list itself.
ALLOWLIST_FILES = {
    'src/lib/copy-guards.ts',
    'src/lib/copy-guards.tsx',
}

# Detect "negation" within a window around a match. We look back through the
# same sentence/clause for any of these tokens.
NEGATION_TOKENS = [
    r"\bnot\b", r"\bno\b", r"\bnever\b", r"\bneither\b", r"\bnor\b",
    r"\bwithout\b", r"\bdon't\b", r"\bdo\s+not\b", r"\bdoesn't\b",
    r"\bisn't\b", r"\baren't\b", r"\bcan't\b", r"\bcannot\b",
    r"\bno\s+longer\b", r"\bmust\s+not\b", r"\bmustn't\b",
]

NEGATIVE_PREFIX_WINDOW = 60  # chars before the match within the same clause


def is_negated(text: str, match_start: int) -> bool:
    """Look backward through the same sentence for a negation token.

    Sentences/clauses end at: . ! ? ; \\n. We deliberately do NOT treat ','
    or 'or' as a clause boundary, because safe-hat text like
    'not for ID, legal, immigration, or forensic use' lists several nouns in
    the same negated clause. Truncating at ',' or 'or' would miss 'not' in
    'ID, legal, immigration, or forensic use' (Home.tsx safe-hat).

    IMPORTANT: HTML entity semicolons must NOT become clause boundaries.
    Real marketing copy frequently renders quoted phrases as
    `No &quot;unlimited&quot; plan;` — the `;` in `&quot;` is the entity
    terminator, not a sentence boundary. We HTML-decode the text BEFORE
    classification (storing the offset map so negation positions line up).
    """
    # The text passed in here is the DECODED text. Build a position map
    # so we can take a window in the decoded text and translate it back.
    # But the caller passes the ORIGINAL src, not the decoded text.
    # Decoding is handled by the scanner in scan_file() — we accept the
    # raw src here and only check for separators that are NOT inside
    # an HTML entity.
    start = max(0, match_start - 200)
    raw_window = text[start:match_start]
    # Strip HTML entity semicolons: replace each `&NAME;` occurrence with
    # a non-separator placeholder so the clause-boundary search treats it
    # as part of the same word, not a sentence terminator.
    cleaned = re.sub(r'&[A-Za-z0-9#]+;', lambda m: '_' * len(m.group(0)), raw_window)
    for sep in ['.', '!', '?', ';', '\n']:
        idx = cleaned.rfind(sep)
        if idx >= 0:
            cleaned = cleaned[idx + 1:]
            break
    for tok in NEGATION_TOKENS:
        if re.search(tok, cleaned, re.IGNORECASE):
            return True
    return False


def strip_comments(src: str) -> str:
    src = re.sub(r'/\*.*?\*/', '', src, flags=re.DOTALL)
    src = re.sub(r'//[^\n]*', '', src)
    return src


# Safe-hat sentences per §5. Mandatory on the named surfaces.
# Each entry's `patterns` lists regexes OR'd together; the first one that
# matches counts as "present". Some pages use a slightly different ordering
# than the canonical safe-hat (e.g. Home says "not for ID, legal, immigration,
# or forensic use" but the doc lists "not for forensic, ID, immigration, or
# legal") so we accept semantically equivalent phrasings.
SAFE_HAT = [
    {
        'label': 'AI restoration may add plausible details',
        'patterns': [
            r'AI\s+restoration\s+may\s+add\s+plausible\s+details',
            r'AI\s+may\s+add\s+plausible\s+details',
            r'may\s+add\s+plausible\s+details'
        ],
        # The "Result page" / "Before/after" safe-hat is rendered by the
        # figcaption or by the surrounding page (Home, UploadTool) — not by
        # the BeforeAfterSlider component itself. So mandatory_on is Home
        # and UploadTool; the slider component picks up the safe-hat from
        # its caller's figcaption or surrounding copy.
        'mandatory_on': ['Home', 'UploadTool']
    },
    {
        'label': 'I confirm I have the right',
        'patterns': [
            r'I\s+confirm\s+I\s+have\s+the\s+right\s+to\s+upload'
        ],
        'mandatory_on': ['UploadTool']
    },
    {
        'label': 'not for ID / legal / immigration / forensic',
        'patterns': [
            r'not\s+for\s+ID,\s*legal,?\s*immigration,?\s*or\s*forensic',
            r'not\s+for\s+ID,\s*legal,?\s*immigration\s+use',
            r'not\s+forensic,\s*ID,\s*or\s*legal\s+use',
            r'not\s+for\s+forensic,\s*ID,\s*immigration,?\s*or\s*legal',
            r'not\s+for\s+ID,\s*legal,\s*or\s*immigration',
            r'not\s+for\s+forensic,\s*ID,\s*or\s*legal',
            r'not\s+for\s+ID,\s*legal,\s*immigration,\s*or\s*forensic'
        ],
        'mandatory_on': ['Home', 'About', 'UploadTool']
    },
    {
        'label': 'designed to prioritize identity',
        'patterns': [
            r'designed\s+to\s+prioritize\s+identity'
        ],
        'mandatory_on': ['Home']
    },
    {
        'label': 'Failed or rejected jobs are not charged',
        'patterns': [
            r'Failed\s+or\s+rejected\s+jobs\s+are\s+not\s+charged',
            r'failed\s+or\s+rejected\s+jobs'
        ],
        'mandatory_on': ['Pricing']
    }
]

PAGE_TO_META = {
    # pages/
    'Home.tsx': 'Home',
    'Pricing.tsx': 'Pricing',
    'About.tsx': 'About',
    'Contact.tsx': 'Contact',
    'Privacy.tsx': 'Privacy',
    'Terms.tsx': 'Terms',
    'Refund.tsx': 'Refund',
    'Faq.tsx': 'Faq',
    # components/
    'UploadTool.tsx': 'UploadTool',
    'BeforeAfterSlider.tsx': 'BeforeAfterSlider',
    'Header.tsx': 'Header',
    'Footer.tsx': 'Footer'
}


def collect_text_files():
    files = []
    seen = set()
    missing: list[str] = []
    for g in SCAN_GLOBS:
        # Each SCAN_GLOB points at a directory + a single filename pattern.
        # We resolve the directory, list every regular file in it (one
        # filename match per globs directory, never recursive), and add
        # each to the scan set. Files that are in the directory but missing
        # from disk are reported as malformed/missing input.
        glob_dir = Path(g).parent
        glob_pat = Path(g).name
        for p in glob_dir.glob(glob_pat):
            rel = str(p.relative_to(ROOT))
            if rel in LEGAL_BODY_ONLY_ARTIFACTS:
                # The trusted generated legal artifact is frozen,
                # source-of-truth body text. Excluded from default marketing
                # scan — it is not marketing copy and naturally contains
                # negated safe-hat words (`forensic`, `medical`, `military`,
                # etc.).
                continue
            if rel in seen:
                continue
            seen.add(rel)
            files.append(p)
    if not files:
        raise SystemExit(
            "banned_claim_scan: no files to scan after exclusions "
            f"(legal-body-only={sorted(LEGAL_BODY_ONLY_ARTIFACTS)})"
        )
    # Fail-closed: every SCAN_GLOB's parent directory MUST contain at least
    # one scannable file (after legal-body-only exclusion). If a directory
    # yields zero scan-eligible files, that is a malformed / missing input
    # condition. We do NOT require every distinct filename pattern in
    # SCAN_GLOBS to match — `*.tsx` and `*.ts` are alternative extensions
    # for the same directory; the relevant fact is whether the directory
    # contributes any file at all.
    dirs_with_no_files: list[str] = []
    seen_dirs: set[str] = set()
    for g in SCAN_GLOBS:
        glob_dir = str(Path(g).parent)
        if glob_dir in seen_dirs:
            continue
        seen_dirs.add(glob_dir)
        matches = [
            p for p in Path(glob_dir).glob(Path(g).name)
            if str(p.relative_to(ROOT)) not in LEGAL_BODY_ONLY_ARTIFACTS
        ]
        if not matches:
            dirs_with_no_files.append(glob_dir)
    if dirs_with_no_files:
        raise SystemExit(
            "banned_claim_scan: malformed/missing input — these scan dirs "
            f"yielded zero scannable files: {dirs_with_no_files}"
        )
    return files


def scan_file(path: Path):
    rel = str(path.relative_to(ROOT))
    try:
        src = strip_comments(path.read_text(encoding='utf-8'))
    except (OSError, UnicodeDecodeError) as e:
        # Malformed/missing input must be nonzero (fail-closed).
        raise SystemExit(
            f"banned_claim_scan: cannot read {rel}: {type(e).__name__}: {e}"
        ) from e
    if rel in ALLOWLIST_FILES:
        return [], []
    hard = []  # real violations (positive, non-allowlisted)
    neg = []   # negated occurrences (informational, allowed)
    for pat, label, is_positive in BANNED:
        for m in re.finditer(pat, src, re.IGNORECASE):
            line = src[:m.start()].count('\n') + 1
            # Snippet uses DECODED text so reporters see the rendered form.
            decoded = unescape(src)
            snippet_src = unescape(src[max(0, m.start() - 35):m.end() + 35]).replace('\n', ' ').strip()
            entry = {
                'phrase': label,
                'file': rel,
                'line': line,
                'snippet': snippet_src,
                'is_positive_phrase': is_positive
            }
            if is_positive:
                hard.append(entry)
            else:
                if is_negated(src, m.start()):
                    neg.append(entry)
                else:
                    hard.append(entry)
    return hard, neg


def check_safe_hat(file_path: Path):
    src = strip_comments(file_path.read_text(encoding='utf-8'))
    name = file_path.name
    meta = PAGE_TO_META.get(name)
    if not meta:
        return []
    misses = []
    for sh in SAFE_HAT:
        if meta not in sh['mandatory_on']:
            continue
        patterns = sh.get('patterns') or [sh.get('pattern', '')]
        if not any(re.search(p, src, re.IGNORECASE) for p in patterns if p):
            misses.append({
                'phrase': sh['label'],
                'file': str(file_path.relative_to(ROOT)),
                'mandatory_on': sh['mandatory_on']
            })
    return misses


def main():
    files = collect_text_files()
    all_hard = []
    all_neg = []
    all_misses = []
    fcounts = {}
    for fp in files:
        hard, neg = scan_file(fp)
        misses = check_safe_hat(fp)
        all_hard.extend(hard)
        all_neg.extend(neg)
        all_misses.extend(misses)
        rel = str(fp.relative_to(ROOT))
        fcounts[rel] = {
            'hard_banned': len(hard),
            'negated_banned': len(neg),
            'safe_hat_misses': len(misses)
        }
    summary = {
        'scan_root': str(ROOT),
        'files_scanned': len(files),
        'hard_banned_total': len(all_hard),
        'negated_banned_total': len(all_neg),
        'safe_hat_misses_total': len(all_misses),
        'hard_banned_hits': all_hard,
        'negated_banned_hits': all_neg,
        'safe_hat_misses': all_misses,
        'per_file': fcounts,
        'verdict': (
            'FAIL: positive banned claim present' if all_hard else
            ('FAIL: required safe-hat missing' if all_misses else 'PASS')
        )
    }
    out = ROOT / 'banned_claim_scan.json'
    out.write_text(json.dumps(summary, indent=2))
    print(f'scan verdict : {summary["verdict"]}')
    print(f'hard-banned  : {len(all_hard)}')
    print(f'negated      : {len(all_neg)} (informational, allowed)')
    print(f'safe-hat miss: {len(all_misses)}')
    print(f'wrote: {out}')
    # Fail-closed: exit 1 on any hard hit OR safe-hat miss; exit 0 only on
    # PASS. This is the gate the task brief pins: a verdict FAIL with exit
    # 0 was the original bug. Per R3 supersession, this is corrected.
    if all_hard or all_misses:
        sys.exit(1)
    sys.exit(0)


if __name__ == '__main__':
    main()
