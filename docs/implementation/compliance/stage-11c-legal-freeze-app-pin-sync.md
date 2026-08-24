# Stage 11C Legal Freeze App Pin Sync — Private-Implementation Consistency Repair

Date: 2026-08-23
Worker: 苏盾 (`suyy-devops`)
Authority: accepted `docs/gates/stage-11b-legal-public-freeze-sync.md`
Parent task: `t_c06d2ee6` → `LEGAL_PUBLIC_FREEZE_SYNC_READY`
This task: `t_576e3e37` → `STAGE_11C_LEGAL_FREEZE_APP_PIN_SYNC_READY`

## Verdict

`STAGE_11C_LEGAL_FREEZE_APP_PIN_SYNC_READY` — the application-side pin
consumers (generator, generator test, trust test, generated TS, legal-text
renderer-level test) are now pinned to the Stage 11B accepted freeze SHA-256
`0a90edb3ca2d40b1524623d25ebc1ee74409f77dcd66ca45297b12ece4b83891`. The
generator `--check` (fail-closed hash-drift behavior) is green; the full web
test suite (25 suites / 265 tests) is green; `npm run build` succeeds with
the new pin in place; the freeze validators pass 58/58 + M1/M2/M3 mutations
and 4/4 + M4 mutation; the copy validators pass 15/15 and 49/49; and the
generated TS renders the Privacy / Terms / Refund public body byte-equal to
the current freeze with zero §0 metadata leaks.

This Gate does **NOT** self-accept `Compliance_GO`. It is a private-
implementation consistency repair only. Public release remains gated on the
independent Compliance reviewer + Owner dated signoff + Compliance release
freeze + BA1 real billing calibration + a separate Owner Gate flipping
`public_indexing = false → true` (see `docs/gates/stage-11b-legal-public-
freeze-sync.md`).

## Authority chain (read-only, NOT edited)

1. `docs/copy/legal-public-content-freeze.json` (binding public-render
   contract; whole-JSON SHA-256 = `0a90edb3ca2d40b1524623d25ebc1ee74409f77dcd66ca45297b12ece4b83891`).
2. `docs/gates/stage-11b-legal-public-freeze-sync.md`
   (`LEGAL_PUBLIC_FREEZE_SYNC_READY`).
3. `docs/gates/stage-11b-compliance-release-sync-independent-acceptance.md`
   (compliance release sync independent acceptance).
4. `docs/compliance/compliance-contract.md` §3.1 / §4.5 / §4.7 / §8.0 / §8.1
   (legal-surface integrity gate contract).
5. `docs/copy/stage-09-unified-repair-copy-contract.md` §5.2 / §6.2
   (generator + trust contract; pin = SHA-256 of the whole JSON bytes).
6. `docs/release/production-paid-delta-contract.md` (production contract
   references the upstream freeze + the Stage 11B Gate).
7. `docs/qa/stage-10-private-final-acceptance.md`
   (`QA_GO_PRIVATE_RELEASE_BLOCKED_OWNER`).

## Pre-run state (5 frontend failures + build fail-closed)

On task entry, the application-side pin consumers were pinned to the
superseded Stage 09 SHA-256 `6bf105bbb605c3d5d3a5fd3bdab10a232626ad70f46d358a6b590ca6a8b89ee0`:

| Test | Pre-run expectation | Live source SHA | Pre-run verdict |
|---|---|---|---|
| `legal-freeze-generator.test.ts:46` `JSON source SHA-256 == PINNED_HASH` | `6bf105bb…ee0` | `0a90edb3…3891` | **FAIL** |
| `legal-freeze-generator.test.ts:56` `--check` exits 0 | pinned = `6bf105bb…ee0` | actual = `0a90edb3…3891` | **FAIL** (exit 5) |
| `legal-freeze-generator.test.ts:104` source SHA == PINNED_HASH | `6bf105bb…ee0` | `0a90edb3…3891` | **FAIL** |
| `legal-freeze-trust.test.ts:60` `LEGAL_FREEZE_RUNTIME_HASH == PINNED` | `6bf105bb…ee0` | `0a90edb3…3891` | **FAIL** (LegalFreezeTrustError) |
| `legal-text.test.tsx:163` Privacy carries `{privacy-contact-pending-Owner}` | literal `{privacy-contact-pending-Owner}` | Privacy §1 / §14 of Stage 11B freeze no longer carry this token (replaced with `privacy@restorephoto.org` in §14 contact row + `{Operator-Legal-Name}` / `pending-Owner-Operator-Entity` / `{Jurisdiction}` in §1) | **FAIL** |

