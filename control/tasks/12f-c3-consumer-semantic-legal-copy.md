# Stage 12F-C3 — Third-party consumer semantic legal-copy repair

Assignee: `suyy-ui`
Workspace: `/home/projects/face-photo-restorer`
Skill: `site-copywriting-student`
Accepted parent: Stage 12F-G1. C2 is a useful but semantically rejected on-disk candidate, not accepted authority.

## Goal

Keep all accepted legal facts and consumer protections, but remove remaining implementation, release, architecture and license-review narration from the public legal body. Write as a visitor-facing policy, not a project status report.

## Allowed changes

- `docs/compliance/legal/privacy-draft.md`
- `docs/compliance/legal/terms-draft.md`
- `docs/compliance/legal/refund-draft.md`
- regenerated `docs/copy/legal-public-content-freeze.json`
- revise `docs/copy/stage-12f-consumer-legal-copy-repair.md`
- delete the out-of-contract files created by C2:
  - `docs/copy/scripts/zero_exemption_legal_scan.py`
  - `docs/copy/scripts/zero_exemption_legal_scan_results.txt`

No React, TypeScript, tests, generator logic, backend, pricing, deployment or provider-setting edits. Do not create replacement scanner files in the repository; use `/tmp` for checks.

## Exact semantic cleanup

Remove or naturally rewrite every public-body occurrence/variant of:

- `Commercial-launch posture`, `at runtime`, `binding charge semantics`, `live paid inference`, `paid path`, `opening the paid path`, `integration is not active`, `not live`, `selected payment provider`;
- `first-party commercial-use label`, underlying/open-source project narration, rights-holder grants, source/weight/container redistribution, on-premises deployment, fine-tuning/retraining, implementation authorization;
- `We do not name ... in public materials`, `public landing page`, `bound marketing surface`, indexing/demo narration;
- detailed public architecture inventory such as frontend/Workers/R2/D1/Queues;
- `ChatGPT Plus does not include the API` and API-project procurement narration;
- `endpoint`, `model version`, `malformed body`, `5xx`, `magic bytes`, raw MIME and queue/state-machine language where a normal user sentence is sufficient;
- developer-facing section labels or paragraphs that explain why the legal text was written a certain way.

Do not remove useful provider disclosure. Privacy may state simply:
- fal.ai processes images for restoration;
- OpenAI performs safety screening;
- Cloudflare provides hosting/storage/security;
- Stripe processes payments if paid features are offered.

Required stable consumer charging language:

> The current service does not offer checkout or paid downloads, so you will not be charged. If we offer paid features in the future, the price and billing terms will be shown before purchase.

Use `charging rules`, not `binding charge semantics`. Use `situation` or a direct sentence, not `request state`. Explain failures in ordinary language: a failed, timed-out, cancelled or safety-blocked request is not charged and does not use the free preview.

Keep factual protections unchanged: effective date; single free preview per network address that does not reset; failed/blocked requests do not consume it; restoration success is charge trigger if paid features exist; re-download is not charged; provider transparency; deletion paths; retention periods; statutory/legal rights; contact paths; fail-closed safety; refund/dispute mechanics.

## Required verification

1. Regenerate the JSON using the existing builder.
2. In `/tmp`, scan every public title/section/block/list/table cell. Exact banned-token set from C2 must remain zero, and all C3 semantic phrases above must be zero.
3. Independently read the flattened Privacy, Terms and Refund public bodies as a third-party visitor. Reject any sentence that explains internal implementation, licensing review, deployment status or project workflow instead of visitor rights/obligations.
4. `validate_legal_full_block.py` must pass.
5. Legacy validator failures may remain only where they pin removed internal terms; do not reinsert them.
6. Handoff must honestly list only in-scope files. It must not recommend committing a new repository scanner.

Finish `[DONE] CONSUMER_SEMANTIC_COPY_CANDIDATE` only if all checks pass. Otherwise `[BLOCKED]`.