# Manual Gate — GitHub baseline verification

Independently verify the exact current repository state after the GitHub worker finishes:

- native GitHub repository exists at `supoju/restorephoto` and is private;
- local origin URL, `main`, local HEAD and remote `origin/main` SHA match;
- no secret values, `.env`, private keys, credentials, runtime DBs, node_modules, build output, or excessive generated QA/browser evidence are tracked;
- source, lockfiles, migrations/config templates, tests and required reproducibility docs are present;
- Git status is clean after push;
- no deployment workflow, repository secret, DNS, payment activation, indexing/search submission, public visibility change, or production action occurred.

Only after this Gate passes may the orchestrator dispatch shared-workspace release-contract writers.