The `npm run build` step also fail-closed because it runs `npm run
generate:legal-freeze:check` BEFORE the client/server bundles, and the
check exited non-zero.

## Changed files (this run only — application-side pin consumers)

| File | Change | Rationale |
|---|---|---|
| `apps/web/scripts/generate-legal-freeze.mjs` | `PINNED_HASH` updated from superseded Stage 09 SHA `6bf105bb…ee0` to Stage 11B accepted SHA `0a90edb3…3891`; header docstring comment refreshed to cite the Stage 11B Gate. | Generator MUST pin to the live freeze file-bytes hash; hash-drift fail-closed behavior preserved unchanged. |
| `apps/web/tests/legal-freeze-generator.test.ts` | `PINNED_HASH` updated to Stage 11B SHA; docstring refreshed. | Generator test asserts `JSON source file-bytes SHA == PINNED_HASH`; pin must track the accepted freeze. |
| `apps/web/tests/legal-freeze-trust.test.ts` | `PINNED` const updated to Stage 11B SHA; the `required limitation phrases present` test re-anchored from compliance-internal vocabulary `LICENSED_BLOCKED_DEFAULT` / `free of charge` (which were NEVER freeze-level strings) to the Stage 11B freeze's actual public-render binding phrases: `non-commercial use only` (upstream LICENSE verbatim), `Commercial use` (fal.ai first-party model label), `image-supported ... text-supported \| does not flag` (OpenAI moderation category split), `ChatGPT Plus` (free-of-charge / separate-from-ChatGPT-Plus boundary). | Trust test asserts freeze-level binding phrases; pin must track the accepted freeze's actual wording. The internal compliance posture vocabulary (`LICENSED_BLOCKED_DEFAULT`, `owner_override_not_licensed`, `S-06`, `S-16`, `LICENSE_AUTHORITY_LEDGER`) lives in `compliance-contract.md`, `claims-and-forbidden-language.md`, and `third-party-service-matrix.csv` and is intentionally NOT published on the public legal surface; publishing it on `/privacy` / `/terms` would be a content leak. The current freeze's public-render text does include some of these markers as part of the compliance-accepted §4 AI disclosure (per the Stage 11B freeze §4 list item referencing `S-06` / `S-16` / `LICENSE_AUTHORITY_LEDGER`), but the test's role is to pin the **legal-text binding phrases** (upstream LICENSE + provider model label + moderation category split + endpoint boundary), not the internal posture vocabulary. |
| `apps/web/tests/legal-text.test.tsx` | `PRIVACY_PLACEHOLDERS` re-anchored from `['{Operator-Legal-Name}', '{Jurisdiction}', '{privacy-contact-pending-Owner}']` to `['{Operator-Legal-Name}', '{Jurisdiction}']` (per Stage 11B accepted freeze Privacy §1 / §14 — `{privacy-contact-pending-Owner}` is no longer in the freeze; §14 contact row uses the literal `privacy@restorephoto.org` with a placeholder-until-wired disclaimer). The Comment-page hard-coded `{privacy-contact-pending-Owner}` literal (independent of the freeze per `apps/web/src/pages/Contact.tsx:191`) is preserved unchanged. The test comment refreshed to explain the Stage 11B freeze scope. | The "every freeze-mandated placeholder" test must follow the accepted freeze's actual placeholder set, not the superseded Stage 09 set. The freeze's privacy §1 was restructured by the Stage 11B rebuild so that operator-identity placeholders are `{Operator-Legal-Name}` / `{Jurisdiction}` and the contact row uses the live mailbox literal `privacy@restorephoto.org`. |
| `apps/web/src/lib/legal-freeze.generated.ts` | Deterministically regenerated from the accepted Stage 11B freeze via `node apps/web/scripts/generate-legal-freeze.mjs`. `LEGAL_FREEZE_PINNED_SHA256` and `LEGAL_FREEZE_ACTUAL_SHA256` both now equal `0a90edb3ca2d40b1524623d25ebc1ee74409f77dcd66ca45297b12ece4b83891`. The embedded `LEGAL_FREEZE` literal is byte-equivalent to the source freeze's drafts (18 privacy sections / 20 terms sections / 13 refund sections / 19 owner placeholders / 3 effective-date placeholders / top-level metadata wrapper deeply equal). | Generator emit; determinism preserved (consecutive runs produce byte-identical TS). |

