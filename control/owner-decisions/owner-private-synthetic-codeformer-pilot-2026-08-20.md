# Owner Decision — Private Synthetic Image + CodeFormer Parameter Pilot

- project: `face-photo-restorer`
- decision_date: `2026-08-20`
- owner: hunter
- source: Telegram instruction in project topic
- authorization_type: `LIMITED_PRIVATE_PAID_API_PILOT`
- owner_override_not_licensed: `true`

## Authorized scope

Owner explicitly authorized the team to use the API key already stored in `/root/.hermes/.env` to:

1. call fal.ai model `openai/gpt-image-2` to generate synthetic, fictional, adult face-photo source assets;
2. create controlled degraded/blurred test inputs from those synthetic assets;
3. call `fal-ai/codeformer` on those synthetic inputs for a bounded private parameter pilot;
4. compare outputs, generate private contact sheets/metrics, recommend candidate parameters, and retain provenance-tagged asset candidates for later design review.

## Fail-closed execution cap

- Maximum GPT Image 2 generations: `4`.
- Maximum CodeFormer inference calls: `30`.
- Maximum total pilot spend: `$1.00 USD`; if projected/observable cost may exceed this cap, stop before the next request and return `WAITING_OWNER`.
- Synthetic adults only; no real user photos, no minors, no celebrity/public-figure likeness, no third-party family photos.
- Every input/output must have a provenance ledger entry, request model ID, parameters, timestamp, local hash and private asset path.
- Secrets may be loaded only from `/root/.hermes/.env`; never print, log, hash, copy or store `FAL_KEY` in project files, Kanban metadata or chat.

## Explicit non-authorizations

This decision does **not**:

- establish or represent a commercial license for CodeFormer;
- change `S-06 = LICENSED_BLOCKED_DEFAULT`, `S-16 evidence_status = BLOCKED`, or `owner_override_not_licensed=true`;
- authorize real-user images, production API integration, stage 07/08/09/10, payment activation, deployment, DNS, indexing, public release or marketing;
- authorize publication of generated or restored assets. The files are private design candidates only. Any later page use requires the applicable G2/G3 and compliance/public-release review.
- authorize the pilot to claim formal BA1 benchmark acceptance. The accepted benchmark contract requires at least 23 unique legal samples; this small pilot may recommend parameters but cannot freeze production quality thresholds.

## Required outputs

- reproducible request/degradation scripts with secrets excluded;
- synthetic source and blurred-input assets;
- CodeFormer output grid;
- provenance and parameter ledger;
- metrics/contact sheets;
- a plain-language recommendation and limitations report;
- independent manual Gate before any asset is handed to Stitch or described as benchmark-approved.
