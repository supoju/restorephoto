#!/usr/bin/env python3
"""Import a reviewed archive portrait without fetching or processing a job.

Python 3 + Pillow (scripts/requirements-ci.txt). Usage:
  python scripts/import-archive-face-portrait.py --materials DIR --check
  python scripts/import-archive-face-portrait.py --materials DIR

The private, version-controlled assets/archive-face-portrait/provenance.json
is the approval boundary. Fill its existing fields only after external review;
set status to verified, sourceType to archive-original, both negative flags
false, and all review confirmations true. Dates are YYYY-MM-DD. Record the
actual credit line in attribution even when credit is optional. Never store
credentials, signed URLs or customer data. Each file entry pins one distinct
plain filename inside DIR and its lowercase SHA-256. Keep DIR outside public.

Supply the original archive bytes, actual Face input (byte-identical original
or a lossless pixel-identical encoding), and unedited output. No benchmark
resizes, blur, crops, synthetic sources or whole-photo outputs are accepted.
Supply three independently reviewed, redacted UTF-8 JSON evidence extracts:

archiveEvidence: schemaVersion=1, archive (exact private archive object),
  originalSha256, catalogExcerpt, rightsExcerpt, editingExcerpt, displayExcerpt.
  Excerpts are the relevant source text from the institutional record/terms.
faceReceipt: schemaVersion=1, kind=face, model=fal-ai/codeformer,
  status=succeeded, execution=actual, runId, inputSha256, outputSha256,
  parameters={fidelity, upscale_factor, face_upscale, seed}.
zeroCostReceipt: schemaVersion=1, kind=settled-usage, status=final,
  runId, inputSha256, outputSha256, currency=USD, providerBilled=0,
  customerCharged=0, creditsConsumed=0, issuer, receiptReference,
  settlementExcerpt (source text documenting actual zero usage charges).

The extracts must come from the archive and execution/accounting records,
not price estimates, trial eligibility or a manually invented receipt.
Offline checks bind reviewed evidence to bytes; they cannot authenticate an
issuer, establish rights or replace visual review. Only a trusted reviewer
may approve the private pins. --check performs all validation without writes.
"""
import argparse
import hashlib
import io
import json
import os
import re
import tempfile
import warnings
from datetime import date
from decimal import Decimal
from pathlib import Path
from urllib.parse import urlsplit

from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parents[1]
PRIVATE = ROOT / 'assets/archive-face-portrait/provenance.json'
PUBLIC = ROOT / 'apps/web/public'
BASE = '/assets/examples/archive-face-portrait/'
OUT = PUBLIC / BASE.strip('/')
MAX_BYTES = 20_000_000
MAX_JSON = 512_000
MAX_PIXELS = 32_000_000
ROLES = ('archiveOriginal', 'faceInput', 'faceOutput', 'archiveEvidence',
         'faceReceipt', 'zeroCostReceipt')
ARCHIVE_FIELDS = ('institution catalogId workTitle creator workDate itemUrl '
                  'digitalImageUrl sourceType synthetic artificiallyDegraded '
                  'rightsStatement rightsUrl publicDomainBasis editingBasis '
                  'publicDisplayBasis attributionRequirement attribution verifiedOn')
CONFIRMATIONS = ('archiveIdentityConfirmed rightsConfirmed editingPermitted '
                 'publicDisplayPermitted originalUnaltered samePortraitAndFraming '
                 'actualFaceRunConfirmed zeroCostConfirmed publicCreditApproved')
# Known synthetic input and whole-photo result in the home-refresh audit.
EXCLUDED = {
    '595ac741862c19f3e438a226c3d309b71de091d9e72995c75b5e9bbe6aea5a19',
    'fc38b204788801889a2ac23670dbf7e2b0204ed33ff0d1e5bd8fa88824567e8c',
}


def require(condition, reason):
    if not condition:
        raise ValueError(reason)


