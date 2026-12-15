import unittest

from prepare import WEIGHT, card_digest, check_digest, public_domain, sha


class Guards(unittest.TestCase):
    def test_digest_refusal(self):
        expected = sha(b'fixture')
        check_digest(b'fixture', expected)
        with self.assertRaisesRegex(ValueError, 'SHA-256 mismatch'):
            check_digest(b'changed', expected)

    def test_file_specific_card(self):
        digest = sha(b'fixture')
        card = '| other.onnx | ' + sha(b'other') + ' |\n| `' + WEIGHT + '` | `' + digest + '` |'
        self.assertEqual(card_digest(card), digest)
        with self.assertRaises(ValueError):
            card_digest('other.onnx ' + digest)
        with self.assertRaises(ValueError):
            card_digest(card + '\n' + WEIGHT + ' ' + sha(b'conflict'))

    def test_public_domain_required(self):
        metadata = {'LicenseShortName': {'value': 'Public domain'}, 'Copyrighted': {'value': 'False'}}
        public_domain(metadata)
        for bad in ({}, {**metadata, 'Copyrighted': {'value': 'True'}}, {**metadata, 'LicenseShortName': {'value': 'CC BY'}}):
            with self.assertRaises(ValueError):
                public_domain(bad)


if __name__ == '__main__':
    unittest.main()
