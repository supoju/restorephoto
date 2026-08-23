# Stitch UI R2 Evidence — Authenticated UI Targeted Repair

- task: `t_7b38c821`
- stage: `06A-R2-authenticated-stitch-ui-repair`
- project: `projects/4545679284011617135`
- visibility: `PRIVATE`
- route scope: `/` Home only
- model/profile preflight: `hermes config get model` returned `default: gpt-5.6-luna`; `hermes config get provider` returned `provider: openai-codex`. No OAuth material printed. The CLI config did not expose a separate reasoning-effort field; this run is under the task-pinned `medium` requirement.
- production actions: none
- paid/product model calls: none

## Authenticated UI evidence

The existing Chrome tab at `https://stitch.withgoogle.com/projects/4545679284011617135` was reachable through the running Chrome CDP endpoint `127.0.0.1:9222`; no clean browser was launched. The Stitch Canvas showed the private project and the latest long-scroll targets, including Desktop `e25850f6706d42a4ac144adb6a209ae8` and Mobile `ad17120dd54f482c82e784f8f2911c6f`. The Mobile candidate was selected in the authenticated UI.

## Bounded edit attempt

One bounded AI edit was submitted against the selected Mobile target, limited to Blocks 4–12 and exact frozen copy. The resulting authenticated UI preview (new `about:srcdoc` frame) visibly contained only the Hero, Before/After, Definition, a Pricing section, two FAQ pairs, and Footer. It also rewrote frozen copy with unsupported claims/values, including `advanced machine learning models`, `Max 5 MB`, `up to 4000 px`, and paraphrased definition/FAQ text. This fails the one-targeted-retry criterion; no second broad regeneration was attempted.

## Direct code-edit check

The authenticated UI exposed `查看代码` / code view for the selected screen. The editor announced `Cannot edit in read-only editor`; therefore exact HTML replacement was unavailable. No code was changed through the read-only editor.

## Stitch readback

Independent MCP readback after the UI attempt:

- Project remains `projects/4545679284011617135`, PRIVATE.
- Existing design system remains `assets/2468165404121442087`; tokens unchanged: LIGHT, Newsreader, Work Sans, Public Sans, ROUND_EIGHT, `#a6533c`, `#3e7c7b`, `#7a6a52`, `#f4efe6`.
- Project Canvas thumbnail remains `projects/4545679284011617135/files/31d541ee9ae84f75b9066d2cc064969d`.
- Existing screen IDs remain unchanged; no new persisted replacement ID was returned by MCP after the UI preview.
- Mobile R1 source `ad17120dd54f482c82e784f8f2911c6f` remains 780×9386 with HTML resource `projects/4545679284011617135/files/b7585e85713948819b6ad033da8bb196`.
- Desktop R1 source `e25850f6706d42a4ac144adb6a209ae8` remains 2560×11678 with HTML resource `projects/4545679284011617135/files/27b1b417fa14472081fded365cd0470f`.

## Verbatim checker

Corrected checker: `docs/design/check_verbatim.py`

Executed command: `python3 docs/design/check_verbatim.py`

Observed output:

- DESKTOP r2: `24/63`
- MOBILE r2: `14/63`
- The checker reports forbidden-string failures for the existing downloaded R2 HTML resources where legacy values remain; these are not accepted as final design truth.

## Gate verdict

`[BLOCKED]` — authenticated UI was reachable, but the bounded AI edit still rewrote frozen copy and omitted required Mobile blocks; direct code editing was read-only; MCP readback did not show a persisted canvas/source replacement. Existing R1 IDs remain `auditOnly=true` / `mustNotImplement=true`; Pilot canvas IDs remain the only authoritative canvas-mounted IDs. Preserve `PRIVATE_DESIGN_CANDIDATE`, `NOT_PUBLIC_RELEASE_CLEARED`, and `owner_override_not_licensed=true` in downstream handoff metadata.

Next required decision: Owner / orchestrator chooses a UI with writable source-code editing or accepts the Pilot/Frontend fallback. No production, payment, DNS, public release, or real-user-data action is authorized.
