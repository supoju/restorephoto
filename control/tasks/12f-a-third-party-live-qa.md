# Stage 12F-A — Independent third-party live UX/content audit

Assignee: `suyy-pm`
Workspace: `/home/projects/face-photo-restorer`
Skill: `production-ux-content-qa`

## Authority and scope

Audit the CURRENT live noindex staging origin `https://restorephoto-staging.syaoyong.workers.dev` as an independent third party. Read-only: do not edit source, commit, push, deploy, mutate data, call paid providers, or change flags.

Owner-observed defects that must be reproduced, not assumed fixed:
1. `/refund` exposes internal artifacts such as `prd-v7.md §6.2`.
2. Home before/after slider moves but the visual result appears unchanged.

## Required work
1. Enumerate every live route from navigation, footer, sitemap and static surfaces.
2. Search rendered public text for internal filenames (`*.md`, `*.csv`, `prd-v*`), Gate/Stage/Owner/BA labels, code identifiers, data-contract/process language, placeholders, drafts, test-mode implementation notes and section cross-references that are not natural consumer copy.
3. For every page, record exact URL, verbatim evidence, severity, impact and consumer-language remediation.
4. Build promise → control → result evidence for Home slider. Record before and after URLs, downloaded file SHA-256, decoded dimensions and pixel-difference metrics. Exercise slider at 0/25/50/75/100 and verify actual revealed pixels/state, not merely event dispatch.
5. Inspect desktop and true 390x844 viewport, console/network, keyboard slider behavior, 404, robots, llms, favicon, noindex and canonical.
6. Do not trust existing reports. Treat current live bytes as fact source.

## Deliverable
Write only `docs/gates/stage-12f-third-party-live-qa.md`.
End with `[DONE] NO_GO` unless all visible internal residue is zero and the slider produces an obvious user-visible restoration difference. Do not modify any other file.