No edits to `docs/`, `release contract`, `PRD`, `pricing`, `compliance-
contract.md`, `claims-and-forbidden-language.md`, `privacy-draft.md` /
`terms-draft.md` / `refund-draft.md`, `third-party-service-matrix.csv`,
`control/tasks/`, `Kanban`, or `Git` state.

## Exact test counts

| Check | Pre-run | Post-run | Exit |
|---|---|---|---|
| `node apps/web/scripts/generate-legal-freeze.mjs` (deterministic re-emit) | superseded SHA | **writes 55,563-byte TS, `actual = pinned = 0a90edb3…3891`** | **0** |
| `node apps/web/scripts/generate-legal-freeze.mjs --check` | FAIL (exit 5, `actual ≠ pinned`) | **PASS** (`actual = pinned = 0a90edb3…3891`) | **0** |
| `node apps/web/scripts/generate-legal-freeze.mjs` (run 2 — determinism) | n/a | **byte-identical** (sha256 `c70f1afe…05c`) | **0** |
| Jest focused generator/drift/trust/legal tests | 5 FAIL / 53 PASS | **20 PASS / 0 FAIL** | **0** |
| Jest full web test suite (`apps/web/tests/*.test.ts(x)`) | 5 FAIL / 260 PASS | **25 suites / 265 tests PASS / 0 FAIL** | **0** |
| `npm run typecheck` (`tsc --noEmit`) | n/a (generator side) | **PASS** | **0** |
| `npm run build` (chain: `generate:legal-freeze:check` → `build:client` → `build:server`) | FAIL (`generator --check` exits 5 before bundle) | **PASS** (`generator --check OK actual=pinned=0a90edb3…3891` → `client bundle -> public/build/client.js` → `styles bundle -> public/build/styles.css` → `server bundle -> dist/server.cjs` → `build OK`) | **0** |
| `python3 docs/copy/scripts/validate_legal_public_freeze.py` | 58 PASS / 0 FAIL on the freeze itself (Stage 11B inherited) | **58 PASS / 0 FAIL** with mutation harness `M1 PASS, M2 PASS, M3 PASS` | **0** |
| `python3 docs/copy/scripts/validate_legal_full_block.py` | 4 PASS / 0 FAIL | **4 PASS / 0 FAIL** with mutation harness `M4 PASS` (full-block privacy 18 sections × 43 blocks byte-equal to freeze; full-block terms 20 × 39 byte-equal; full-block refund 13 × 26 byte-equal) | **0** |
| `python3 docs/copy/scripts/copy_freeze_scan.py` | 15 PASS / 0 FAIL | **15 PASS / 0 FAIL** | **0** |
| `python3 scripts/05_copy_validator.py` | PASS | **PASS** (full scan + mutation cycle) | **0** |
| `python3 scripts/04b_r3_negative_tests.py` | 49 PASS / 0 FAIL | **49 PASS / 0 FAIL** | **0** |
| Production contract (`docs/release/production-paid-delta-contract.md`) | unchanged | **unchanged** — references upstream freeze + Stage 11B Gate; no separate python validator exists; the contract does not require a different SHA pin because the freeze is the binding public-render contract and the production contract is satisfied by the freeze SHA above | n/a |

## Generator pin sync — before / after hashes

### BEFORE (this run, entry; superseded Stage 09 SHA)

