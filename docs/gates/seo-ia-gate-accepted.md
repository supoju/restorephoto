# FPR-GS2 — SEO/IA Gate Accepted

- project_slug: `face-photo-restorer`
- stage: `02-seo-ia`
- gate_task: `t_beb3e9d4`
- accepted_worker_task: `t_06a39d49`
- accepted_repair_chain: `t_074f2959` → `t_1d30fbfe`
- reviewer: 大内总管 / `default`
- reviewed_at: `2026-08-16`
- verdict: `DONE_ACCEPTED`
- may_unlock: `03 PRD + model benchmark contract` only
- does_not_authorize: implementation, design, pricing, compliance, domain purchase, DNS, model/API spending, real-user images, deployment, payment, indexing, analytics, or public posting

## Accepted authority

The latest accepted SEO/IA authority is the artifact set after surgical rollback task `t_1d30fbfe`. The five unsupported keyword rows introduced by the earlier repair candidate are not authoritative and were removed.

## Independent evidence reviewed

The orchestrator independently reviewed:

- `hermes kanban show/runs/log t_06a39d49`
- `hermes kanban show/runs/log t_074f2959`
- `hermes kanban show/runs/log t_1d30fbfe`
- `docs/seo/seo-ia-strategy.md`
- `docs/seo/route-contract.csv`
- `docs/seo/keyword-page-map.csv`
- `docs/seo/brand-domain-candidate-ledger.md`
- `docs/seo/handoff-to-suyy-pm.md`

## Independent machine checks

### Route contract

- 27 data rows / 28 total rows
- 20 columns on every row
- duplicate URL patterns: 0
- forbidden routes accidentally indexable/in sitemap: 0
- private routes accidentally indexable/in sitemap: 0
- indexable pages missing from sitemap: 0
- `/robots.txt`, `/sitemap.xml`, `/llms.txt`: `indexable=no`, `in_sitemap=no`, `noindex_reason=ops-resource-not-html`

### Keyword/page map

- 22 data rows / 23 total rows
- 17 columns on every row
- duplicate keywords: 0
- non-UNKNOWN Volume/KD/CPC rows: 0
- unsupported scope-creep rows remaining: 0
- keywords assigned to forbidden routes: 0

### Cross-file consistency

- `/restore-old-photos` typo corrected consistently
- evidence date is `2026-08-16`
- homepage has one primary plus five frozen secondary queries
- no stale `six secondary` wording
- no `presumed high-overlap` or `univerbed` scope-creep wording remains
- operational resources are 200-returning crawl resources, not indexable HTML and not sitemap entries

## Semantic acceptance

Accepted decisions:

1. `/` owns the phase-1 Do intent for `face photo restorer` and its accepted overlapping near-synonyms.
2. Same-intent synonym routes remain forbidden; no thin canonical shells are authorized.
3. Phase-2 scenario, guide, and comparison pages remain unbuilt/noindex until their explicit capability or evidence gates pass.
4. Google US SERP, Volume, KD, CPC, real competitor output quality and identity-preservation performance remain unknown.
5. Identity preservation is a product principle and benchmark target, not a proven marketing claim.
6. Brand/domain candidates remain hypotheses only; availability, conflict, history and purchase are not decided.
7. Programmatic SEO remains forbidden in phase 1.

## Artifact hashes

- `seo-ia-strategy.md`: `8c0eb08f2746bbb5b90e316742005125dbd2515bcd8aa165230e0b557fa73fb3`
- `route-contract.csv`: `1fe936ae99ce60a5274781d1b423f0143116ce9f6da4e66b8e6b5ef20bdd0669`
- `keyword-page-map.csv`: `b2587b39213c8b70089dfac9c82731b838be2290ea65e2b44c31ff5b6cf529a6`
- `brand-domain-candidate-ledger.md`: `41ad6b5642676a1c03da00a03914878218b391f80d974c1896926efdb8da18b6`
- `handoff-to-suyy-pm.md`: `f151ca004abc504d82cb916261619ebaeeed9beb7cc340a012ab62659f4917ff`

## Downstream contract

苏策 must treat this Gate file and the current artifact hashes as the latest accepted authority. Historical repair candidate additions are superseded and must not be restored without new evidence and a new Gate.

`DONE_ACCEPTED`
