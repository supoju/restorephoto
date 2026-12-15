import csv
import json
import subprocess
import tempfile
import unittest
from pathlib import Path

from PIL import Image

from report import AXES, FIELDS, HERE, blind, ratings, statistics_for


class ComparisonTests(unittest.TestCase):
    def test_reject_unknown_and_disabled(self):
        gate = ['node', str(HERE / 'gate.mjs')]
        entries = json.loads(subprocess.check_output(gate + ['list']))
        for key in ['unknown', *[item['id'] for item in entries if not item['enabled']]]:
            result = subprocess.run(gate + ['verify', key], capture_output=True)
            self.assertNotEqual(result.returncode, 0)
            self.assertIn(b'Model blocked', result.stderr)
            self.assertEqual(result.stdout, b'')

    def test_denominator(self):
        stats = statistics_for([{'status': 'success', 'wholeMs': 42}, {'status': 'failed', 'error': 'OOM'}, {'status': 'running'}])
        self.assertEqual(stats['denominator'], 2)
        self.assertEqual(stats['failureRate'], .5)
        self.assertEqual(stats['medianWholeMs'], 42)
        self.assertEqual(stats['errors'], ['OOM'])
        self.assertIsNone(stats['medianHeapAfter'])
        self.assertIsNone(statistics_for([])['failureRate'])

    def test_anonymous_and_unrated(self):
        # Temporary solid colors exercise layout only; never write benchmark evidence.
        with tempfile.TemporaryDirectory() as tmp:
            directory = Path(tmp)
            (directory / 'inputs').mkdir()
            Image.new('RGB', (8, 7)).save(directory / 'inputs' / 'source.png')
            cases = {'digest': {'file': 'source.png', 'size': [8, 7]}}
            rows = []
            for i, method in enumerate(('ordinary', 'private-method')):
                name = method + '.png'
                Image.new('RGB', (32, 28), (i * 100, 0, 0)).save(directory / name)
                rows.append({'candidate': method, 'file': name, 'inputSha256': 'digest', 'sha256': str(i), 'phase': 'first', 'status': 'success'})
            key = blind(directory, {'attempts': rows}, cases)
            self.assertEqual(key, blind(directory, {'attempts': list(reversed(rows))}, cases))
            self.assertEqual(len(key), 1)
            sheet = next((directory / 'blind').glob('*.png'))
            self.assertNotIn('ordinary', sheet.name)
            self.assertNotIn('private-method', (directory / 'blind' / 'blank.csv').read_text())
            self.assertTrue(all(v['mean'] is None for group in ratings(directory, key).values() for v in group.values()))
            panel = next(iter(key))
            slot = next(iter(key[panel]['slots']))
            with (directory / 'ratings.csv').open('w', newline='') as stream:
                writer = csv.DictWriter(stream, fieldnames=FIELDS)
                writer.writeheader()
                writer.writerow({'panel': panel, 'slot': slot, 'reviewer': 'test', AXES[0]: '6'})
            with self.assertRaises(ValueError):
                ratings(directory, key)


if __name__ == '__main__':
    unittest.main()
