"""Rebuild private comparison sheets and statistics from stored raw evidence."""
import argparse
import csv
import hashlib
import io
import json
import math
import statistics
import sys
from collections import defaultdict
from pathlib import Path

from PIL import Image, ImageDraw

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent / 'lite'))
from prepare import check_digest, public_domain, require, save, sha

SEED = 'whole-photo-comparison-v1-20260820'
AXES = ('similarity', 'falseDetail', 'qualityGain', 'seams')
FIELDS = ('panel', 'slot', 'reviewer', *AXES, 'comment')
KINDS = {'desktop': '桌面 Chromium（无头宿主）', 'emulated': '移动视口模拟（桌面宿主）', 'phone': '真实 Android 手机（操作者确认）'}
NA = '未测'


def load(path):
    return json.loads(path.read_text(encoding='utf-8'))


def checked_file(folder, name, digest):
    require(name and Path(name).name == name, 'invalid artifact name')
    path = folder / name
    require(not path.is_symlink() and path.is_file(), 'missing or linked artifact: ' + name)
    data = path.read_bytes()
    check_digest(data, digest)
    return data


def evidence(directory, record):
    cases = {case['sha256']: case for case in record['cases']}
    require(len(cases) == len(record['cases']), 'duplicate input digest')
    if cases:
        folder = directory / 'inputs'
        manifest = load(folder / 'manifest.json')
        require(manifest['cases'] == record['cases'], 'input manifest mismatch')
        require([c['id'] for c in record['cases']] == ['single', 'group', 'blur-jpeg'], 'wrong cohort')
        for key in ('portrait', 'group'):
            source = load(folder / (key + '-source.json'))
            require(source['manifest'] == manifest['archives'][key], 'source declaration mismatch')
            public_domain(source['imageinfo']['extmetadata'])
            original = checked_file(folder, key + '-original.jpg', source['sha256'])
            require(hashlib.sha1(original).hexdigest() == source['imageinfo']['sha1'], 'archive hash mismatch')
        for digest, case in cases.items():
            source = checked_file(folder, case['file'], digest)
            with Image.open(io.BytesIO(source)) as image:
                image.load()
                require(list(image.size) == case['size'], 'input size mismatch')
    approved = {e['id']: e for e in record['decisions'] if e['enabled'] and not e.get('unavailable')}
    seen = {}
    for row in record['attempts']:
        digest, method, phase = row['inputSha256'], row['candidate'], row['phase']
        case = cases[digest]
        require(row['case'] == case['id'] and method in record['methods'], 'unmatched attempt')
        require(phase in ('first', 'warm') and row['status'] in ('running', 'failed', 'success'), 'invalid attempt')
        require(method == 'ordinary' or method in approved, 'unapproved result')
        require(row['modelBytes'] == (0 if method == 'ordinary' else approved[method]['bytes']), 'weight size mismatch')
        key = (digest, method, phase)
        require(key not in seen, 'duplicate attempt')
        if phase == 'warm':
            require(seen.get((digest, method, 'first')) == 'success', 'warm without successful first')
        seen[key] = row['status']
        if row['status'] != 'success':
            continue
        data = checked_file(directory, row['file'], row['sha256'])
        expected = [n * 4 for n in case['size']]
        require(row['input'] == case['size'] and row['output'] == expected, 'output dimensions disagree')
        require(len(data) == row['bytes'] and row['written'] == math.prod(expected), 'incomplete output')
        require(math.isfinite(row['wholeMs']) and row['wholeMs'] > 0, 'invalid elapsed time')
        with Image.open(io.BytesIO(data)) as image:
            image.load()
            require(image.format == 'PNG' and list(image.size) == expected, 'not an original-size PNG')
            require(image.convert('RGBA').getchannel('A').getextrema() == (255, 255), 'unwritten pixels')
    return cases


def statistics_for(rows):
    good = [row for row in rows if row['status'] == 'success']
    bad = [row for row in rows if row['status'] == 'failed']
    total = len(good) + len(bad)
    def median(key):
        values = [row[key] for row in good if row.get(key) is not None]
        return statistics.median(values) if values else None
    return {'success': len(good), 'failed': len(bad), 'denominator': total,
            'running': len(rows) - total, 'failureRate': len(bad) / total if total else None,
            'successRate': len(good) / total if total else None,
            'medianWholeMs': median('wholeMs'), 'medianHeapBefore': median('jsHeapBytesBefore'),
            'medianHeapAfter': median('jsHeapBytesAfter'), 'errors': [row.get('error') for row in bad]}


def order_key(digest, method):
    return sha((SEED + ':' + digest + ':' + method).encode())