def unique_object(pairs):
    result = {}
    for key, value in pairs:
        require(key not in result, 'duplicate JSON key')
        result[key] = value
    return result


def invalid_number(_):
    raise ValueError('invalid JSON number')


def document(raw):
    require(0 < len(raw) <= MAX_JSON, 'invalid evidence size')
    obj = json.loads(raw.decode('utf-8'), object_pairs_hook=unique_object,
                     parse_float=Decimal, parse_constant=invalid_number)
    require(type(obj) is dict and type(obj.get('schemaVersion')) is int
            and obj['schemaVersion'] == 1, 'expected schemaVersion 1')
    return obj


def fields(obj, names, label):
    require(type(obj) is dict and set(obj) == set(names.split()),
            'missing or unexpected fields: ' + label)


def text(value, label, minimum=2):
    require(type(value) is str and minimum <= len(value) <= 12000
            and value == value.strip() and any(c.isalnum() for c in value)
            and value.casefold() not in {'unknown', 'unverified', 'pending', 'tbd',
                                         'todo', 'none', 'null', 'n/a', '未核实', '待核实'},
            'missing or invalid evidence: ' + label)
    return value


def checked_date(value):
    day = date.fromisoformat(text(value, 'date'))
    require(day.isoformat() == value and day <= date.today(), 'invalid review date')
    return day


def public_url(value):
    # Canonical, unsigned URLs only. No query, userinfo or fragment.
    require(re.fullmatch(r'https://[A-Za-z0-9.-]+/[A-Za-z0-9._~:/%()+,;=-]+', value),
            'expected canonical HTTPS source URL')
    host = urlsplit(value).hostname
    require(host and '.' in host and not host.endswith(('.invalid', '.local', '.localhost'))
            and all(re.fullmatch(r'[a-z0-9](?:[a-z0-9-]*[a-z0-9])?', part)
                    for part in host.split('.')), 'invalid source host')
    require(not re.search(r'(?i)(token|signature|credential|api[_-]?key|bearer|session)[=:/_-]', value),
            'sensitive source URL')


def review_record(record):
    fields(record, 'schemaVersion status archive files review', 'provenance')
    require(record['status'] == 'verified', 'private provenance is not verified')
    archive = record['archive']
    fields(archive, ARCHIVE_FIELDS, 'archive')
    require(archive['sourceType'] == 'archive-original'
            and archive['synthetic'] is False and archive['artificiallyDegraded'] is False,
            'only unaltered archive originals are allowed')
    for key, value in archive.items():
        if key not in ('synthetic', 'artificiallyDegraded'):
            text(value, key, 1 if key == 'catalogId' else 2)
    for key in ('itemUrl', 'digitalImageUrl', 'rightsUrl'):
        public_url(archive[key])
    require(archive['itemUrl'] != archive['digitalImageUrl'], 'missing distinct catalog record')
    for key in ('rightsStatement', 'publicDomainBasis', 'editingBasis', 'publicDisplayBasis'):
        text(archive[key], key, 12)
    credit = archive['attribution']
    require(len(credit) <= 500 and credit.isprintable()
            and not re.search(r'(?i)(@|https?://|[<>]|bearer|token|password|api[_-]?key|account[_ -]?id|request[_ -]?id|[a-f0-9]{32,})', credit),
            'credit must be approved public plain text')
    review = record['review']
    fields(review, CONFIRMATIONS + ' reviewedOn', 'review')
    for key in CONFIRMATIONS.split():
        require(review[key] is True, 'missing review: ' + key)
    require(checked_date(review['reviewedOn']) >= checked_date(archive['verifiedOn']),
            'review predates rights verification')
    fields(record['files'], ' '.join(ROLES), 'files')


def sha(raw):
    return hashlib.sha256(raw).hexdigest()


