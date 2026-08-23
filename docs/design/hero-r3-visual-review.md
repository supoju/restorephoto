# Hero R3 visual review

- Stage: `06-asset-r3-faithful-hero-pair`
- Scope: one private Stitch old-photo asset; exactly two CodeFormer calls; no Stitch edits.
- Source canvas: `512x279`; provider returned `1880x1024` for both attempts. Before layers were deterministically resized from the complete source canvas to match.
- Call 1: `fidelity=0.8`, `upscale_factor=2`, `face_upscale=true`, seed requested `20260821`; response seed was not captured after the runner exited on an incorrect dimension assumption.
- Call 2: `fidelity=0.3`, same other fields, response seed `20260821`; safe response keys `image`, `seed`.
- Projected cost: `$0.0176`; exact call count: `2/2`.

## Visual review decision

**BLOCKED — no faithful after candidate accepted.** Both attempts preserve the broad portrait frame, clothing, seated pose, and neutral background, but materially alter the face: eyes become newly detailed and differently shaped, facial geometry and expression shift, and the apparent age/photorealistic rendering changes. These are identity-sensitive changes beyond scratch/detail restoration. The pair is rejected under the contract.

Artifacts remain private design assets only: `PRIVATE_DESIGN_ASSET`, `owner_override_not_licensed=true`, `NOT_PUBLIC_RELEASE_CLEARED`. No public upload, publication, Stitch edit, implementation, deployment, DNS, indexing, payment, or real-user data action occurred.