def blind(directory, record, cases):
    # Preselect first outputs before looking at visual quality; never mix devices.
    groups = defaultdict(list)
    for row in record['attempts']:
        if row['status'] == 'success' and row['phase'] == 'first':
            groups[row['inputSha256']].append(row)
    mapping = {}
    panels = []
    for digest, rows in sorted(groups.items()):
        if len(rows) < 2 or not any(r['candidate'] == 'ordinary' for r in rows):
            continue
        rows.sort(key=lambda r: order_key(digest, r['candidate']))
        panel = 'P' + sha((SEED + digest + ''.join(r['sha256'] for r in rows)).encode())[:12]
        slots = {f'V{i + 1:02d}': {'method': r['candidate'], 'file': r['file'], 'sha256': r['sha256']} for i, r in enumerate(rows)}
        mapping[panel] = {'inputSha256': digest, 'slots': slots}
        panels.append((panel, cases[digest], slots))
    private = directory / 'private'
    keyfile = private / 'mapping.json'
    key = {'seed': SEED, 'phase': 'first', 'panels': mapping}
    if keyfile.exists():
        require(load(keyfile) == key, 'mapping changed; preserve prior ratings and use a fresh run')
    save(keyfile, key)
    if not panels:
        return mapping
    folder = directory / 'blind'
    folder.mkdir(exist_ok=True)
    with (folder / 'blank.csv').open('w', newline='', encoding='utf-8') as stream:
        writer = csv.DictWriter(stream, fieldnames=FIELDS)
        writer.writeheader()
        for panel, case, slots in panels:
            w, h = (n * 4 for n in case['size'])
            # Full-resolution panels, no thumbnail resampling or image annotations.
            sheet = Image.new('RGB', (w * (1 + len(slots)), h + 36), '#191919')
            draw = ImageDraw.Draw(sheet)
            with Image.open(directory / 'inputs' / case['file']) as source:
                sheet.paste(source.convert('RGB'), ((w - source.width) // 2, 36 + (h - source.height) // 2))
            draw.text((12, 10), panel + ' / INPUT (1:1)', fill='white')
            for column, (slot, item) in enumerate(slots.items(), 1):
                with Image.open(directory / item['file']) as output:
                    sheet.paste(output.convert('RGB'), (column * w, 36))
                draw.text((column * w + 12, 10), slot, fill='white')
                writer.writerow({'panel': panel, 'slot': slot})
            sheet.save(folder / (panel + '.png'), format='PNG')
    return mapping


def ratings(directory, mapping):
    path = directory / 'ratings.csv'
    grouped = defaultdict(lambda: defaultdict(list))
    seen = set()
    if path.exists():
        with path.open(newline='', encoding='utf-8-sig') as stream:
            reader = csv.DictReader(stream)
            require(tuple(reader.fieldnames or ()) == FIELDS, 'invalid rating header')
            for row in reader:
                require(None not in row and None not in row.values(), 'malformed rating')
                panel, slot = row['panel'], row['slot']
                require(panel in mapping and slot in mapping[panel]['slots'], 'unknown blind slot')
                if not any(row[a].strip() for a in AXES):
                    continue
                reviewer = row['reviewer'].strip()
                key = (reviewer, panel, slot)
                require(reviewer and key not in seen, 'missing reviewer or duplicate rating')
                seen.add(key)
                method = mapping[panel]['slots'][slot]['method']
                for axis in AXES:
                    raw = row[axis].strip()
                    if raw:
                        require(raw in ('1', '2', '3', '4', '5'), 'rating must be 1–5 or blank')
                        grouped[method][axis].append(int(raw))
    methods = sorted({slot['method'] for panel in mapping.values() for slot in panel['slots'].values()})
    return {method: {axis: {'n': len(values), 'mean': statistics.mean(values) if values else None}
                     for axis in AXES for values in [grouped[method][axis]]} for method in methods}


def fmt(value):
    if value is None:
        return NA
    if isinstance(value, float):
        return f'{value:.2f}'
    return str(value).replace('|', '/').replace('\n', ' ')


def generate(directory):
    record = load(directory / 'run.json')
    check_digest((directory / 'registry.json').read_bytes(), record['sources']['candidates.json'])
    cases = evidence(directory, record)
    mapping = blind(directory, record, cases)
    scores = ratings(directory, mapping)
    kind = record['device']['kind']
    require(kind in KINDS, 'unknown device class')
    summary = {'run': record['startedUtc'], 'status': record['status'], 'device': record['device'],
               'browser': record.get('browser'), 'statistics': [], 'scores': scores, 'panels': len(mapping)}
    lines = ['# 私有整照对照 · ' + record['startedUtc'], '', '运行状态：' + record['status'],
             '仅整照超分与普通插值，不是人脸修复。没有相同输入摘要且来源和授权均可核验的现有修复输出，未纳入站点示例或合成图。',
             '单人和模糊压缩组来自同一档案，非独立样本。无身份真值，不根据放大倍率推断画质或身份保真。', '',
             '## 候选准入（registry.json 快照）', '']
    for item in record['decisions']:
        reason = item.get('reason') or item.get('unavailable') or '已准入，见运行明细'
        lines.append(f"- {item['id']}：{fmt(reason)}；权重字节 {fmt(item.get('bytes'))}")
    for error in record['errors']:
        lines.append('- 运行障碍：' + fmt(error))
    lines += ['', '## 输入及来源', '']
    for digest, case in cases.items():
        provenance = load(directory / 'inputs' / (case['archive'] + '-source.json'))
        lines.append(f"- {case['id']}：[输入](inputs/{case['file']}) `{digest}`，{case['size']}；[档案]({provenance['manifest']['source']})；[来源证据](inputs/{case['archive']}-source.json)。")
    if not cases:
        lines.append('未取得完整、已核验的公共领域输入。')
    lines += ['', '首次：新上下文，含本地权重读取、摘要和会话初始化；暖次：复用同一内存会话，不代表硬盘或公网缓存。两者含本地输入读取、解码、整图处理及 PNG 编码，不含脚本加载、浏览器启动、写盘和结果核验。',
              '每图每方案各阶段至多一次。耗时及 JS 堆为该阶段成功样本中位数；分母为成功加失败，跳过、未准入和中断中的记录不计入。JS 堆不是总内存，进程及 WASM 峰值未测。', '']
    for device, title in KINDS.items():
        lines += ['## ' + title, '']
        if device != kind or not record.get('browser'):
            lines += [NA, '']
            continue
        lines += ['设备：' + fmt(json.dumps(record['device'], ensure_ascii=False)),
                  '浏览器：' + fmt(json.dumps(record['browser'], ensure_ascii=False)), '',
                  '|方案|阶段|模型 B|整图 ms|成功/分母|失败/分母|失败率|进行中|JS 堆前/后 B|',
                  '|---|---|---:|---:|---:|---:|---:|---:|---|']
        for method in record['methods']:
            for phase in ('first', 'warm'):
                rows = [row for row in record['attempts'] if row['candidate'] == method and row['phase'] == phase]
                stats = statistics_for(rows)
                size = rows[0]['modelBytes'] if rows else None
                summary['statistics'].append(dict(stats, candidate=method, phase=phase, modelBytes=size))
                total = stats['denominator']
                rate = f"{stats['failureRate']:.1%}" if total else NA
                lines.append(f"|{method}|{phase}|{fmt(size)}|{fmt(stats['medianWholeMs'])}|{stats['success']}/{total}|{stats['failed']}/{total}|{rate}|{stats['running']}|{fmt(stats['medianHeapBefore'])}/{fmt(stats['medianHeapAfter'])}|")
        lines.append('')
    lines += ['## 逐次原始证据', '', '[运行记录](run.json)；输入以 SHA-256 关联，输出为浏览器原始 PNG，无二次美化。', '']
    for row in record['attempts']:
        label = f"- {row['case']} / {row['candidate']} / {row['phase']}："
        if row['status'] == 'success':
            label += f"[原图输出]({row['file']}) `{row['sha256']}`，{row['output']}，{fmt(row['wholeMs'])} ms"
        else:
            label += fmt(row.get('error', '中断或进行中，未计入分母'))
        lines.append(label)
    lines += ['', '## 匿名盲评', '', f'有效对照面板：{len(mapping)}。只用同一设备、同一输入的首次成功输出，必须含普通缩放。',
              '1–5 分，脸部相似度及画质增益越高越好，假细节及拼接伪影越低越好；均值后为该项有效评分数。几何自检不能证明无视觉拼缝。', '',
              '|方案|脸部相似度|假细节|画质增益|拼接伪影|', '|---|---|---|---|---|']
    for method, axes in scores.items():
        values = [f"{fmt(axes[a]['mean'])} (n={axes[a]['n']})" for a in AXES]
        lines.append('|' + '|'.join([method, *values]) + '|')
    if not any(item['n'] for group in scores.values() for item in group.values()):
        lines += ['', '实际盲评未测；没有质量排名或胜出结论。']
    save(directory / 'summary.json', summary)
    (directory / 'report.md').write_text('\n'.join(lines) + '\n', encoding='utf-8')
    return summary


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('run', nargs='+', help='one or more directory names under comparison/runs')
    args = parser.parse_args()
    for name in args.run:
        require(Path(name).name == name and name not in ('.', '..'), 'expected local run name')
        folder = HERE / 'runs' / name
        require(not folder.is_symlink(), 'linked run directory')
        result = generate(folder)
        print(name, result['status'], 'panels:', result['panels'])