def materials(directory, pins):
    directory = directory.resolve(strict=True)
    require(directory.is_dir() and PUBLIC.resolve() not in (directory, *directory.parents),
            'provide a private local materials directory')
    blobs = {}
    names = set()
    for role in ROLES:
        pin = pins[role]
        fields(pin, 'file sha256', role)
        name = text(pin['file'], role)
        require(re.fullmatch(r'[A-Za-z0-9][A-Za-z0-9._-]{0,180}', name)
                and name.casefold() not in names, 'expected distinct local filenames')
        names.add(name.casefold())
        path = directory / name
        require(not path.is_symlink() and path.is_file(), 'missing local file: ' + role)
        limit = MAX_BYTES if role in ROLES[:3] else MAX_JSON
        with path.open('rb') as stream:
            raw = stream.read(limit + 1)
        require(0 < len(raw) <= limit, 'invalid file size: ' + role)
        digest = sha(raw)
        require(digest == pin['sha256'] and digest not in EXCLUDED,
                'unapproved SHA-256: ' + role)
        blobs[role] = raw
    return blobs


def check_evidence(archive, blobs):
    source = document(blobs['archiveEvidence'])
    fields(source, 'schemaVersion archive originalSha256 catalogExcerpt rightsExcerpt '
           'editingExcerpt displayExcerpt', 'archive evidence')
    require(source['archive'] == archive and source['archive']['synthetic'] is False
            and source['archive']['artificiallyDegraded'] is False
            and source['originalSha256'] == sha(blobs['archiveOriginal']),
            'archive evidence does not identify this original')
    for key in ('catalogExcerpt', 'rightsExcerpt', 'editingExcerpt', 'displayExcerpt'):
        text(source[key], key, 16)

    run = document(blobs['faceReceipt'])
    fields(run, 'schemaVersion kind model status execution runId inputSha256 '
           'outputSha256 parameters', 'Face receipt')
    require(run['kind'] == 'face' and run['model'] == 'fal-ai/codeformer'
            and run['status'] == 'succeeded' and run['execution'] == 'actual',
            'expected completed actual Face processing')
    run_id = text(run['runId'], 'run ID', 6)
    require(not run_id.lower().startswith(('mock', 'test', 'demo', 'fake')),
            'simulated execution is not evidence')
    require(run['inputSha256'] == sha(blobs['faceInput'])
            and run['outputSha256'] == sha(blobs['faceOutput'])
            and run['inputSha256'] != run['outputSha256'], 'incorrect Face pair')
    params = run['parameters']
    fields(params, 'fidelity upscale_factor face_upscale seed', 'Face parameters')
    require(type(params['fidelity']) in (int, Decimal) and 0 <= params['fidelity'] <= 1
            and type(params['upscale_factor']) is int and params['upscale_factor'] in (1, 2)
            and type(params['face_upscale']) is bool
            and type(params['seed']) is int and 0 <= params['seed'] <= 9007199254740991,
            'unsupported Face parameters')

    cost = document(blobs['zeroCostReceipt'])
    fields(cost, 'schemaVersion kind status runId inputSha256 outputSha256 currency '
           'providerBilled customerCharged creditsConsumed issuer receiptReference '
           'settlementExcerpt', 'zero-cost receipt')
    require(cost['kind'] == 'settled-usage' and cost['status'] == 'final'
            and cost['currency'] == 'USD' and all(cost[k] == run[k] for k in
            ('runId', 'inputSha256', 'outputSha256')), 'unrelated or unsettled usage')
    for key in ('providerBilled', 'customerCharged', 'creditsConsumed'):
        require(type(cost[key]) in (int, Decimal) and cost[key] == 0,
                'zero cost and zero credit consumption required')
    text(cost['issuer'], 'settlement issuer')
    reference = text(cost['receiptReference'], 'settlement reference', 4)
    require(reference != run_id, 'independent settlement reference required')
    text(cost['settlementExcerpt'], 'settlement evidence', 24)
    return params['upscale_factor']


