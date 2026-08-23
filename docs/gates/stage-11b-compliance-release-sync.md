# FPR 11B compliance release sync — R2 semantic consistency repair Gate

Date: 2026-08-23
Worker: `t_5f857378`, run `#175`
Prior accepted run: `t_cc10144b` `#172` (R1: harness PASS, but semantic consistency gaps per `stage-11b-compliance-release-sync-independent-review-2.md`)
Parent Gate: `t_259bbcee` → `DONE_ACCEPTED_PRIVATE_GITHUB_BASELINE` (2026-08-23)
Concurrent / sibling Gates (different lenses, separate lanes):
- `t_1583c6a6` → `stage-11b-production-paid-delta-independent-review-1.md` (production / paid-delta defects; remains `NEEDS_REPAIR` in its own lane; this Gate does **not** claim authority over those).
- `t_85f5991b` → `stage-11b-production-paid-delta-partial-repair-review-2.md` (production paid-delta mechanical close; remains `NEEDS_REPAIR_CONTINUATION` in its own lane).
This Gate closes **only** the R2 semantic-consistency defects called out by `stage-11b-compliance-release-sync-independent-review-2.md`.

## Verdict

`COMPLIANCE_RELEASE_SYNC_READY` — the R2 semantic-consistency repair is closed. All four R2 defects (contradictory §8.1 / §11.1 / §13 hold clauses, `noindex,nofollow` directive, ungrounded Owner-sheet defaults, missing deterministic guards) are reconciled. The harness is extended from 45 → 49 tests; all 49 PASS on the production files. The R9 mutation guard and R9 false-positive guard continue to PASS. The R2 Owner-input card is rewritten as a fact-only decision surface; no legal conclusions, no provider / region settings, no jurisdiction recommendation are presented as 苏盾 fact. **This Gate does NOT self-accept the independent Compliance_GO Gate** — independent reviewer sign-off remains the next gate per §11.0.

## Changed files (this run only)

