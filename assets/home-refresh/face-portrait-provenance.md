# Homepage portrait comparison provenance

Task: `strat-2026-12-11-f11338fd` / `task_8845c8c6a1114e39b971`  
Baseline: `974bf76990604edc39f6361fb5be5b1dc8230b1f`  
Status: **Blocked — no approved portrait pair.**

## Candidate review

- `/assets/old-photo-western/american-portrait/` and the other whole-photo examples have generated inputs. `gpt-image2/manifest.json` records corresponding whole-photo restoration outputs, not a real old portrait processed in portrait mode. These examples remain in the separately labeled synthetic gallery.
- `/assets/hero-restore-v2/r9-*` is described as a synthetic portrait in `ToolWorkspace.tsx`. The `before-simulated-degraded` files are not unaltered originals. The historical 12F-B and 12F-B2 task records authorize work on a fictional input only; that authorization does not cover a new submission or a real portrait.
- `/assets/examples/face-details/` has image files, but the supplied repository records do not establish an authentic original, permission to process and publish it, or a matching output from the site's existing portrait workflow.

## Evidence needed to unblock

Provide an authentic old portrait with a stable source reference and documented permission to process and publicly display both the original and its derivative. Either provide a verifiable existing pair from the site's portrait workflow or authorize access to a non-production deployment of that workflow to run the exact original in `face` mode. Record the source, attribution and permission terms, the non-secret run reference, input and output hashes, and the mapping to the public display files. Confirm the two images depict the same portrait and disclose any display-only conversions. Do not record credentials, signed URLs, or private visitor material.

No qualifying pair or authorized non-production run access was supplied. The homepage's featured comparison slot shows guidance without displaying replacement images. When the pair is ready, use the existing comparison slot and ensure its accessible before-image label does not call the real original synthetic; `PhotoComparison` currently hardcodes that label for the synthetic gallery.
