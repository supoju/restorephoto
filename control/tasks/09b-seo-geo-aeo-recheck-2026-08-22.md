# Stage 09B — SEO/GEO/AEO implementation recheck

Assignee: `suyy-arch`  
Skill: `seo-launch-workflow`  
Scope: read-only review; write only `docs/gates/stage-09b-seo-recheck.md`.

Review the accepted Stage 08 implementation against the frozen SEO/IA strategy and copy freeze. Inspect generated HTML/build artifacts and current browser evidence for route matrix, one-H1, title/meta, canonical/OG/schema, internal links, robots/indexability, sitemap/llms handling, FAQ visible/schema parity and AI-citable answer structure. This is pre-release: do not require or perform GSC/Bing submission, production HTTPS or domain binding. Explicitly list which checks cannot pass until `{Brand}` and `{final-domain}` are Owner-frozen and until noindex→index is atomically authorized. Classify P0/P1/P2 and output exactly one verdict: `SEO_GO_PRIVATE`, `SEO_NEEDS_REPAIR`, or `SEO_BLOCKED_OWNER_INPUTS`.

Do not edit implementation, create child tasks, deploy, change DNS, submit indexing, or perform public actions. End `[DONE]`, `[NEEDS_REVIEW]`, or `[BLOCKED]`.