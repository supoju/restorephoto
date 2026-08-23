# Owner Decision — Continue Authenticated Stitch UI Targeted Repair

- Date: 2026-08-20
- Owner: hunter
- Decision source: Telegram instruction in Face Photo Restorer project topic
- Decision: `GO_AUTHENTICATED_STITCH_UI_REPAIR`

## Authorized

- 苏设计 (`suyy-design`) may use the server's already-authenticated Chrome/Stitch session for targeted edits inside the existing PRIVATE project `projects/4545679284011617135`.
- Target only the latest R1 long-scroll Home candidates:
  - DESKTOP `e25850f6706d42a4ac144adb6a209ae8`
  - MOBILE `ad17120dd54f482c82e784f8f2911c6f`
- Repair section-by-section and paste exact frozen copy when the UI exposes a direct text/code editor.
- MCP may be used for readback and verification, not for creating another project or design system.

## Not authorized

- No new Stitch project or design system.
- No unrelated project/screen edits and no routes beyond Home `/` Desktop/Mobile.
- No model API, production inference, real-user photo, frontend/backend implementation, deployment, DNS, indexing, payment, or public publication.
- No password, OAuth prompt, permission dialog, OTP or CAPTCHA handling by an Agent. Stop and request Owner takeover if encountered.

## Gate

The repair does not pass merely because screens look longer or the Worker reports `[DONE]`. Final acceptance requires independent readback of final screen IDs, visible screenshots, HTML resources, Canvas presence, corrected frozen-copy validator, exact safe-hats/placeholders, and no forbidden user-facing labels. After acceptance the pipeline still stops at Owner G2.
