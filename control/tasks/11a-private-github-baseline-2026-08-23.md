# Task — Create private GitHub repository baseline

Project root: `/home/projects/face-photo-restorer`
Owner authorization: `control/owner-decisions/owner-domain-paid-preparation-github-2026-08-23.md`
Target: `https://github.com/supoju/restorephoto`
Visibility: **private**

## Goal

Create a safe Git baseline and push the current project to the Owner's `supoju` organization. This task is authorized to create the private repository and push source. It is not authorized to deploy, modify DNS, activate payment, set secrets, enable public indexing, submit GSC/Bing/IndexNow, process real-user images, or make the repository public.

## Required checks before first add/commit

1. Inspect the narrow project root and write a complete `.gitignore` before `git add`.
2. Exclude `.env*` except safe examples, credentials, tokens, private keys, logs, caches, `node_modules`, build outputs, temporary browser profiles, local databases, coverage, screenshots/evidence that are unnecessary for source delivery, and tool workspaces.
3. Scan tracked-candidate text for likely secrets and redact/remove any real secret before staging. Do not print secret values.
4. Curate the repository as a reproducible source project: retain source, package locks, migrations/config templates, tests, canonical product/docs/contracts needed by the team; avoid committing bulky generated evidence or runtime artifacts.
5. Add a concise root README only if none exists, accurately stating private/incomplete status and local test commands. Do not claim the site is live.

## Git/GitHub actions

- Initialize Git at exactly `/home/projects/face-photo-restorer` with branch `main`.
- Set origin to `https://github.com/supoju/restorephoto.git`.
- If the remote does not exist, create `supoju/restorephoto` as **private**.
- Create one baseline commit and push `main`.
- Do not add GitHub Actions deployment workflows or repository secrets in this task.

## Verification

Return:

- exact repository URL and visibility read back via `gh repo view`;
- full commit SHA read back from Git;
- tracked file count and staged/commit stat;
- secret scan result without exposing values;
- `git status --short --branch` after push;
- confirmation origin/main points at the same SHA;
- explicit confirmation that no deploy, DNS, payment, indexing/search submission, public visibility change, or secret upload occurred.

End `[DONE]`, `[NEEDS_REVIEW]`, or `[BLOCKED]`.
