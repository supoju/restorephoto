# Stage 09D-R3 — Final contract semantic correction

Assignee: `suyy-ui`  
Skill: `site-copywriting-student`  
Scope: edit only the unified Copy contract and its evidence addendum. Do NOT change the already accepted builder, JSON freeze, or validators.

## Accepted R2 artifacts (do not modify)

Coordinator independently reran and accepts:
- deterministic JSON SHA-256 `6bf105bbb605c3d5d3a5fd3bdab10a232626ad70f46d358a6b590ca6a8b89ee0` across three builds;
- targeted validator 57/57;
- full-block validator 4/4;
- M1/M2/M3/M4 all detect their mutation.

## Contract defects to correct

Revise `docs/copy/stage-09-unified-repair-copy-contract.md` in place and append an R3 correction section to `docs/copy/stage-09d-r2-evidence.md`.

1. **Refund is in this implementation.** Remove every instruction that keeps `/refund` unchanged, defers its visible fidelity, or says its freeze is only for future re-opens. The frontend iteration MUST render the complete typed `LEGAL_FREEZE.drafts.refund` public body (Refund §1–§12, including §2.1; §0 excluded), with effective-date placeholder visible, exactly like Privacy and Terms. Update scope, handoff, tests, screenshots, acceptance, risk and downstream sections consistently.
2. **No naive legal substring scanner.** Remove the proposed `BANNED_PHRASES_LEGAL` direct-`includes()` code and any claim that this naive helper is context-aware. The binding split is source/surface scoped:
   - marketing/product surfaces continue through existing marketing `BANNED_PHRASES` and negation-aware logic;
   - legal surfaces are allowed exact identifiers only because the typed artifact is hash-pinned to the Compliance-approved JSON freeze;
   - legal integrity is enforced at build time by the accepted targeted/full-block validators, including provider/model pairing and stale-language checks;
   - add an app-local `assertLegalFreezeTrusted(actualWholeJsonSha256, expectedWholeJsonSha256)` or equivalent whole-artifact trust check, not a substring scan over approved legal prose;
   - tests must prove marketing rejects identifier promotion, legal rendering equals the hash-pinned freeze, required identifier+limitation pairs are present per `claims-and-forbidden-language.md` §2.1, and negated legal disclosures are not rejected.
   Do not require editing the Compliance authority: §2.1 already contains the accepted legal-vs-marketing policy from R4.
3. **Correct hash contract.** `LEGAL_FREEZE_SOURCE_HASH` / equivalent MUST equal the SHA-256 of the entire `docs/copy/legal-public-content-freeze.json` bytes: `6bf105bbb605c3d5d3a5fd3bdab10a232626ad70f46d358a6b590ca6a8b89ee0`. Do not refer to a nonexistent top-level `source_sha256`, first 16 bytes, or per-draft hash as the app-artifact pin. Per-draft source hashes remain validation metadata only.
4. Keep the four SEO/ops repairs unchanged. Keep all implementation acceptance items `[ ]`; `[x]` forbidden. No `// ...`. Preserve Owner placeholders, paid-live block, provider/payment disabled and fal license fail-closed.
5. Contract must end `COPY_REPAIR_CONTRACT_READY` only after internal consistency scan confirms no residual phrases such as `Refund.tsx unchanged`, `keep current`, `future re-open`, `findBannedPhrasesLegal`, `BANNED_PHRASES_LEGAL`, `first 16 bytes`, or app pin to per-draft `source_sha256`.
6. Evidence addendum must distinguish: R2 artifacts accepted; R2 contract body superseded by R3; no application implementation yet.

Allowed edits only:
- `docs/copy/stage-09-unified-repair-copy-contract.md`
- `docs/copy/stage-09d-r2-evidence.md`

No apps, scripts, JSON, compliance/SEO/PRD/Pricing/Gate/control/Owner/Kanban edits. No API/spend/payment/deploy/DNS/index/public action or real-user data. Output `[DONE]` only with `COPY_REPAIR_CONTRACT_READY`; otherwise `[NEEDS_REVIEW]` or `[BLOCKED]`.