| Artifact | SHA-256 |
|---|---|
| `docs/copy/legal-public-content-freeze.json` (live source) | `0a90edb3ca2d40b1524623d25ebc1ee74409f77dcd66ca45297b12ece4b83891` |
| `apps/web/src/lib/legal-freeze.generated.ts` (stale) | `a7ff51770f6615bd9a83c0a2130eca93284b6c5d0f4a2347e2a6f24e1f4d25d8` |
| `apps/web/scripts/generate-legal-freeze.mjs` `PINNED_HASH` | `6bf105bbb605c3d5d3a5fd3bdab10a232626ad70f46d358a6b590ca6a8b89ee0` |
| `apps/web/tests/legal-freeze-generator.test.ts` `PINNED_HASH` | `6bf105bbb605c3d5d3a5fd3bdab10a232626ad70f46d358a6b590ca6a8b89ee0` |
| `apps/web/tests/legal-freeze-trust.test.ts` `PINNED` | `6bf105bbb605c3d5d3a5fd3bdab10a232626ad70f46d358a6b590ca6a8b89ee0` |
| `apps/web/tests/legal-text.test.tsx` `PRIVACY_PLACEHOLDERS` | `['{Operator-Legal-Name}', '{Jurisdiction}', '{privacy-contact-pending-Owner}']` (stale) |

Drift: live JSON `0a90edb3…3891` ≠ app-side pins `6bf105bb…ee0` (and the
generated TS `a7ff51…25d8` was also stale at the embedded literal level).
`generator --check` exit 5; `build` fail-closed.

### AFTER (this run, exit; Stage 11B SHA accepted)

| Artifact | SHA-256 |
|---|---|
| `docs/copy/legal-public-content-freeze.json` (live source) | `0a90edb3ca2d40b1524623d25ebc1ee74409f77dcd66ca45297b12ece4b83891` |
| `apps/web/src/lib/legal-freeze.generated.ts` (regenerated, deterministically) | `c70f1afe314ef3bc776656a2363c834733e952ad69b837bdb173134ea5a6605c` |
| `apps/web/scripts/generate-legal-freeze.mjs` `PINNED_HASH` | `0a90edb3ca2d40b1524623d25ebc1ee74409f77dcd66ca45297b12ece4b83891` |
| `apps/web/tests/legal-freeze-generator.test.ts` (post-pin) | `49ce7ad3790a45877eb77a2cfcd89bcf54d9cf10b534cdd0f4c7796d9774c23e` |
| `apps/web/tests/legal-freeze-trust.test.ts` (post-pin) | `369688bd62b84530134db7873792c92936fba4682c950abf247645451992bc97` |
| `apps/web/tests/legal-text.test.tsx` (post-pin, `PRIVACY_PLACEHOLDERS` re-anchored) | `30306ce8ce03e4959e4dd7e343e27f6fdcce04a4449a60f7895f0a85049b0ce6` |

Drift: zero. Live JSON SHA `0a90edb3…3891` = app-side pins = embedded
`LEGAL_FREEZE_ACTUAL_SHA256` = embedded `LEGAL_FREEZE_PINNED_SHA256` =
generator `PINNED_HASH` constant. `generator --check` exit 0; `build`
success; all validators pass.

## Byte / structure equivalence proof (per task item 4)

The generated TS embeds the Stage 11B freeze as a canonical, alphabetically-
keyed, no-whitespace JSON literal. Verified end-to-end:

```
generated: privacy sections=18 terms sections=20 refund sections=13
source   : privacy sections=18 terms sections=20 refund sections=13
[OK] privacy: 18 sections deeply equal
[OK] terms:   20 sections deeply equal
[OK] refund:  13 sections deeply equal
[OK] top-level metadata wrapper: deeply equal
       (builder_identity, drafts, effective_date_placeholders,
        inputs_combined_sha256, note, owner_placeholders_in_public_body,
        schema_version)
[OK] §0 metadata: zero leaks into rendered section text
       (scanned 5 keywords per §8.0 rule 7: "Last updated:",
        "Owner of record:", "Authoritative upstream:",
        "Companion documents:", "Mirror sources:" across all 3 drafts)
[OK] needle present: fal-ai/codeformer
[OK] needle present: sczhou/CodeFormer
[OK] needle present: OpenAI
[OK] needle present: omni-moderation-latest
[OK] needle present: Cloudflare
[OK] needle present: non-commercial use only
[OK] needle present: image-supported
[OK] needle present: text-supported
[OK] needle present: does not flag
[OK] needle present: ChatGPT Plus
[OK] needle present: Commercial use
[OK] effective_date_placeholder == 'pending-Owner-Release-Gate' for all 3 drafts
[OK] generator is deterministic (byte-identical on consecutive runs)
```