def decode(raw):
    formats = ('JPEG', 'PNG', 'WEBP')
    with warnings.catch_warnings():
        warnings.simplefilter('error', Image.DecompressionBombWarning)
        with Image.open(io.BytesIO(raw), formats=formats) as image:
            require(image.width * image.height <= MAX_PIXELS and min(image.size) >= 32,
                    'invalid image dimensions')
            require(getattr(image, 'n_frames', 1) == 1, 'animated images are not supported')
            image.verify()
        with Image.open(io.BytesIO(raw), formats=formats) as image:
            image.load()
            require(image.mode in ('L', 'RGB', 'RGBA') and 'transparency' not in image.info,
                    'expected opaque grayscale or RGB portrait')
            if image.mode == 'RGBA':
                require(image.getchannel('A').getextrema() == (255, 255), 'transparent portrait')
            return ImageOps.exif_transpose(image).convert('RGB')


def encode(image):
    # Rebuild solely from visible pixels: no source EXIF, comments or private chunks.
    clean = Image.frombytes('RGB', image.size, image.tobytes())
    stream = io.BytesIO()
    clean.save(stream, format='PNG')
    raw = stream.getvalue()
    require(len(raw) <= MAX_BYTES, 'lossless public image exceeds upload limit')
    require(decode(raw).tobytes() == clean.tobytes(), 'public encoding mismatch')
    return raw


def prepare(directory):
    record = document(PRIVATE.read_bytes())
    review_record(record)
    blobs = materials(directory, record['files'])
    factor = check_evidence(record['archive'], blobs)
    original = decode(blobs['archiveOriginal'])
    before = decode(blobs['faceInput'])
    require(original.size == before.size and original.tobytes() == before.tobytes(),
            'Face input is not the original portrait pixels')
    del original
    after = decode(blobs['faceOutput'])
    require(after.size == tuple(n * factor for n in before.size),
            'Face output geometry does not match the recorded scale')
    require(after.size != before.size or after.tobytes() != before.tobytes(),
            'unchanged image cannot demonstrate a result')
    images = {}
    # Native resolutions, identical framing and aspect ratio, no display retouching.
    manifest = {
        'schemaVersion': 1, 'available': True,
        'width': before.width, 'height': before.height,
        'sourceUrl': record['archive']['itemUrl'],
        'attribution': record['archive']['attribution'],
    }
    for side, image in (('before', before), ('after', after)):
        raw = encode(image)
        digest = sha(raw)
        name = f'{side}-{digest}.png'
        images[name] = raw
        manifest[side] = BASE + name
        manifest[side + 'Sha256'] = digest
    return images, (json.dumps(manifest, indent=2, ensure_ascii=False) + '\n').encode('utf-8')


def atomic_write(path, raw):
    temporary = None
    try:
        with tempfile.NamedTemporaryFile(dir=path.parent, delete=False) as stream:
            temporary = Path(stream.name)
            stream.write(raw)
            stream.flush()
            os.fsync(stream.fileno())
        temporary.chmod(0o644)
        temporary.replace(path)
    finally:
        if temporary is not None:
            temporary.unlink(missing_ok=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument('--materials', type=Path, required=True)
    parser.add_argument('--check', action='store_true', help='validate without publishing files')
    args = parser.parse_args()
    images, manifest = prepare(args.materials)
    if args.check:
        return
    require(OUT.resolve() == OUT, 'refusing redirected public directory')
    OUT.mkdir(parents=True, exist_ok=True)
    # Content-addressed files keep any previous manifest consistent until the last replace.
    for name, raw in images.items():
        atomic_write(OUT / name, raw)
    atomic_write(OUT / 'manifest.json', manifest)


if __name__ == '__main__':
    try:
        main()
    except (ValueError, OSError, SyntaxError, Image.DecompressionBombError,
            Image.DecompressionBombWarning) as exc:
        raise SystemExit(f'Archive portrait import refused: {exc}') from exc
