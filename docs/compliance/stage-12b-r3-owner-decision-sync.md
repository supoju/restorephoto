# Stage 12B-R3 — Owner decision sync and zero-placeholder acceptance

- Project: RestorePhoto
- Date: 2026-08-26
- Scope: local/private implementation only
- Verdict: `IMPLEMENTATION_ACCEPTED_PRIVATE`
- Public/DNS/index/payment release verdict: `COMPLIANCE_NO_GO`

## 1. Binding Owner decisions applied

- Public brand: `RestorePhoto`
- Production-domain value: `restorephoto.org`
- Single public mailbox: `support@restorephoto.org` for support, privacy, legal, billing, deletion, and takedown
- No separate `privacy@restorephoto.org`, `legal@restorephoto.org`, or `billing@restorephoto.org` alias is published
- Email routing is not yet active; `/contact` remains the active route until an inbound-delivery smoke test is recorded
- Upload commitment: 20 MB; maximum side 8192 px; maximum total pixels 16,777,216
- Legal effective date: 2026-08-25
- Free preview: one-time; it never refreshes
- Uploaded originals and generated results: automatic deletion within 24 hours, with immediate user deletion retained
- Operator legal name, registration jurisdiction, and a public minimum-age statement are omitted rather than invented

## 2. Deterministic legal freeze evidence

- Whole freeze SHA-256: `d1cf9ec7fa90f7cb775d9bdac7f3623154738b15f6901cb758b795ab35ecce01`
- Inputs combined SHA-256: `647aad311b18388ca26bfdeeda0949c803350e743963521c11171a42c7bcd478`
- Privacy source SHA-256: `5a090f1c86496a788f07165cfbd6169a8d9dcfdec1a7624c3da900af913c9775` (22,765 bytes; 18 sections)
- Terms source SHA-256: `497ebf0b967fce15e2fd076fdeed1c4a08a374b0a6174356d0eb0d73f61c8fa1` (14,760 bytes; 20 sections)
- Refund source SHA-256: `5cc225f8b10b82f72610b024088ffd69dfc3ee2f930b03e74e22d5a3b125d5da` (9,710 bytes; 13 sections)
- `owner_placeholders_in_public_body`: empty list
- Effective dates: Privacy, Terms, and Refund all equal `2026-08-25`
- Generated TypeScript actual hash equals pinned hash: `d1cf9ec7fa90f7cb775d9bdac7f3623154738b15f6901cb758b795ab35ecce01`

## 3. Fresh independent acceptance evidence

The orchestrator reran the gates after the final single-mailbox correction:

- Web Jest: 29/29 isolated files PASS; 391/391 tests PASS
- TypeScript typecheck: PASS
- Web build: PASS
- Legal-freeze generator `--check`: PASS; actual hash equals pinned hash
- Prerender: 8 routes plus `404.html` written successfully
- Legal public-freeze validator: 58 checks PASS, 0 fail
- Full-block legal validator including mutation: 4 checks PASS, 0 fail
- Root 04B negative, false-positive, and mutation guard chain: exit 0
- `git diff --check`: PASS

## 4. Built-HTML byte scan

Fresh `apps/web/dist-static/**/*.html` output contains 9 HTML files: the 8 routes plus 404. The scan included body, metadata, JSON-LD, and HTML comments.

Zero matches across all 9 files for:

- `{Brand}`
- `{final-domain}`
- `pending-Owner`
- `pending-OD`
- `{max-*}`
- `{Operator-Legal-Name}`
- `{Jurisdiction*}`
- `canonical_domain_enabled`
- `placeholder until`
- `privacy@restorephoto.org`
- `legal@restorephoto.org`
- `billing@restorephoto.org`

`support@restorephoto.org` appears only on the intended contact surfaces: Contact, Privacy, Terms, and Refund. It is absent from Home, Pricing, About, FAQ, and 404.

## 5. Release boundary

This acceptance authorizes the private local implementation as an input to the full-site frontend redesign and independent QA only. It does **not** authorize:

- deployment or Git push;
- DNS or custom-domain changes;
- noindex-to-index changes, GSC/Bing/IndexNow submissions, or sitemap publication;
- mailbox routing activation or any claim that email delivery is operational;
- payment, live Stripe, paid checkout, or recurring billing;
- live public `fal.ai` processing or real-user image/data use.

The public and payment release remains `COMPLIANCE_NO_GO` until the later release gates are separately reviewed and explicitly approved.

## 6. Downstream contract

Frontend Stage 12C must consume this document, the current Stitch visual authority, and the deterministic legal freeze. It must preserve the single-mailbox rule, byte-zero-placeholder result, noindex posture, 24-hour photo-retention statement, and existing API/accessibility contracts across all routes and 390px mobile rendering.
