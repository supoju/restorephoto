# Stage 12F-G2 — Manual frontend candidate Gate

Unassigned orchestrator-owned Gate. Do not dispatch.

Parent: frontend candidate `t_6f3ed67f`.

Before acceptance, the orchestrator must independently:
1. Read parent task, runs, log, diff and `docs/gates/stage-12f-frontend-candidate.md`.
2. Verify only allowed production files changed; accepted PNG hashes remain exact.
3. Verify TDD RED occurred before production edits and focused GREEN/full suite/build/typecheck/prerender all pass after final edit.
4. Render local Home and every legal route; scan body, meta, JSON-LD, HTML comments, robots and sitemap for public process residue.
5. Exercise slider at 0/25/50/75/100 on desktop and 390×844; verify exact underlying URLs, same geometry/crop, obvious face clarity change, keyboard control, no overflow, no console/network failures.
6. Verify `noindex`, canonical, custom 404 and fail-closed API boundaries remain unchanged.
7. Reject if `/og/brand.png` remains referenced, if old `hero-r3b` is rendered, if any accepted asset byte changed, or if test assertions were weakened.

On PASS, freeze an independent local Re-QA task for 苏策. This Gate does not authorize commit, push, deploy, DNS, indexing, payment, real data or public growth.