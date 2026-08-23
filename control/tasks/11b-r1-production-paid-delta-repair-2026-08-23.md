# Task — Production/paid delta focused repair R1

Assignee: 苏策 / `suyy-pm`
Parent authority: accepted private GitHub Gate `t_259bbcee`
Independent findings: `docs/gates/stage-11b-production-paid-delta-independent-review-1.md`
Write boundary: `docs/release/**` only

Continue from the current candidate. Surgical repair only:

1. Freeze brand `RestorePhoto` and final domain `restorephoto.org` now; remove `{Brand}` / `{final-domain}` as implementation placeholders from current release contract/handoff/matrix. Domain knowledge does not authorize deployment/indexing.
2. Make SEO hold real: while `public_indexing=false`, every HTML route emits `noindex,follow`; sitemap.xml is HTTP 200 but contains zero public URL entries; robots.txt and llms.txt remain HTTP 200/crawlable; no GSC/Bing/IndexNow/sitemap submission call or task. Later Owner Gate atomically flips allowed HTML meta and sitemap URLs.
3. Remove stale S-06 hosted fal authorization-chain blocker. Hosted fal API use is commercially usable; retain only no download/self-host/modify/redistribute and separate live provider-spend Gate.
4. Fix all CSV quoting/width defects; every row must have exactly the header width. Preserve 143 IDs unless an explicit mutation row is added, then document count.
5. Add and wire `np.session.missing_turnstile_siteverify_call` or remove every claim that it exists. Preferred: implement it and demonstrate rejection.
6. Remove Analytics `page_path` and URL path/query. Use coarse `page_group`/`route_class`, preserve privacy-safe `referrer_host` and coarse UTM fields.
7. Fix handoff commands from `apps/web`/`apps/worker` to use correct `../../docs` and `../../scripts` paths; independently execute path-existence probes.
8. Make implementation unlock depend on accepted compliance release-sync Gate; remove stale compliance status prose.
9. Preserve all external booleans false and do not add routes/features/prices.

Update validator and mutations to enforce each item. Run green validator, every mutation, Stage 07 validator and strict CSV width/duplicate checks. End `PRODUCTION_PAID_DELTA_READY` + `[DONE]` only if all pass. No app/control/compliance/pricing/PRD/Git edits or external action.
