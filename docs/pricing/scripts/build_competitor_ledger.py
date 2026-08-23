#!/usr/bin/env python3
"""Build canonical competitor-pricing-ledger.csv with strictly 14 columns."""
import csv

HEADER = ["competitor","page_url","retrieved_date","classification","pricing_model",
          "free_tier","paid_lowest_tier","paid_packs","subscription","watermark",
          "refund_policy","login_wall","evidence_tier","notes"]

ROWS = [
    ("restorephotos.io (homepage)", "https://www.restorephotos.io/", "2026-08-18T11:51Z", "OFFICIAL_CLAIM", "free route only", "1 free restore behind Google sign-in", "N/A", "N/A", "N/A", "UNCONFIRMED", "UNCONFIRMED", "REQUIRED", "FACT", 'homepage says "100% free"; pre-restoration wall = Google sign-in (per /restore)'),
    ("restorephotos.io (entry flow)", "https://www.restorephotos.io/restore", "2026-08-18T11:51Z", "OBSERVED_UI", "free route only", "1 free restore behind Google sign-in", "N/A", "N/A", "N/A", "UNCONFIRMED", "UNCONFIRMED", "REQUIRED", "FACT", "page renders Google sign-in CTA only"),
    ("NPGEN Face Restoration", "https://npgen.com/tools/face-restoration", "2026-08-16 research + bot-blocked 2026-08-18", "OBSERVED_UI (research)", "free claim only", "free up to 5MB JPG/PNG/WEBP", "N/A", "N/A", "N/A", "UNCONFIRMED", "UNCONFIRMED", "CLAIMED_NO_ACCOUNT", "FACT", 'no current pricing page found; "hallucinates pores and iris details" first-party admission'),
    ("EzRemove Photo Restoration", "https://ezremove.ai/pricing/", "2026-08-18T11:51Z", "OFFICIAL_CLAIM", "hybrid (free daily + subscription + one-time)", "10 credits/day (free)", "Starter 100 credits/mo $7 ($0.07/credit)", "100/500/2000/5000 credits/mo ($7/$15/$36/$80); one-time 300/2000/5000 credits ($15/$58.90/$100)", "Monthly + Yearly tiers + one-time", "no watermark (multi-tool suite)", "UNCONFIRMED refund wording", "CLAIMED_NO_ACCOUNT (tool)", "FACT", "photo restoration = one of many tools; bundled"),
    ("The Photo Restore", "https://www.thephotorestore.com/", "2026-08-16 research evidence", "OFFICIAL_CLAIM", "credit + annual plan", "free trial UNCONFIRMED", "50 credits $15 one-time", "$48/$72/$96 annual plans UNCONFIRMED detail", "annual plans", "UNCONFIRMED", "UNCONFIRMED", "UNCONFIRMED", "FACT (research-tier)", "research-tier entry; not re-verified today"),
    ("Imagy Photo Restoration", "https://imagy.app/pricing/", "2026-08-18T11:51Z", "OFFICIAL_CLAIM", "freemium + subscription", "3 AI features / day shared pool", "Pro $4.99/mo (100 credits/mo); Pro+ $24.99/mo (600 credits/mo)", "N/A (subscription-only)", "Pro $4.99/mo and Pro+ $24.99/mo", "UNCONFIRMED (4/day shared pool)", "UNCONFIRMED", "OPTIONAL", "FACT", "AI features capped 3/day shared pool"),
    ("EzEnhancer", "https://ezenhancer.ai/pricing/", "2026-08-16 research evidence", "OFFICIAL_CLAIM", "freemium subscription", "10 credits/day (free)", "Starter $8/mo", "Pro $25/mo + Ultra $45/mo UNCONFIRMED detail", "monthly tiers", "N/A in retrieval", "UNCONFIRMED", "UNCONFIRMED", "FACT (research-tier)", "research-tier entry; not re-verified today"),
    ("ImageHub AI Photo Restoration", "https://imagehub.ai/ai-photo-restoration/", "2026-08-16 research", "OFFICIAL_CLAIM", "free claim only", "free claim", "N/A", "N/A", "N/A", "UNCONFIRMED", "UNCONFIRMED", "HUMAN_VERIFICATION_INTERSTITIAL", "FACT (research-tier)", "anti-bot gate observed"),
    ("EditThisPic Restore", "https://editthispic.com/edit/restore", "2026-08-16 research", "OFFICIAL_CLAIM", "free claim only", "free trial claim", "N/A", "N/A", "N/A", "UNCONFIRMED", "UNCONFIRMED", "UNCONFIRMED", "FACT (research-tier)", "low-confidence pricing"),
    ("Restore Photo co", "https://restorephoto.co/pricing", "2026-08-18T11:51Z", "OFFICIAL_CLAIM", "hybrid (subscription + one-time)", "no free preview", "Starter subscription $1/mo (2 credits); Standard $5/mo (15); Premium $14/mo (50)", "unclear from retrieval (Switch tab)", "subscriptions $1/$5/$14/mo", "no watermark claim", "UNCONFIRMED", "REQUIRED", "FACT", "1 credit per restore; research evidence mentions free basic but not on /pricing page today"),
    ("Refini", "https://refini.ai/pricing", "2026-08-18T11:51Z", "OFFICIAL_CLAIM", "hybrid (pay-as-you-go + subscription)", "no structured free; trial implied", "Starter $9.99 one-time (400+40 bonus credits; never expire)", "Value Pack UNCONFIRMED detail", "Creator Kit UNCONFIRMED detail; monthly subscription mentioned", "UNCONFIRMED", "100% refund for tech fail; 7-day window for quality (fees may apply)", "IMPLIED", "FACT (first-party page)", "credits never expire on one-time; subscription credits reset"),
    ("REVIVAL.photo", "https://revival.photo/pricing", "2026-08-18T11:51Z", "OFFICIAL_CLAIM", "one-time packs", "free watermarked preview", "1 Photo $7.49 (single digital download; no watermark)", "5 Pack $24.99 ($5.00/photo); 20 Pack $49.99 ($2.50/photo)", "paid only pack tiers", "no watermark on download (only preview watermark)", "UNCONFIRMED", "NO_ACCOUNT_CLAIMED", "FACT", "watermarked preview = free; paid pack = HD download"),
    ("RecolorLife", "https://www.recolorlife.com/", "2026-08-16 research", "OFFICIAL_CLAIM", "one-time packs", "UNCONFIRMED detail today", "$2.99 (3); $7.99 (12); $19.99 (35)", "paid-only; not subscription", "N/A", "UNCONFIRMED", "UNCONFIRMED", "NO_ACCOUNT_CLAIMED", "FACT (research-tier)", "48h delete claim observed in research; parity pricing adopted by us"),
    ("fal-ai/codeformer (own cost basis)", "https://fal.ai/models/fal-ai/codeformer + https://fal.ai/pricing", "2026-08-18T11:51Z", "OFFICIAL_CLAIM", "usage-based inference", "not consumer-facing", "USD 0.0021 / MP (output-based)", "N/A", "N/A", "N/A", "N/A", "ACCOUNT_REQUIRED", "FACT", "2x upscale default; ~476 standard 512x512 restores per $1; License badge = 'Check model page'"),
    ("fal.ai subscription (compare)", "https://fal.ai/pricing", "2026-08-18T11:51Z", "OFFICIAL_CLAIM", "subscription + serverless GPU", "N/A (developer API)", "N/A", "N/A", "enterprise contact sales required", "N/A", "N/A", "ACCOUNT_REQUIRED", "FACT", "Image models normalized to per-MP; Seedream $0.03; Kontext Pro $0.04; image APIs competitive"),
]

bad = [(i, r) for i, r in enumerate(ROWS, start=2) if len(r) != 14]
if bad:
    for i, r in bad:
        print(i, len(r), r)
    raise SystemExit("bad row widths")
with open("/home/projects/face-photo-restorer/docs/pricing/competitor-pricing-ledger.csv", "w", newline="") as f:
    w = csv.writer(f, quoting=csv.QUOTE_MINIMAL, lineterminator="\n")
    w.writerow(HEADER)
    for r in ROWS:
        w.writerow(r)
print(f"wrote {len(ROWS)} rows")
