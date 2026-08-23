# Task — Stage 11B accepted private Git checkpoint

Assignee: 苏运维 / `suyy-ops`
Accepted authority: `docs/gates/stage-11b-independent-acceptance.md`
Remote: private `supoju/restorephoto`, branch `main`
Owner authorization: private commit/push already granted; public visibility/deploy/DNS remain forbidden.

1. Re-read current local/remote SHA and verify remote remains PRIVATE/default main.
2. Audit the full untracked/modified set before staging. Exclude secrets, `.env*`, local DB/cache/temp/build/test evidence, credentials and oversized binaries; preserve known synthetic secret fixtures only when clearly validator test data.
3. Run the accepted Stage 11B contract/copy/compliance validators and capture exit codes. Do not edit accepted contract/copy/compliance artifacts except `.gitignore` if a genuine unsafe path must be excluded.
4. Stage only intended source/control/docs/scripts. Inspect staged name/status and stat before commit.
5. Commit with a Stage 11B private-contract checkpoint message and push `main` to `origin`.
6. Native readback: remote Private, default main, local HEAD equals `origin/main` and GitHub branch SHA, clean working tree, no Actions secrets/workflows unexpectedly created.
7. Write `docs/gates/stage-11b-private-git-checkpoint.md` before staging or include it in the same commit. Do not create release/tag/deploy/PR, change visibility, DNS, payment, provider, indexing or external state beyond the private Git commit/push.

Finish `STAGE_11B_PRIVATE_GIT_CHECKPOINT_READY` + `[DONE]` with full SHA and tracked-file safety summary; never print credential values.
