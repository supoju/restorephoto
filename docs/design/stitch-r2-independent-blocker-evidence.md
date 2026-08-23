# Independent R2 Blocker Evidence — Authenticated Stitch UI

- Date: 2026-08-20
- Worker task: `t_7b38c821`
- Independent Gate: `t_ada514d6`
- Project: `projects/4545679284011617135` (PRIVATE)
- Verdict: `BLOCKED_NEEDS_OWNER`

## Independent live readback

The orchestrator reconnected to the existing Chrome CDP endpoint and captured the current authenticated Stitch project UI after the worker stopped. The UI is in the screen code-view modal. It exposes only `复制代码` / Copy code and displays the explicit editor message:

```text
Cannot edit in read-only editor
```

Evidence:

```text
docs/design/evidence/stitch-ui-r2-readonly-code-2026-08-20.png
```

The visible source still contains paraphrased/internal wording such as `archival restoration`, so the source is not accepted as frozen-copy truth.

The live Chrome target inventory also contains the project plus multiple `about:srcdoc` preview frames. The latest Mobile preview is `390 x 4693` with partial text; this is preview evidence only, not a persisted Stitch Screen ID or Canvas replacement.

## Worker result corroborated

- Selected existing Mobile R1: `ad17120dd54f482c82e784f8f2911c6f`.
- One bounded Blocks 4–12 AI edit produced an incomplete/paraphrased preview and unsupported values (`Max 5 MB`, `up to 4000 px`).
- No new persisted Screen ID was returned.
- Existing downloaded candidates remain:
  - Desktop `e25850f6706d42a4ac144adb6a209ae8`: corrected validator `24/63`.
  - Mobile `ad17120dd54f482c82e784f8f2911c6f`: corrected validator `14/63`.
- Neither candidate is accepted for implementation.

## Decision boundary

Changing the model did not remove the Stitch product limitation: generated UI copy is non-deterministic and code view is read-only. Another identical AI-edit retry would violate the task's fail-closed rule and likely create more preview/candidate duplication without exact-copy persistence.

No downstream stage is unlocked. Owner must choose whether Stitch becomes a visual-layout-only reference while frozen Copy remains the sole content authority, or whether to stop/dissolve the Stitch design path.
