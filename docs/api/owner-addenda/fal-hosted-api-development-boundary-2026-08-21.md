# Stage 07 Owner Addendum — fal hosted API development boundary

This addendum does not rewrite the accepted Stage 07 contract. It records a later Owner scope clarification for Stage 08 implementation.

- Owner decision: `control/owner-decisions/owner-g2-a1-fal-hosted-api-development-boundary-2026-08-21.md`
- Hosted endpoint: `fal-ai/codeformer`
- Integration model: server-side fal API adapter; no self-hosting or redistribution of CodeFormer source/weights
- Development: allowed with mocked/injected transport and zero spend
- Production/public calls: not authorized
- Release compliance: underlying S-Lab license versus fal hosted commercial authorization remains a mandatory G3 prerequisite

The accepted `restoration_release_enabled=false` value continues to describe **release authorization**, not whether local adapter code may exist. Stage 08 may implement the adapter while keeping production calls disabled until later Gates.
