# Owner G2-A1 — fal.ai hosted API development boundary

- Date: 2026-08-21
- Owner: hunter
- Status: ACCEPTED
- Scope: development-stage clarification; does not authorize release or spend

## Owner decision

The product integrates the fal.ai hosted endpoint `fal-ai/codeformer`. It does not download, self-host, deploy, redistribute, or expose the original CodeFormer source code or model weights.

The Owner observed that the current fal.ai endpoint is marked `Commercial use`. Development may therefore continue using the fal hosted API architecture. The relationship between the original S-Lab CodeFormer license and fal's hosted commercial authorization remains a pre-release compliance confirmation item, not a current development blocker.

## Development implications

Stage 08 may implement:

- a server-side fal provider adapter for `fal-ai/codeformer`;
- queue submit/status/result or webhook-compatible boundaries;
- server-side `FAL_KEY` secret binding;
- request/response schema mapping;
- mocked/injected transport tests with zero real network calls and zero spend;
- provider status/error mapping and idempotent settlement after durable success.

Correct current endpoint input fields:

- `image_url`
- `fidelity`
- `upscale_factor`
- `face_upscale`
- `seed`

The API key must never be exposed to browser/client code. fal's API documentation recommends a server-side proxy when integrating from web applications.

## Still prohibited in the current Gate

- real fal API calls or spend;
- production secrets;
- deployment, DNS, indexing, payment activation, real-user data, or public release;
- downloading, self-hosting, deploying, or redistributing CodeFormer source/model weights;
- representing the S-Lab-to-fal authorization chain as independently closed.

## Release Gate condition

Before G3/public release, Compliance must preserve evidence of:

1. fal endpoint `Commercial use` label and applicable fal terms at the decision date;
2. whether fal's hosted commercial authorization covers this endpoint despite the underlying S-Lab license;
3. any attribution, use restriction, geography, data-processing, retention, or model-output conditions;
4. a fail-closed response if those documents cannot support public commercial use.

Until that pre-release check, the integration may be implemented and tested locally with mocked transport, but no production call is authorized.
