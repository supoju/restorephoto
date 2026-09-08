# Synthetic RestorePhoto Test Images

Private, local-only generated test assets for RestorePhoto development. These files are not user uploads and are not intended for a public/source-controlled runtime asset directory.

## Approved assets (2026-08-30)

| Purpose | File | SHA-256 | QA outcome |
|---|---|---|---|
| Upload/restoration stress test | `restore-upload-synthetic-damaged-lighthouse.png` | `d5473873c8dd0cab2d86f767b4c9c6efcb17b9a4c0112122d746f5b2c82cd59d` | Single-frame synthetic image; no persons/faces or readable text, logos, watermarks, signatures, or split-panel composition. Clearly damaged/aged. |
| Second before/after slider source | `slider-demo-synthetic-cottage-before-v2.png` | `a6f2e4aaa8a9d279e6fa8d4b680b49cbdcccb124ebf33e1579eddce6fee91735` | Single-frame synthetic image; no persons/faces or readable text, logos, watermarks, signatures, or split-panel composition. Mildly aged/recoverable. |

Generation source: Hermes `image_generate` tool using the active FAL backend (FLUX 2 Klein 9B). Prompts explicitly required synthetic, no-person, no-text/no-watermark imagery. Final visual QA was performed after download.

These inputs remain separate from the existing public hero pair and do not change application source, deployment, or live runtime configuration.
