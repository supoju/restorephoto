# FPR 11C Legal Freeze App Pin Sync

Assignee: 苏盾 / `suyy-devops`. This is a private implementation consistency repair, NOT `Compliance_GO` and not public legal release.

Authority: accepted `docs/gates/stage-11b-legal-public-freeze-sync.md` records current deterministic `docs/copy/legal-public-content-freeze.json` SHA-256 as `0a90edb3ca2d40b1524623d25ebc1ee74409f77dcd66ca45297b12ece4b83891`, with legal validator 58/58 and M1/M2/M3 mutation pass. Current web generator/tests/generated artifact still pin superseded Stage 09 SHA `6bf105...`, causing 5 frontend failures and build fail-closed.

## Task

1. Independently compute current source SHA; require it equals accepted Stage 11B hash above. If not, BLOCK without edits.
2. Do **not** change `docs/copy/legal-public-content-freeze.json`, any legal draft, compliance contract, public wording, Owner placeholders, pricing, PRD or accepted gate evidence.
3. Update only the application-side pin consumers needed to follow the accepted current freeze: `apps/web/scripts/generate-legal-freeze.mjs`, relevant legal-freeze tests/constants, and deterministically regenerated `apps/web/src/lib/legal-freeze.generated.ts`. Keep fail-closed hash and drift behavior.
4. Prove generated legal Privacy/Terms/Refund content is byte/structure equivalent to current freeze and no internal §0 metadata leaks.
5. Run focused generator/drift/trust/legal tests, full web tests and build, `validate_legal_public_freeze.py` (58/58 + mutations), copy validators, compliance 49/49, production contract validator, diff/secret checks.
6. Write `docs/implementation/compliance/stage-11c-legal-freeze-app-pin-sync.md` with before/after hashes and command evidence. No secrets.

No commit/push/deploy/DNS/payment/provider/indexing/submission. End `STAGE_11C_LEGAL_FREEZE_APP_PIN_SYNC_READY` + `[DONE]` for independent review.