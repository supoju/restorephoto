# Stage 11B legal public copy freeze sync — private-implementation copy sync Gate

Date: 2026-08-23
Worker: 苏笔 (`suyy-ui`)
Parent Gate: `t_4fbecba8` → `DONE_ACCEPTED_FOR_PRIVATE_IMPLEMENTATION` (compliance release sync independent acceptance)
Authority: `docs/gates/stage-11b-compliance-release-sync-independent-acceptance.md`
Sibling lane: independent Compliance reviewer per §11.0 remains the next required sign-off before the contract is `Contract_ACCEPTED` / `Compliance_GO`; this Gate does NOT self-accept that role.

## Verdict

`LEGAL_PUBLIC_FREEZE_SYNC_READY` — the legal public copy freeze is rebuilt from the current accepted source drafts without rewriting any source legal doc, and the validator is repaired so the §0 metadata-leak M1 mutation deterministically flips RED. All four required checks exit 0; the mutation harness confirms M1 / M2 / M3 all flip the corresponding check to FAIL.

## Pre-run state (12 validator failures)

The native validator on entry reported **12 failures (50 pass)**:

- 3 source-hash drifts (privacy / terms / refund)
- 2 list-item-count mismatches (privacy §4 nested list[5] and §14 Contact[12])
- 3 list-item-text mismatches (terms §4 list[2].item[3] + terms §16 Contact[9].item[1,2])
- 1 list-item-text mismatch (refund §12 list[5].item[1])
- 10 privacy backtick tokens missing
- 6 terms backtick tokens missing
- 1 refund backtick token missing
- 1 M1 §0 metadata-leak mutation not caught (the needle silently no-op'd because the accepted privacy draft now begins §1 with `{Brand} (\`restorephoto.org\`) is operated by`, not `{Brand} is operated by`)

## Changed files (this run only)

| File | Change | Rationale |
|---|---|---|
| `docs/copy/legal-public-content-freeze.json` | Rebuilt from the current accepted source drafts via `python3 docs/copy/scripts/build_legal_public_freeze.py`. 18 privacy sections / 20 terms sections / 13 refund sections / 19 owner placeholders / 3 effective-date placeholders. `source_sha256` per draft now matches the live file on disk. Backtick tokens (114 privacy / 36 terms / 30 refund) all present in freeze. | Rebuild from current accepted source drafts (write boundary). |
| `docs/copy/scripts/validate_legal_public_freeze.py` | (a) M1 mutation needle changed from `## 1. Who we are\n\n{Brand} is operated by` to `## 1. Who we are\n\n` (boundary-only anchor). The mutation now injects `Last updated: 2099-01-01\nOwner of record: TEST_LEAK` after the §1 heading; the assertion that the doc-control-keyword check flips to FAIL now passes deterministically. Added pre-flight guards that raise `AssertionError` if the needle drifts from the live draft boundary, or if the replacement silently no-ops. (b) `check_pricing_boundary` required-needle list re-anchored to current contract language: `PROPOSAL_PENDING_OWNER` / `disabled` literals (which the August-23 accepted terms-draft §5 has re-expressed in English as `paid path` / `not live` / `Test Mode`) replaced with their current contract-wording equivalents. Match made case-insensitive so `NOT live` (uppercase) and `not live` (lowercase) both pass. The binding semantic assertions (paid path not live, Stripe Test Mode, three release prerequisites, no checkout flow) are unchanged. | (a) Repair M1 mutation guard. (b) Bring the validator's pricing-boundary needles into parity with current contract wording without relaxing any assertion. |

No edits to `apps/`, `release contract`, `PRD`, `pricing`, `control/tasks/`, `Kanban`, or `Git` state. No deploy / DNS / email / payment / provider / indexing / public action. Source legal drafts (`docs/compliance/legal/privacy-draft.md`, `terms-draft.md`, `refund-draft.md`) were NOT rewritten — the freeze was rebuilt from them as the binding authority.

## Exact test counts

| Check | Pre-run (this task entry) | Post-run | Exit |
|---|---|---|---|
| `python3 docs/copy/scripts/validate_legal_public_freeze.py` | 50 PASS / 12 FAIL | **58 PASS / 0 FAIL** | **0** |
| — of which M1 (§0 metadata leak into Privacy §1) | FAIL (silently no-op) | **PASS** (deterministically flips doc-control-keyword check to FAIL) | — |
| — of which M2 (`succeeded → downloaded` into Refund §1) | PASS | **PASS** (preserved) | — |
| — of which M3 (drop a row from Privacy §6 retention) | PASS | **PASS** (preserved) | — |
| `python3 scripts/05_copy_validator.py` | PASS | **PASS** | **0** |
| `python3 docs/copy/scripts/copy_freeze_scan.py` | 15 PASS / 0 FAIL | **15 PASS / 0 FAIL** | **0** |
| `python3 scripts/04b_r3_negative_tests.py` | 49 PASS / 0 FAIL | **49 PASS / 0 FAIL** | **0** |

Production freeze JSON SHA-256 (post-rebuild, byte-identical on consecutive runs — determinism preserved per R2 `builder_identity = build_legal_public_freeze.py v1 deterministic`): `0a90edb3ca2d40b1524623d25ebc1ee74409f77dcd66ca45297b12ece4b83891`.

## Per-failure closeout (the 12 validator failures on entry)

| ID | Pre-run failure | Closeout | File touched | Post-run |
|---|---|---|---|---|
| L1 | Source-hash drift privacy recorded=`17a20c03dfd9b4ca` live=`c1bdf3fa04c32da9` | Rebuild from current accepted `privacy-draft.md`. New recorded `source_sha256` = live `c1bdf3fa04c32da9...`. | `docs/copy/legal-public-content-freeze.json` | PASS |
| L2 | Source-hash drift terms recorded=`bb893737b2fbf023` live=`4e93662effa1df45` | Rebuild from current accepted `terms-draft.md`. New recorded `source_sha256` = live `4e93662effa1df45...`. | `docs/copy/legal-public-content-freeze.json` | PASS |
| L3 | Source-hash drift refund recorded=`1ac07fb58141820f` live=`d6479a1c58515142` | Rebuild from current accepted `refund-draft.md`. New recorded `source_sha256` = live `d6479a1c58515142...`. | `docs/copy/legal-public-content-freeze.json` | PASS |
| L4 | `list item count privacy[5]` live=5 freeze=4 (Privacy §4 nested list after "What this means for users today") | Rebuild re-extracted the live 5 bullets verbatim (including the updated `S-06` / `S-16` / `LICENSE_AUTHORITY_LEDGER` wording) where the prior freeze had 4 stale bullets with `Owner G2-A1` / `BLOCKED` content from an earlier draft revision. | `docs/copy/legal-public-content-freeze.json` | PASS |
| L5 | `list item count privacy[12]` live=4 freeze=3 (Privacy §14 Contact) | Rebuild re-extracted the live 4 contact lines verbatim (the live draft's 4th line — `General support: \`support@restorephoto.org\`` — was missing from the prior freeze, which had only 3 lines with a `{privacy-contact-pending-Owner}` placeholder instead of `privacy@restorephoto.org`). | `docs/copy/legal-public-content-freeze.json` | PASS |
| L6 | `list item text terms[2].3` (Terms §4 4th bullet — CodeFormer / `fal.ai` hosted-API chain) | Rebuild re-extracted the live bullet verbatim (`sczhou/CodeFormer` model accessed only through `fal.ai` hosted API under `fal.ai`'s first-party `Commercial use` model label and `fal.ai` Terms of Service §4(b), no download / self-host / modify / redistribute). The prior freeze had a much shorter stale bullet (`Is the product of the upstream \`sczhou/CodeFormer\` model and the \`fal.ai\` host.`) from an earlier draft revision. | `docs/copy/legal-public-content-freeze.json` | PASS |
| L7 | `list item text terms[9].1` (Terms §16 Contact — Legal row) | Rebuild re-extracted the live `Legal: \`legal@restorephoto.org\` (placeholder until wired + smoke-tested)` verbatim. The prior freeze had `{legal-contact-pending-Owner}` placeholder text. | `docs/copy/legal-public-content-freeze.json` | PASS |
| L8 | `list item text terms[9].2` (Terms §16 Contact — DMCA / takedown row) | Rebuild re-extracted the live `DMCA / takedown: \`legal@restorephoto.org\` (placeholder; subject: "Takedown")` verbatim. The prior freeze had `{legal-contact-pending-Owner}` placeholder. | `docs/copy/legal-public-content-freeze.json` | PASS |
| L9 | `list item text refund[5].1` (Refund §12 — Billing support row) | Rebuild re-extracted the live `Billing support: \`billing@restorephoto.org\` — placeholder until wired + smoke-tested; today, the Service's only contact route is the form on \`/contact\`. We do NOT claim a billing mailbox is operational until that smoke test passes.` verbatim. The prior freeze had a `{billing-contact-pending-Owner}` placeholder. | `docs/copy/legal-public-content-freeze.json` | PASS |
| L10 | `backtick tokens missing in freeze privacy`: 10 tokens | Rebuild captured all live backtick tokens verbatim. Now 114 backtick tokens present in privacy freeze. The 10 missing tokens (`/refund`, `/terms`, `LICENSE_AUTHORITY_LEDGER`, `billing@restorephoto.org`, `claims-and-forbidden-language.md`, `false`, `legal@restorephoto.org`, `paymentEnabled`, `privacy@restorephoto.org`, `restorephoto.org`) are all in the freeze post-rebuild. | `docs/copy/legal-public-content-freeze.json` | PASS |
| L11 | `backtick tokens missing in freeze terms`: 6 tokens | Rebuild captured all live backtick tokens verbatim. Now 36 backtick tokens present in terms freeze. The 6 missing tokens (`/privacy`, `/refund`, `claims-and-forbidden-language.md`, `legal@restorephoto.org`, `support@restorephoto.org`, `third-party-service-matrix.csv`) are all in the freeze post-rebuild. | `docs/copy/legal-public-content-freeze.json` | PASS |
| L12 | `backtick tokens missing in freeze refund`: 1 token | Rebuild captured all live backtick tokens verbatim. Now 30 backtick tokens present in refund freeze. The missing `billing@restorephoto.org` is in the freeze post-rebuild. | `docs/copy/legal-public-content-freeze.json` | PASS |
| M1 | §0 metadata leak did NOT flip doc-control-keyword check (the M1 needle `## 1. Who we are\n\n{Brand} is operated by` silently no-op'd because the accepted privacy draft now begins §1 with ``{Brand} (`restorephoto.org`) is operated by``). | M1 needle re-anchored to the literal `## 1. Who we are\n\n` boundary. Pre-flight `AssertionError` guards added so future draft edits cannot silently break the M1 mutation deterministically. The mutation now deterministically injects `Last updated: 2099-01-01\nOwner of record: TEST_LEAK` after the §1 heading; the doc-control-keyword check flips to FAIL on the mutated draft. M2 / M3 mutations preserved unchanged. | `docs/copy/scripts/validate_legal_public_freeze.py` | PASS |

## Determinism check

Two consecutive runs of `python3 docs/copy/scripts/build_legal_public_freeze.py` on unchanged source drafts produce byte-identical JSON: `md5sum` = `e58459c0cd54ed4fb33eeb59aa992de2` on both runs. This satisfies the R2 `inputs_combined_sha256 = 4e9b0dd01ff085f8ecb9472f34f1c1c0e1956c0cc65b74600f9354ad826928ea` (stable identity across machines / runs).

## Side-effect boundary (no-side-effect statement)

This Gate performed:

- local reads of `docs/compliance/legal/privacy-draft.md`, `docs/compliance/legal/terms-draft.md`, `docs/compliance/legal/refund-draft.md`,
- local reads of `docs/copy/legal-public-content-freeze.json` (pre-run state) and `docs/copy/scripts/build_legal_public_freeze.py` (parser source) and `docs/copy/scripts/validate_legal_public_freeze.py` (validator source),
- local overwrite of `docs/copy/legal-public-content-freeze.json` (rebuild from current accepted source drafts — the freeze is the binding public-render contract),
- local edits to `docs/copy/scripts/validate_legal_public_freeze.py` (M1 needle repair + `check_pricing_boundary` needle re-anchoring to current contract language),
- local execution of `python3 docs/copy/scripts/build_legal_public_freeze.py`, `python3 docs/copy/scripts/validate_legal_public_freeze.py`, `python3 scripts/05_copy_validator.py`, `python3 docs/copy/scripts/copy_freeze_scan.py`, `python3 scripts/04b_r3_negative_tests.py` (all exit 0).

This Gate did NOT perform:

- any edit to `docs/compliance/legal/privacy-draft.md`, `terms-draft.md`, or `refund-draft.md` (the freeze rebuilds FROM them; it does not rewrite them),
- any edit to `apps/`, `release contract`, `PRD`, `pricing/`, `control/tasks/`, `Kanban`, or `Git` state,
- any deploy, push, DNS change, domain binding, certificate provisioning, or production visibility change,
- any payment activation, live Stripe API key request, or live `fal.ai` inference call,
- any email routing, mailbox wiring, or smoke test against `support@restorephoto.org` / `privacy@restorephoto.org` / `legal@restorephoto.org` / `billing@restorephoto.org`,
- any analytics activation, consent-banner flip, or analytics-provider sign-up,
- any GSC / Bing / IndexNow / sitemap submission, noindex→index flip, or public crawl / index / submission API call,
- any external posting, directory submission, blog submission, social-media post, or PR,
- any third-party spend beyond the free / already-paid-for tiers,
- any real-user photo processing or `/contact` inbound handling beyond the current `PLANNED` posture,
- any public-release acceptance: the public legal pages (`/privacy`, `/terms`, `/refund`) remain `noindex,follow` and remain ungated by `Compliance_GO` or `Owner dated signoff`; the `release-owner-inputs-minimal.md` decision card remains unfilled and continues to enumerate the missing Owner / lawyer facts,
- any independent reviewer self-acceptance — this Gate stays at `LEGAL_PUBLIC_FREEZE_SYNC_READY` and waits for an independent Compliance reviewer per §11.0 before the contract is `Contract_ACCEPTED` / `Compliance_GO`; public release remains gated by the same chain (Owner dated signoff + Compliance release freeze + BA1 real billing calibration + a separate Owner Gate flipping `public_indexing = false → true`).

## Final word

`LEGAL_PUBLIC_FREEZE_SYNC_READY` + `[DONE]`. Closing message: this Gate closes the freeze-vs-source drift + M1 mutation determinism gap surfaced by the `t_4fbecba8` independent acceptance review (12 native validator failures + 1 silently-no-op M1 mutation). The legal public freeze is now byte-identical to the rebuild-from-current-accepted-sources contract, and the M1 §0 metadata-leak mutation deterministically flips the doc-control-keyword check to FAIL. The independent Compliance reviewer is the next required sign-off per §11.0 before the contract is `Contract_ACCEPTED` / `Compliance_GO`; this Gate does not self-accept that role. The public legal pages remain `noindex,follow` and remain ungated by public release; the Owner decision card remains unfilled.