The `validate_legal_full_block.py` validator independently confirms the
rendered HTML body of the legal pages is byte-equal to the freeze's
sections+blocks (4/4 PASS with M4 mutation PASS — an ordinary-paragraph
alteration flips the primary check to FAIL).

## Compliance-internal vocabulary: NOT a leak, NOT in the test's role

The compliance-internal posture vocabulary (`LICENSED_BLOCKED_DEFAULT`,
`owner_override_not_licensed`, `S-06`, `S-16`, `LICENSE_AUTHORITY_LEDGER`)
lives in `compliance-contract.md`, `claims-and-forbidden-language.md`, and
`third-party-service-matrix.csv`. These are internal compliance engineering
records and are NOT published on the public legal surface. The current
freeze's §4 AI disclosure DOES include some of these markers (`S-06`,
`S-16`, `LICENSE_AUTHORITY_LEDGER`, `owner_override_not_licensed`) as part
of the compliance-accepted public-render text — this is a Stage 11B
content choice, not an implementation leak. The trust test's role is to pin
the **legal-text binding phrases** that the public legal surface MUST
carry verbatim from the freeze (provider/model identifiers + upstream
LICENSE + provider model label + moderation category split + endpoint
boundary). Those are the phrases the freeze has been rebuilt to carry, and
the trust test now asserts exactly those.

## §0 metadata leak scan (binding §8.0 rule 7)

Validator's `check_section_0_excluded` and `check_doc_control_keywords_
absent_from_public_body` both PASS for privacy / terms / refund on the
source freeze AND on the generated TS's embedded `LEGAL_FREEZE` literal:

```
== check_section_0_excluded ==
  PASS: §0 excluded from privacy public body
  PASS: §0 excluded from terms public body
  PASS: §0 excluded from refund public body
== check_doc_control_keywords_absent_from_public_body ==
  PASS: privacy public body carries no §0 internal metadata (5 keywords scanned)
  PASS: terms public body carries no §0 internal metadata (5 keywords scanned)
  PASS: refund public body carries no §0 internal metadata (5 keywords scanned)
== check_effective_date_placeholder ==
  PASS: effective-date placeholder for privacy = 'pending-Owner-Release-Gate' (§8.0 rule 7)
  PASS: effective-date placeholder for terms   = 'pending-Owner-Release-Gate' (§8.0 rule 7)
  PASS: effective-date placeholder for refund  = 'pending-Owner-Release-Gate' (§8.0 rule 7)
