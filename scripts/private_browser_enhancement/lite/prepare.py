"""Public downloads only. No production credentials, clients or upload paths."""
import base64
import hashlib
import io
import json
import os
import re
import tarfile
import urllib.parse
import urllib.request
from pathlib import Path

from PIL import Image, ImageFilter, ImageOps

ROOT = Path(__file__).resolve().parent
CACHE = ROOT / '.cache'
REPO = 'Tomoali/4xNomosUni_span_multijpg-onnx'
HF = 'https://huggingface.co/' + REPO
WEIGHT = 'purephoto_nchw_256x256_fp32.onnx'
ORT = '1.20.1'
DIST = ('ort.wasm.min.js', 'ort-wasm-simd-threaded.mjs', 'ort-wasm-simd-threaded.wasm')
SPEC = {'input': [1, 3, 256, 256], 'output': [1, 3, 1024, 1024], 'type': 'float32', 'layout': 'NCHW', 'color': 'RGB', 'range': [0, 1]}


def require(ok, message):
    if not ok:
        raise ValueError(message)


def sha(data):
    return hashlib.sha256(data).hexdigest()


def save(path, value):
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_suffix(path.suffix + '.tmp')
    tmp.write_text(json.dumps(value, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    tmp.replace(path)


def get(url, limit=160 * 1024 * 1024):
    require(url.startswith('https://'), 'HTTPS required')
    request = urllib.request.Request(url, headers={'User-Agent': 'PrivatePhotoBenchmark/1.0 (local research; contact: https://restorephoto.org/)'})
    with urllib.request.urlopen(request, timeout=120) as response:
        require(response.geturl().startswith('https://'), 'insecure redirect')
        data = response.read(limit + 1)
    require(0 < len(data) <= limit, 'invalid download size')
    return data


def check_digest(data, expected):
    require(re.fullmatch('[0-9a-f]{64}', expected) and sha(data) == expected, 'SHA-256 mismatch; refusing to load')


def card_digest(card):
    # Bind the digest to this file, never to the first hash elsewhere in a card.
    hashes = set()
    lines = card.splitlines()
    for i, line in enumerate(lines):
        if WEIGHT not in line:
            continue
        block = [line]
        for following in lines[i + 1:i + 5]:
            if '.onnx' in following or following.startswith('#') or not following.strip():
                break
            block.append(following)
        hashes.update(re.findall(r'(?i)(?<![0-9a-f])[0-9a-f]{64}(?![0-9a-f])', '\n'.join(block)))
    require(len(hashes) == 1, 'missing or ambiguous model-card SHA-256 for ' + WEIGHT)
    return hashes.pop().lower()


def download_model():
    CACHE.mkdir(exist_ok=True)
    api = 'https://huggingface.co/api/models/' + REPO
    info = json.loads(get(api + '?blobs=true'))
    revision = info['sha']
    require(re.fullmatch('[0-9a-f]{40}', revision), 'invalid upstream revision')
    card_url = f'{HF}/raw/{revision}/README.md'
    card = get(card_url)
    (CACHE / 'card.md').write_bytes(card)
    entry = next(s for s in info['siblings'] if s['rfilename'] == WEIGHT)
    expected = card_digest(card.decode())
    lfs = entry['lfs']
    require(lfs['sha256'] == expected, 'card and file metadata disagree')
    url = f'{HF}/resolve/{revision}/{WEIGHT}'
    data = get(url)
    record = {'repository': HF, 'revision': revision, 'file': WEIGHT, 'url': url,
              'cardUrl': card_url, 'cardSha256': sha(card), 'cardDeclaredSha256': expected,
              'computedSha256': sha(data), 'bytes': len(data), 'lfsBytes': lfs['size'],
              'lfsSha256': lfs['sha256'], 'cardLicenseField': (info.get('cardData') or {}).get('license'),
              'converterRepositoryOwner': 'Tomoali', 'spec': SPEC}
    save(CACHE / 'model.json', record)
    check_digest(data, expected)
    require(len(data) == lfs['size'], 'weight byte count mismatch')
    (CACHE / WEIGHT).write_bytes(data)
    template = {'cardSha256': sha(card), 'weightSha256': expected, 'originalAuthor': '',
                'originalSource': '', 'originalLicense': '', 'originalLicenseSource': '',
                'conversionCredit': '', 'conversionLicense': '', 'conversionLicenseSource': '',
                'specEvidence': '', 'specConfirmed': False, 'privateEvaluationPermitted': False}
    save(CACHE / 'review-template.json', template)


def verified_model():
    record = json.loads((CACHE / 'model.json').read_text())
    card = (CACHE / 'card.md').read_bytes()
    check_digest(card, record['cardSha256'])
    expected = card_digest(card.decode())
    require(record['file'] == WEIGHT and record['repository'] == HF and record['spec'] == SPEC, 'unexpected model or tensor contract')
    require(expected == record['cardDeclaredSha256'] == record['lfsSha256'] == record['computedSha256'], 'digest metadata mismatch')
    data = (CACHE / WEIGHT).read_bytes()
    check_digest(data, expected)
    require(len(data) == record['bytes'] == record['lfsBytes'], 'weight size mismatch')
    review = json.loads((ROOT / 'review.json').read_text())
    require(review['cardSha256'] == sha(card) and review['weightSha256'] == expected, 'review does not match this revision')
    for key in ('originalAuthor', 'originalLicense', 'conversionCredit', 'conversionLicense', 'specEvidence'):
        require(isinstance(review[key], str) and review[key].strip() and review[key].strip().lower() not in ('unknown', 'tbd', '未核实'), 'missing review: ' + key)
    for key in ('originalSource', 'originalLicenseSource', 'conversionLicenseSource'):
        require(review[key].startswith('https://'), 'missing source: ' + key)
    require(review['specConfirmed'] is True and review['privateEvaluationPermitted'] is True, 'review not approved')
    return data, dict(record, review=review)


def runtime():
    meta = json.loads(get('https://registry.npmjs.org/onnxruntime-web/' + ORT))
    dist = meta['dist']
    require(meta['version'] == ORT and dist['tarball'] == f'https://registry.npmjs.org/onnxruntime-web/-/onnxruntime-web-{ORT}.tgz', 'unexpected runtime package')
    archive = get(dist['tarball'])
    integrity = 'sha512-' + base64.b64encode(hashlib.sha512(archive).digest()).decode()
    require(integrity == dist['integrity'], 'runtime package integrity mismatch')
    hashes = {}
    with tarfile.open(fileobj=io.BytesIO(archive), mode='r:gz') as tar:
        for name in DIST:
            content = tar.extractfile('package/dist/' + name).read()
            (CACHE / name).write_bytes(content)
            hashes[name] = sha(content)
    save(CACHE / 'runtime.json', {'version': ORT, 'integrity': integrity, 'files': hashes})


def public_domain(metadata):
    license_name = metadata.get('LicenseShortName', {}).get('value', '').strip().lower()
    copyrighted = metadata.get('Copyrighted', {}).get('value', '').strip().lower()
    require(license_name in ('public domain', 'pd', 'public domain mark') and copyrighted == 'false', 'no explicit public-domain declaration')


def download_sources():
    manifest = json.loads((ROOT / 'sources.json').read_text())
    for key, item in manifest['archives'].items():
        query = urllib.parse.urlencode({'action': 'query', 'format': 'json', 'formatversion': 2,
            'titles': item['title'], 'prop': 'imageinfo', 'iiprop': 'url|sha1|timestamp|extmetadata|mime', 'redirects': 1})
        api = 'https://commons.wikimedia.org/w/api.php?' + query
        page = json.loads(get(api))['query']['pages'][0]
        info = page['imageinfo'][0]
        public_domain(info['extmetadata'])
        require(info['url'].startswith('https://upload.wikimedia.org/wikipedia/commons/') and info['mime'] == 'image/jpeg', 'unexpected archive location or media type')
        raw = get(info['url'])
        require(hashlib.sha1(raw).hexdigest() == info['sha1'], 'Commons SHA-1 mismatch')
        (CACHE / (key + '.jpg')).write_bytes(raw)
        save(CACHE / (key + '.json'), {'manifest': item, 'api': api, 'canonicalTitle': page['title'], 'pageId': page['pageid'], 'imageinfo': info, 'sha256': sha(raw)})


def inputs(directory):
    manifest = json.loads((ROOT / 'sources.json').read_text())
    require([c['id'] for c in manifest['cases']] == ['single', 'group', 'blur-jpeg'], 'incomplete case list')
    directory.mkdir(parents=True, exist_ok=True)
    for key, item in manifest['archives'].items():
        require(key in ('portrait', 'group') and item['basis'] and item['source'].startswith('https://commons.wikimedia.org/wiki/File:'), 'invalid provenance')
        record = json.loads((CACHE / (key + '.json')).read_text())
        require(record['manifest'] == item, 'source declaration changed; prepare again')
        info = record['imageinfo']
        public_domain(info['extmetadata'])
        raw = (CACHE / (key + '.jpg')).read_bytes()
        check_digest(raw, record['sha256'])
        require(hashlib.sha1(raw).hexdigest() == info['sha1'], 'source hash mismatch')
        (directory / (key + '-original.jpg')).write_bytes(raw)
        save(directory / (key + '-source.json'), record)
    for case in manifest['cases']:
        with Image.open(directory / (case['archive'] + '-original.jpg')) as original:
            image = ImageOps.exif_transpose(original).convert('RGB')
            scale = case['longEdge'] / max(image.size)
            image = image.resize(tuple(round(n * scale) for n in image.size), Image.Resampling.LANCZOS)
            if case['blurRadius']:
                image = image.filter(ImageFilter.GaussianBlur(case['blurRadius']))
            options = {k: case[k] for k in ('quality', 'subsampling', 'progressive', 'optimize') if k in case}
            name = case['id'] + ('.jpg' if options else '.png')
            image.save(directory / name, case['format'], **options)
            case.update(file=name, size=list(image.size), sha256=sha((directory / name).read_bytes()))
    save(directory / 'manifest.json', manifest)
    return manifest['cases']


if __name__ == '__main__':
    CACHE.mkdir(exist_ok=True)
    failures = {}
    for step in (download_model, runtime, download_sources):
        try:
            step()
        except Exception as exc:
            failures[step.__name__] = f'{type(exc).__name__}: {exc}'
            print(step.__name__, failures[step.__name__])
    save(CACHE / 'preparation.json', {'failures': failures})
    if failures:
        raise SystemExit(1)
    print('Downloads verified. Review .cache/card.md and complete review.json before inference.')
