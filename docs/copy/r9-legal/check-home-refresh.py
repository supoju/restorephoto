#!/usr/bin/env python3
"""Read-only local legal contract regression checks; no network or release actions."""
import hashlib
import importlib.util
import json
from pathlib import Path
import re
import subprocess
import unittest

ROOT = Path(__file__).resolve().parents[3]
spec = importlib.util.spec_from_file_location('legal_builder', ROOT / 'docs/copy/scripts/build_legal_public_freeze.py')
assert spec is not None and spec.loader is not None
builder = importlib.util.module_from_spec(spec)
spec.loader.exec_module(builder)
FREEZE_PATH = ROOT / 'docs/copy/legal-public-content-freeze.json'
FREEZE = json.loads(FREEZE_PATH.read_text())


class HomeRefreshLegal(unittest.TestCase):
    def test_source_provenance_and_public_parity(self):
        combined = b''
        for key, end in [('privacy', '14'), ('terms', '16'), ('refund', '12')]:
            draft = FREEZE['drafts'][key]
            source = ROOT / draft['source_path']
            parsed = builder._parse_draft(source, end_section_number=end)
            self.assertEqual(parsed['sections'], draft['sections'])
            self.assertEqual(parsed['source_sha256'], draft['source_sha256'])
            self.assertEqual(source.stat().st_size, draft['source_byte_count'])
            combined += source.read_bytes()
        self.assertEqual(hashlib.sha256(combined).hexdigest(), FREEZE['inputs_combined_sha256'])
        self.assertEqual(FREEZE['owner_placeholders_in_public_body'], [])

    def test_catalog_shared_free_dimensions_and_no_historical_sales_copy(self):
        surfaces = {k: json.dumps(v['sections']) for k, v in FREEZE['drafts'].items()}
        surfaces['llms'] = (ROOT / 'apps/web/public/llms.txt').read_text()
        for name, text in surfaces.items():
            with self.subTest(surface=name):
                for token in ['$0', '$5.99', '120 credits', '$9.99', '240 credits', '$2.99', '24 credits', '$6.99', '64 credits', '12 calendar months', '30 days', '4,096 pixels', 'same input policy', 'not enlarged before AI processing', 'Google', 'Face Enhancer', 'Old Photo Restoration']:
                    self.assertIn(token, text)
                self.assertRegex(text.lower(), r'recurr?ing monthly subscriptions|recurring monthly subscriptions')
                self.assertRegex(text.lower(), r'no rollover|do not roll over|without rollover')
                self.assertRegex(text.lower(), r'cancel renewal at any time')
                self.assertNotRegex(text, r'Starter|25 credits|60 credits|Old Photo Restoration is paid only|No new monthly|Existing purchases retain|Historical entitlements|Free eligibility applies only')

    def test_unchanged_privacy_security_protections(self):
        current = FREEZE['drafts']['privacy']['sections']
        baseline = json.loads(subprocess.check_output(['git', 'show', 'd698d64:docs/copy/legal-public-content-freeze.json'], cwd=ROOT))['drafts']['privacy']['sections']
        # Keep provider/training caveats, moderation, rights, retention and security intact.
        for number in ['3', '4', '5', '6', '7', '8', '10']:
            before = next(s for s in baseline if s['number'] == number)
            after = next(s for s in current if s['number'] == number)
            self.assertEqual(before, after)
        before_data = next(s for s in baseline if s['number'] == '2')['blocks']
        after_data = next(s for s in current if s['number'] == '2')['blocks']
        self.assertEqual(before_data[1:], after_data[1:])

    def test_settlement_refund_and_generated_drift_guard(self):
        terms = json.dumps(FREEZE['drafts']['terms']['sections'])
        refund = json.dumps(FREEZE['drafts']['refund']['sections'])
        for token in ['stored for delivery', 'reconciling an unconfirmed outcome', 'Only a definitive failure releases a hold', 'does not authorize an automatic retry', 'mandatory consumer rights']:
            self.assertIn(token, terms)
        self.assertIn('does not release the hold', refund)
        self.assertIn('refunds are not guaranteed', refund)
        self.assertIn('proportional refund based on the amount actually paid for that purchase', refund)
        self.assertNotIn('unless you choose credits', refund)
        result = subprocess.run(['node', 'apps/web/scripts/generate-legal-freeze.mjs', '--check'], cwd=ROOT, capture_output=True, text=True)
        self.assertEqual(result.returncode, 0, result.stderr)
        artifact = (ROOT / 'apps/web/src/lib/legal-freeze.generated.ts').read_text()
        embedded = re.search(r'export const LEGAL_FREEZE = (.*) as const;', artifact)
        self.assertIsNotNone(embedded)
        assert embedded is not None
        self.assertEqual(json.loads(embedded.group(1)), FREEZE)


if __name__ == '__main__':
    unittest.main(verbosity=2)