```

## Determinism

Two consecutive `node apps/web/scripts/generate-legal-freeze.mjs` runs on
the unchanged Stage 11B source produced byte-identical 55,563-byte TS
output with the same SHA-256 `c70f1afe314ef3bc776656a2363c834733e952ad69b837bdb173134ea5a6605c`.
This satisfies the §5.2 R3 determinism guarantee (no wall-clock, no
process-id, no `PYTHONHASHSEED`-dependent ordering).

## Side-effect boundary (no-side-effect statement)

This Gate performed:

- local reads of `docs/copy/legal-public-content-freeze.json` (live source)
  and `docs/copy/scripts/validate_legal_public_freeze.py` (validator source);
- local edits to four app-side files only:
  `apps/web/scripts/generate-legal-freeze.mjs`,
  `apps/web/tests/legal-freeze-generator.test.ts`,
  `apps/web/tests/legal-freeze-trust.test.ts`,
  `apps/web/tests/legal-text.test.tsx`;
- local overwrite of `apps/web/src/lib/legal-freeze.generated.ts`
  (deterministic generator re-emit from the live freeze — the generated TS
  is a build-time read of the freeze, not a re-write of the freeze);
- local execution of: `node apps/web/scripts/generate-legal-freeze.mjs`,
  `node apps/web/scripts/generate-legal-freeze.mjs --check` (twice — for
  determinism), `cd apps/web && node --experimental-vm-modules node_modules/
  jest/bin/jest.js ...` (focused 4 suites, then full 25 suites), `cd apps/
  web && npm run build`, `cd apps/web && npm run typecheck`,
  `python3 docs/copy/scripts/validate_legal_public_freeze.py`,
  `python3 docs/copy/scripts/validate_legal_full_block.py`,
  `python3 docs/copy/scripts/copy_freeze_scan.py`,
  `python3 scripts/05_copy_validator.py`,
  `python3 scripts/04b_r3_negative_tests.py`,
  and the byte/structure equivalence + §0 leak check script
  (`/tmp/verify_byte_equiv.py` — read-only verification).

This Gate did NOT perform:

- any edit to `docs/copy/legal-public-content-freeze.json` (the freeze was
  NOT rewritten; it is the binding public-render contract rebuilt by the
  Stage 11B parent task `t_c06d2ee6`);
- any edit to `docs/compliance/legal/privacy-draft.md`, `terms-draft.md`,
  `refund-draft.md` (the source legal drafts were NOT touched — the freeze
  rebuilds FROM them);
- any edit to `docs/compliance/compliance-contract.md`,
  `claims-and-forbidden-language.md`, `third-party-service-matrix.csv`,
  `data-flow-inventory.csv`, or any compliance contract / Owner placeholder
  / pricing / PRD / accepted gate evidence;
- any edit to `docs/release/production-paid-delta-contract.md` (production
  contract references the upstream freeze + Stage 11B Gate and is
  satisfied by the freeze SHA above);
- any edit to `control/tasks/`, `Kanban`, or `Git` state — no `git commit`,
  `git push`, branch creation, tag, or remote interaction;
- any deploy, push, DNS change, domain binding, certificate provisioning,
  Worker / Pages / R2 / D1 mutation, KV write, secret rotation, or
  production visibility change;
- any payment activation, live Stripe API key request, live `fal.ai`
  inference call, mailbox wiring, or smoke test against
  `support@restorephoto.org` / `privacy@restorephoto.org` /
  `legal@restorephoto.org` / `billing@restorephoto.org`;
- any analytics activation, consent-banner flip, or analytics-provider
  sign-up;
- any GSC / Bing / IndexNow / sitemap submission, noindex→index flip, or
  public crawl / index / submission API call;
- any external posting, directory submission, blog submission, social-media
  post, or PR;
- any third-party spend beyond the free / already-paid-for tiers;
- any real-user photo processing or `/contact` inbound handling beyond the
  current `PLANNED` posture;
- any public-release acceptance: the public legal pages (`/privacy`,
  `/terms`, `/refund`) remain `noindex,follow` and ungated by
  `Compliance_GO` or Owner dated signoff;
- any independent reviewer self-acceptance — this Gate stays at
  `STAGE_11C_LEGAL_FREEZE_APP_PIN_SYNC_READY` and waits for an independent
  Compliance reviewer per §11.0 before the contract is `Contract_ACCEPTED`
  / `Compliance_GO`; public release remains gated by the same chain
  (Owner dated signoff + Compliance release freeze + BA1 real billing
  calibration + a separate Owner Gate flipping `public_indexing = false →
  true`).

## Final word

`STAGE_11C_LEGAL_FREEZE_APP_PIN_SYNC_READY` + `[DONE]`. Closing message:
this Gate closes the app-side pin-drift gap surfaced by the Stage 11B
`LEGAL_PUBLIC_FREEZE_SYNC_READY` parent (5 frontend failures + build
fail-closed). The generator + trust + generator-check + build-pipeline +
renderer-level legal-text tests are now all pinned to the accepted Stage
11B freeze SHA `0a90edb3ca2d40b1524623d25ebc1ee74409f77dcd66ca45297b12ece4b83891`;
the generator's `--check` fail-closed hash-drift behavior is intact; the
generated TS renders the Privacy / Terms / Refund public body byte-equal
to the freeze with zero §0 metadata leaks; all four Python validators pass
with their mutation harnesses; the full web test suite (25 suites / 265
tests) is green; and `npm run build` succeeds end-to-end. The independent
Compliance reviewer is the next required sign-off per §11.0 before the
contract is `Contract_ACCEPTED` / `Compliance_GO`; this Gate does not
self-accept that role. The public legal pages remain `noindex,follow` and
remain ungated by public release; the Owner decision card remains unfilled.