| File | Change | Rationale |
|---|---|---|
| `docs/compliance/compliance-contract.md` | §8.1 first SEO bullet split into "During `public_indexing = false`" hold bullet (the current contract) and "Post-flip posture" (qualified as §11.0 release-Gate reviewer reference, NOT live). SEO hold bullet body text `noindex,nofollow` → `noindex,follow` with rationale. §11.0 `Release Compliance_GO` row carries `public_indexing = false → true` flip precondition + post-flip posture description. §11.1 check #10 rewritten to verify the hold posture, NOT the post-flip posture. §13 给苏运维 handoff rewritten to current hold posture. | Reconcile contradictory SEO clauses flagged by review-2 #1, #2, #5; remove `noindex,nofollow` per review-2 #2. |
| `docs/compliance/release-owner-inputs-minimal.md` | Full rewrite into a fact-only decision card. Removed all ungrounded defaults flagged by review-2 #3: Cayman / England / Singapore as a recommended default; age-13 as GDPR/COPPA-equivalent; zero-cap suggestion; `§2258A(h)` as ordinary moderation retention authority; 13-month GA4 default; "标准 ToS 已经覆盖" / "ToS 足够" DPA claim; Cloudflare Web Analytics "self-hostable" as fact; unverified simple R2 EU region switch. Restructured into §1 已锁定事实 (locked), §2 Owner 必须回填的 **事实** (real-world facts only), §3 苏盾的非法律 **产品策略** 推荐 (clearly non-legal, override-able), §4 苏盾的最小答复顺序, §5 不可越界事项. Default minimum-age product-policy is now `18+` (operational simplification) and is explicitly labelled as non-legal, pending Owner + lawyer per-jurisdiction confirmation. | Review-2 #3, #4. |
| `scripts/04b_r3_negative_tests.py` | Extended from 45 → 49 tests. New tests: T46 `noindex,nofollow` directive absent (contract / legal drafts / owner-sheet); T47 §8.1 / §11.1 / §13 do NOT require legal-route URLs in `sitemap.xml` during `public_indexing = false` and hold clause is present in each; T48 §8.1 / §11.1 / §13 do NOT require "no `noindex`" on legal routes during hold and `noindex,follow` hold clause is present in each; T49 `release-owner-inputs-minimal.md` has no ungrounded Owner-sheet defaults (Cayman / England / Singapore / age-13 GDPR / zero-cap / 13mo GA4 / ToS-only DPA / self-hostable Cloudflare / R2 EU / `§2258A(h)` ordinary / by counsel only). T49 negation detection: clause-bounded (last clause-breaker in the 400-char back-window must contain both a negation marker AND a token from the forbidden entity's `must_negate_tokens` list) so leftover trailing negation text in the same cell does NOT retroactively negate a positive recommendation. | Review-2 "Extend deterministic checks" requirement. |
| `scripts/04b_r9_falsepos_guard.py` | Add `release-owner-inputs-minimal.md` to the temp-copy file list so the false-positive guard's harness invocation sees the new owner-sheet (otherwise T49 would fail because the file is missing). | Required so the false-positive guard still runs all 49 tests. |
| `scripts/04b_r9_mutation_guard.py` | Add `release-owner-inputs-minimal.md` to the temp-copy file list so the mutation guard's harness invocation sees the new owner-sheet (otherwise T49 would fail because the file is missing). | Required so the mutation guard still runs all 49 tests. |
| `docs/gates/stage-11b-compliance-release-sync.md` | This file (overwrite of the R1 Gate report). | Updated gate report. |

No edits to `apps/`, `release contract`, `PRD`, `pricing`, `copy`, `control`, `Kanban`, or `Git` state. No deploy / DNS / email / payment / provider / indexing / public action.

## Exact test counts

| Check | R1 (`t_cc10144b` #172) | R2 (this run, #175) | Notes |
|---|---|---|---|
| Canonical structure validator (`validate_compliance_docs.py compliance-contract.md`) | PASS | PASS | unchanged |
| 04B-R3 negative harness (`scripts/04b_r3_negative_tests.py`) | **45 PASS / 0 FAIL** | **49 PASS / 0 FAIL** | +T46 `noindex,nofollow`; +T47 §8.1 / §11.1 / §13 sitemap contradiction guard; +T48 §8.1 / §11.1 / §13 `noindex` contradiction guard; +T49 unsafe Owner-sheet phrase guard |
| 04B-R9 mutation guard (`scripts/04b_r9_mutation_guard.py`) | PASS | PASS | both mutations (a) override-as-license-grant and (b) stage-07-before-Owner-G2 make the harness exit non-zero; production contract SHA-256 unchanged before and after mutation cycle |
| 04B-R9 false-positive guard (`scripts/04b_r9_falsepos_guard.py`) | PASS | PASS | all 3 false-positive candidates (FPR1 R2 buckets, FPR2 §2258B / §2258A(h), FPR3 `/24` CIDR) tolerated by T31; production contract SHA-256 unchanged |

Production contract SHA-256 (this run, unchanged across harness / mutation / false-positive runs): `bacb3f2aecdac59c8621ae2a402dffda422b750f7febf52ab7a3d296fe6f3d79`.

## Per-defect closeout (the four R2 semantic defects from `stage-11b-compliance-release-sync-independent-review-2.md`)

| ID | R2 defect | Closeout | File touched | Test now |
|---|---|---|---|---|
| R2-D1 | §8.1 first SEO bullet says "HTTP 200, no `noindex`, in `sitemap.xml`" while §8.1 SEO hold bullet + §8.1 SEO indexing hold + §13 all assume `public_indexing = false`. §13 says "MUST be in `sitemap.xml`". | §8.1 first SEO bullet split into two bullets: "**During `public_indexing = false`** (the current hold posture)" lists `noindex,follow`, empty sitemap, robots/llms.txt crawlable, no GSC/Bing/IndexNow submissions; "**Post-flip posture**" lists "no `noindex`" + legal URLs in `sitemap.xml` and is qualified with "NOT the current binding contract and MUST NOT be treated as live today" + "documented here for the §11.0 release-Gate reviewer only". §13 给苏运维 handoff rewritten: `sitemap.xml` HTTP 200 with **zero public-route URL entries**, legal URLs `MUST NOT` be in `sitemap.xml` until the Owner Gate flips `public_indexing`; the post-flip posture is qualified as documentation-only. | `compliance-contract.md` §8.1, §13 给苏运维 | T47 PASS, T48 PASS |
| R2-D2 | §8.1 SEO hold bullet body text `noindex,nofollow`; production contract must be `noindex,follow`. | §8.1 SEO hold bullet body rewritten to `noindex,follow` with explicit rationale: "the `nofollow` directive is NOT used — the page is held out of the index but links remain crawlable so engineers and reviewers can inspect outbound references". | `compliance-contract.md` §8.1 | T46 PASS |
| R2-D3 | `release-owner-inputs-minimal.md` contains ungrounded or misleading defaults (Cayman / England / Singapore; age-13 as GDPR/COPPA-equivalent; zero-cap; `§2258A(h)` as ordinary moderation retention; 13-month GA4 default; "ToS is enough" DPA; "Cloudflare Web Analytics self-hostable"; unverified simple R2 EU region switch). | Full rewrite into a fact-only decision card. The §2 Owner 必须回填的 **事实** table explicitly lists Owner inputs as **facts to provide, not recommendations to apply**, and the §2 column "苏盾能填的最小事实(若有)" carries **"无"** for every row — 苏盾 does not pre-fill any of: jurisdiction, governing law, mailbox fact state, DPA / data-residency fact state, analytics / region / R2 fact state, retention basis, refund basis, effective date, liability cap. The §3 苏盾的非法律 **产品策略** 推荐 section explicitly labels the launch-default minimum-age as **18+** (operational simplification), with the constraint that "不同辖区...有不同的儿童数据规则和年龄门槛和处理要求,最终数字必须由 Owner + 律师在每个目标辖区单独核对". The §3 "常见公开参考值" are explicitly framed as "**没有**被任何 statute / provider 文档 / 律师签字确认为适用于本服务" — not as legal defaults. The §5 不可越界事项 explicitly says "苏盾**不会**把任何'苏盾推荐默认值'标成'律师确认'或'provider 确认'". | `release-owner-inputs-minimal.md` (rewrite) | T49 PASS |
| R2-D4 | Missing deterministic guards for: contradictory legal-route indexability/sitemap clauses during hold; `noindex,nofollow`; non-empty sitemap requirements during hold; unsafe Owner-sheet phrases. | Four new tests added (T46 / T47 / T48 / T49, see "Exact test counts" table). T49 negation detection is clause-bounded (last `;` / `；` / `。` / `\n` in the 400-char back-window) so a leftover trailing "本卡不预先填任何一个" in the same cell does NOT retroactively negate a positive recommendation. RED-failure check: when T46 / T47 / T48 / T49 inputs are mutated (reintroduce `noindex,nofollow`, reintroduce `sitemap includes the routes` unqualified, reintroduce Cayman as a default, reintroduce `no \`noindex\`` on legal routes unqualified), all four tests fail. | `scripts/04b_r3_negative_tests.py` | T46 / T47 / T48 / T49 PASS |

## Side-effect boundary (no-side-effect statement)

This Gate performed:

- local reads of `docs/compliance/**` + `docs/gates/stage-11b-compliance-release-sync-independent-review-2.md` + `docs/gates/stage-11b-compliance-release-sync.md`,
- local reads of `scripts/04b_r3_negative_tests.py`, `scripts/04b_r9_mutation_guard.py`, `scripts/04b_r9_falsepos_guard.py`,
- local edits to `docs/compliance/compliance-contract.md` (surgical: §8.1 first SEO bullet split + post-flip qualifier; §8.1 SEO hold bullet `noindex,nofollow` → `noindex,follow` + rationale; §11.0 row 3 post-flip precondition; §11.1 check #10 hold-posture rewrite; §13 给苏运维 hold-posture rewrite) and `docs/compliance/release-owner-inputs-minimal.md` (full rewrite into fact-only decision card),
- local edits to `scripts/04b_r3_negative_tests.py` (added T46 / T47 / T48 / T49 + their test runners), `scripts/04b_r9_mutation_guard.py` (added `release-owner-inputs-minimal.md` to temp-copy list), `scripts/04b_r9_falsepos_guard.py` (same),
- local overwrite of `docs/gates/stage-11b-compliance-release-sync.md` (this file),
- local execution of `python3 scripts/04b_r3_negative_tests.py`, `python3 scripts/04b_r9_mutation_guard.py`, `python3 scripts/04b_r9_falsepos_guard.py`, `python3 .../validate_compliance_docs.py docs/compliance/compliance-contract.md` (all exit 0).

This Gate did NOT perform:

- any deploy, push, DNS change, domain binding, certificate provisioning, or production visibility change,
- any payment activation, live Stripe API key request, or live `fal.ai` inference call,
- any email routing, mailbox wiring, or smoke test against `support@restorephoto.org` / `privacy@restorephoto.org` / `legal@restorephoto.org` / `billing@restorephoto.org`,
- any analytics activation, consent-banner flip, or analytics-provider sign-up,
- any GSC / Bing / IndexNow / sitemap submission, noindex→index flip, or public crawl / index / submission API call,
- any external posting, directory submission, blog submission, social-media post, or PR,
- any third-party spend beyond the free / already-paid-for tiers,
- any real-user photo processing or `/contact` inbound handling beyond the current `PLANNED` posture,
- any independent reviewer self-acceptance — this Gate stays at `COMPLIANCE_RELEASE_SYNC_READY` and waits for an independent Compliance reviewer per §11.0.

## Final word

`COMPLIANCE_RELEASE_SYNC_READY` + `[DONE]`. Closing message: this is the compliance-side R2 semantic-consistency Gate; the R1 harness-only Gate (which closed seven known harness failures + two missing deliverables) is the accepted prerequisite; production / paid-delta defects from `t_1583c6a6` and the production paid-delta mechanical-close from `t_85f5991b` remain in their own lanes and must be closed separately. **The independent Compliance reviewer is the next required sign-off per §11.0 before the contract is `Contract_ACCEPTED` / `Compliance_GO`; this Gate does not self-accept that role.**