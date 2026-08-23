# Stage 08B-R2 — fal adapter schema and fail-closed repair

## Identity
- Assignee: `suyy-back`
- Skills: `backend-auto-site-cloudflare-workers`, `test-driven-development`
- Accepted authority parent: Owner G2-A1 `t_e7c547d8`
- Supersedes candidate execution of review-blocked task `t_edab4a57`
- Write boundary: `apps/worker/` and `docs/implementation/backend/` only

## Independent Gate findings
The local suite is green (11/11), but current tests encode a wrong provider contract.

First-party authority retrieved 2026-08-22:
- `https://fal.ai/models/fal-ai/codeformer/llms.txt`
- `https://docs.fal.ai/model-endpoints/queue`

Required corrections:
1. `fidelity` is a numeric float with provider default `0.5`, not the strings `faithful|balanced|creative`. Enforce the documented numeric range 0.0–1.0.
2. `upscale_factor` is numeric/float with provider default `2`. Preserve the frozen product preset boundary by using the exact accepted numeric preset(s) from current Owner/API/benchmark authorities; do not invent a provider enum. If only `2` is currently accepted, enforce exactly `2` and document that product restriction separately from the provider schema.
3. Preserve the five-field outbound allowlist required by Owner G2-A1: `image_url`, `fidelity`, `upscale_factor`, `face_upscale`, `seed`. Do not add `aligned` or `only_center_face` without a later contract amendment.
4. Preserve REST queue paths:
   - submit `POST https://queue.fal.run/fal-ai/codeformer`
   - status `GET .../requests/{request_id}/status`
   - result `GET .../requests/{request_id}`
5. Unknown/empty provider states must fail closed rather than becoming indefinitely `processing`. Add explicit tests for unknown state, malformed completed response, completed-with-error, 401/403, 429, 5xx/timeout and secret non-disclosure.
6. Keep `FAL_KEY` server-only and `Authorization: Key <key>` only inside the injected server transport request. Never log or expose it.
7. No real network calls, credentials, spend, deploy, resources or real-user data.
8. Update backend evidence with first-party URLs, retrieved date, exact tested input values, and the difference between provider schema and product preset restrictions.

## Acceptance
Run `npm test`, `npm run lint`, and `npm run build`. Return `[DONE_CANDIDATE]`, `[NEEDS_REVIEW]`, or `[BLOCKED]` with exact counts and changed files. Do not edit Kanban/control status files.