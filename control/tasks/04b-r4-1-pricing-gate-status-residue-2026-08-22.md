# Stage 04B-R4.1 — Pricing Gate status residue correction

Assignee: `suyy-devops`  
Skill: `student-site-compliance-pipeline`  
Scope: two-document semantic correction + one negative test only.

The R4 content/validators pass, but Coordinator independent review found stale gate-status wording:

- `docs/compliance/legal/terms-draft.md` §5 still says `pending-苏账-04A-Gate-Accepted`, `when 04A accepts`, and `Until 04A accepts`, even though the independent Gate verdict is already `PRICING_DONE_ACCEPTED_PRIVATE`.
- `docs/compliance/compliance-contract.md` §8.1 still requires old `pricing-contract.md = Contract_ACCEPTED`, which is not the current authority.

Correct these without changing prices or implying paid-live authorization:

1. Terms §5 must state that the monthly pricing structure is `DONE_ACCEPTED_PRIVATE` for private copy/implementation, while every paid-live value remains `PROPOSAL_PENDING_OWNER`; no checkout/provider/payment/public release is authorized until Owner dated signoff + Compliance release freeze + BA1 billing calibration.
2. Compliance Contract §8.1 must reference `docs/gates/monthly-subscription-pricing-gate-2026-08-22.md` and `PRICING_DONE_ACCEPTED_PRIVATE`, and explicitly distinguish that from paid-live authorization.
3. Remove stale `pending-苏账-04A-Gate-Accepted`, `Until 04A accepts`, and old `pricing-contract.md = Contract_ACCEPTED` claims from current-authority docs.
4. Add T37 to `scripts/04b_r3_negative_tests.py` to fail on these stale gate-status phrases and require the current accepted-private + Owner-signoff boundary.
5. Run the full 37-test harness, mutation guard, false-positive guard and structure validator. Write a concise addendum to `docs/gates/stage-04b-r4-legal-draft-sync.md` with real results; do not rewrite earlier history.

Allowed edits only: the two Markdown files above, `docs/compliance/scripts/04b_r3_negative_tests.py` (or the actual existing compliance harness path under `docs/compliance/`), related guard scripts only if required, and the R4 Gate report. No apps/PRD/Pricing/SEO/Copy/Kanban/control/Owner edits; no API/spend/payment/deploy/DNS/index/public action.

Output `LEGAL_DRAFT_SYNC_READY` only if all checks pass; otherwise `LEGAL_DRAFT_SYNC_NEEDS_REPAIR`; then `[DONE]` or `[NEEDS_REVIEW]`.