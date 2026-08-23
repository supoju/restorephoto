# Face Photo Restorer — PRD Product Gate Accepted

- Gate task: `t_7b31c0c2`
- Accepted candidate task: `t_4bf98891`
- Accepted authority: PRD v7 family
- Reviewer: 大内总管 / `default`
- Review date: `2026-08-16`
- Verdict: `DONE_ACCEPTED`
- Next state: `WAITING_OWNER_PRD_CONFIRMATION`

## 1. Accepted authority files and SHA-256

| Artifact | SHA-256 |
|---|---|
| `docs/prd/prd-v7.md` | `aeaf2f559292a93ebf63a65ef3e79840e04e6de60318c89fd10cd053bac548e0` |
| `docs/prd/model-benchmark-contract-v6.md` | `468e17098e1d502302f470188ac5e3222ea3de19a8a6a9aaf9c7650e5a6dba8f` |
| `docs/prd/acceptance-matrix-v7.csv` | `2085d230308d79880562cf599c940746791a41b1752cd8e4c2d69b1dc494e549` |
| `docs/prd/traceability-matrix-v7.csv` | `37e382167030a8b4ac1c51fb44ccefed698a45cbfd10231a996828502f6568c9` |
| `docs/prd/owner-decisions-v7.md` | `eb6a98b07badff1b4599980a51f140cbba02e9fd29e9b8a5683db6842930e506` |
| `docs/prd/handoff-to-owner-g1-v7.md` | `2822fd473e91e3336982b33503588f1d3fd2c08724e8e21db2bbde1a3def95ae` |
| `docs/prd/prd-v7-validation-report.md` | `ae20f245d4b9165f6b4b497c7cbd22d3a978f6517d3ef04f5a5f329a0343d470` |
| `docs/prd/scripts/prd-v7-checks.py` | `2b0849720a2c50675b35110bb8a8b4e96277b9df361bc25b50bdc4e22942ba59` |

v1–v6 remain rejected/superseded audit candidates. They are not current authority.

## 2. Independent evidence readback

The Gate did not rely on worker `[DONE]`, file existence, watcher exit code, or validator exit code alone. The reviewer independently read:

- Kanban `show`, `runs`, and `log` for `t_4bf98891`;
- the current v7 PRD family;
- accepted Research and SEO/IA Gate contracts;
- route and keyword contracts;
- official license texts for CodeFormer, GFPGAN and FFHQ;
- canonical and durable probe output;
- CSV cross-references and current-authority pointers.

Official license readback on the review date confirmed:

- CodeFormer upstream S-Lab License permits non-commercial use by default and requires contacting contributors for commercial use; PRD therefore keeps it `GATED—NO_BY_DEFAULT`.
- GFPGAN top-level project license is Apache-2.0 except listed third-party components; full dependency, weight and component triage remains required, so commercial use stays `UNKNOWN_PENDING_FULL_DEPENDENCY_AND_WEIGHT_TRIAGE`.
- FFHQ dataset includes mixed per-image licenses and the dataset package is CC BY-NC-SA 4.0; it remains `UNKNOWN_PER_ASSET` and is not pre-approved for commercial use.

No license finding authorizes model execution, commercial use, paid APIs, dataset collection or public claims at this Gate.

## 3. Independent validation results

- Canonical PRD structure: `PASS`.
- v7 durable probes: `44/44 PASS`.
- v6 regression: `36/36 PASS`.
- v5 regression: `31/31 PASS`.
- v4 regression: `22/22 PASS`.
- v3 regression: `14/14 PASS`.
- Acceptance Matrix: 70 records, 14 columns, no duplicate IDs.
- Traceability Matrix: 53 records, 12 columns, no duplicate IDs and no unresolved Acceptance references.
- Route and keyword references: no unresolved URLs or keywords.
- Isolated mutation: changing one live `benchmark-test-set-v6.csv` pointer to superseded `benchmark-test-set-v4.csv` in a temporary copy caused `prd-v7-checks.py` to exit `1`; probes `w` and `ad` failed. Original source remained unchanged.

## 4. Semantic Product Gate findings

### Accepted

- Chinese, self-contained ICP/JTBD, positioning, P0/P1/P2/NOT-DO, IA, state matrix, visual brief, NFR, milestones, risks and handoff are present.
- `FACT`, `PRODUCT_REQUIREMENT`, `HYPOTHESIS`, `UNKNOWN` and `REJECTED` are separated.
- Google US Top 10, Volume, KD and CPC remain `UNKNOWN` where evidence is unavailable.
- Technical identity drift, legal/claims validation, and user demand/willingness-to-pay use separate validation paths.
- Benchmark unique hard floor is `unique_sample_count_min = 23`; category labels may overlap and cannot be added or maximized to derive that floor.
- Actual benchmark is not unlocked by Product Gate or G1 alone. Required order is `G1 → 04A + 04B → both DONE_ACCEPTED → BA1 → actual benchmark`.
- BA1 is distinct from standard G2 and cannot authorize implementation, deployment, payment activation, indexing, claims or real-user-photo processing.
- Standard implementation chain is `06 → G2 → 07 → 08`.
- 04A owns pricing, cost and benchmark budget boundaries; 04B owns compliance, data, claims, licenses and legal non-user sample manifest.
- `/old-photo-restorer` and `/guides/how-to-restore-an-old-family-photo` remain phase2/P1/noindex with direct P1 capability/content gates.
- Current-authority references consistently point to the v7/v6 family; superseded filenames remain only in audit/history contexts.

### Still unknown or future-gated

- Brand, domain, model/API choice, deletion/retention period, pricing, payment, Analytics and implementation stack remain undecided.
- Benchmark thresholds other than the frozen unique sample minimum remain `UNKNOWN_PENDING_RED_TEAM_DATA`.
- Model/API commercial eligibility remains fail-closed until 04B license review and, where relevant, Owner authorization.
- No real benchmark has been run and no product claim has been proven by benchmark data.

## 5. Gate boundary

This Product Gate acceptance does **not** equal Owner G1 approval.

The only next legal action is to ask Owner for these three decisions:

1. `G1-1`: approve, reject or request changes to PRD v7 direction and scope.
2. `G1-2`: authorize or defer 04A pricing analysis.
3. `G1-3`: authorize or defer 04B compliance/security analysis.

Until Owner explicitly answers, the project must remain `WAITING_OWNER_PRD_CONFIRMATION`.

Product Gate acceptance does not authorize pricing/compliance dispatch, Copy, Design, API/Data, implementation, benchmark execution, paid API calls, real family photos, domain/DNS, deployment, payment, Analytics activation, indexing, search-engine submission or public promotion.

[DONE_ACCEPTED]
