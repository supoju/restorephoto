# Original-size / 4096 production closeout

- Deployed code commit: `85f392664547cd5fade29ab1ac5b9c5fe778cc92`; local/origin branch SHAs matched before deployment.
- API current 100% version: `e321b8b7-2997-481c-b45e-b35dc5133323`.
- Site current 100% version: `c1fa6719-696d-4ee9-ba34-434f3fa9a82f`.
- Applied and read back migrations 0016/0017; historical jobs=4, quotes=4; all four jobs retained legacy policy. Foreign-key check empty; quick_check=ok. Historical estimated reserve 310000 micros retained, not reset.
- New provider submission temporarily paused and read back during migration; final pause=false. New checkout pause remains true. Existing invoice/webhook/renewal semantics were not changed.
- Approved local estimated operating ceilings deployed: USD5/UTCday and USD30 cumulative, shared across normalization/free/paid. Face reserve unit5000/outputMiPixel. Credits unchanged: Face1, OldPhoto4; free opportunity0.
- New input policy preserves actual dimensions through4096 longest edge, downsizes larger safe uploads proportionally, no input pre-upscale. New Face uses factor2 only through2048 and factor1 above2048, avoiding unnecessary8K generation. Whole-photo native4K geometry removes only padding. Existing20MB and source-safety limits remain.
- Single English chooser, plain rights statement without checkbox, top navigation, and per-tool credit disclosure included in frontend release.
- Build/prerender and deployment bundling succeeded. Production homepage, pricing and public catalog returned200. Production JS/CSS SHA256 matched built assets; both use max-age=0,must-revalidate.
- No new model quality/size comparison, real payment, or full regression was launched after Owner's stop instruction. Final geometry's already-finished focused run was50/50; prior469 full-backend result belongs to earlier geometry and is not a final full-regression claim. Independent budget review was interrupted, not passed.
- No new real OAuth/upload→Queue→provider→download end-to-end acceptance is claimed. New checkout remains held; monthly automatic renewal is not stopped by this local operating budget and needs a separate operating/payment-opening decision.
- Detailed control-plane/HTTP evidence: production-receipt.json; asset evidence: production-assets-readback.json. Private database backup is restricted to local scratch and is not committed.
