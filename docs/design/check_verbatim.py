import json

# Verbatim substrings to check (from site-copy-freeze.md §4.1)
verbatim = {
    # Block 1 (Hero)
    "Hero H1": "Restore Old Face Photos with AI",
    "Hero subhead": "Improve clarity in blurry, faded, or damaged faces",
    "Primary CTA": "Try free weekly preview",
    "Secondary CTA": "See monthly plans",
    "Hero helper": "1 free preview per week \u00b7 no sign-up \u00b7 up to 1024px \u00b7 small watermark",
    "Hero safety": "AI restoration may add plausible details not in the original. The Service is not for ID, legal, or immigration use.",
    "Upload notice": "I confirm I have the right to upload and process this image. AI restoration may add plausible details not in the original. The Service is not for ID, legal, or immigration use.",
    # Block 2 (Before / After)
    "B2 H2": "See the difference",
    "B2 figcaption": "Synthetic / lab-validated / partner-provided sample. Results are best-effort restoration; identity is prioritized but not guaranteed.",
    # Block 3
    "B3 H2": "What is an AI face photo restorer?",
    "B3 body start": "An AI face photo restorer is a tool that uses a machine learning model to recover detail in human faces inside a digital photo.",
    # Block 4
    "B4 H2": "How it works",
    "B4 step1 H3": "Upload a photo",
    "B4 step1 body": "Choose a JPG, PNG, or WEBP that contains a face. The free weekly preview works without an account.",
    "B4 step2 H3": "We restore the face",
    "B4 step2 body": "The model is configured to prioritize identity preservation by default.",
    "B4 step3 H3": "Compare and download",
    # Block 5
    "B5 H2": "Identity preservation, by design",
    "B5 subhead": "Default strength is Faithful \u2014 built to keep who the person looks like.",
    "B5 Faithful": "Prioritizes identity. Best for old family photos where who the person is matters most.",
    "B5 Balanced": "A middle ground between identity and surface detail. Available with a paid plan if benchmark thresholds permit.",
    "B5 Creative": "Prioritizes surface detail and may add plausible details not present in the original. Identity may drift. Use only when you are okay with that.",
    # Block 6
    "B6 H2": "Common uses",
    "B6 bullet1": "Restoring a grandparent's wedding photo",
    "B6 bullet4": "Trying to read a face in a damaged print before deciding whether to send it to a professional restorer",
    # Block 7
    "B7 H2": "What's coming after launch",
    # Block 8
    "B8 H2": "Your photo stays yours",
    "B8 bullet1": "We do not use your photos to train our or any third-party AI model.",
    "B8 bullet3": "You can delete your photo and result at any time from the result page or by using the form on the Contact page.",
    # Block 9
    "B9 H2": "Honest limits",
    "B9 bullet1": "AI restoration may add plausible details not in the original.",
    "B9 bullet2": "Identity is prioritized, not guaranteed.",
    "B9 bullet4": "The Service is best-effort restoration; it is not for ID, legal, immigration, or forensic use.",
    # Block 10 (FAQ)
    "B10 H2": "Frequently asked questions",
    "FAQ A1": "An AI face photo restorer is a tool that uses a machine learning model to recover detail in human faces inside a digital photo. {Brand} is designed to improve clarity while prioritizing identity preservation. AI restoration may add plausible details not in the original.",
    "FAQ A2": "{Brand} sends the uploaded photo through an AI model trained on face-image restoration. The default mode prioritizes identity preservation. The result is a best-effort restoration, not a forensic image.",
    "FAQ A3": "The default mode is designed to prioritize identity. AI restoration may still add plausible details not in the original. Identity is prioritized, not guaranteed.",
    "FAQ A4": "The current release restores a single photo at a time. Multi-face selection and per-face retry are planned for a later release.",
    "FAQ A5": "The current release outputs in the same color mode as the input. A black-and-white-keep option and a natural-colorize option are planned for a later release.",
    "FAQ A6": "Yes. One free preview per week, per IP, no sign-up, up to 1024px with a small watermark. HD download without watermark requires a monthly or annual plan.",
    "FAQ A7": "Retention period is published on the Privacy page. Free preview history is not retained. You can delete a photo and result at any time from the result page or the Contact form.",
    "FAQ A8": "No. We do not use your uploaded or generated photos to train our or any third-party AI model.",
    "FAQ A9": "The job is marked low confidence or refused. Failed, timed out, and rejected jobs are never charged. You can try another photo or different strength tier.",
    "FAQ A10": "JPG, JPEG, PNG, and WEBP. Maximum file size and pixel limits are published on the Privacy page. Files outside those limits return a friendly message and are not processed.",
    # Block 11
    "B11 H2": "Need more than the free preview?",
    "B11 body": "Plans start at $4.99 per month. Credits refresh monthly and never roll over. Failed jobs are never charged.",
    "B11 CTA": "See plans",
    # Block 12
    "B12 H2": "Key facts",
    "B12 fact 1": "{Brand} is an AI face photo restoration tool for blurry, faded, or damaged faces in old family photos.",
    "B12 fact 7": "We do not use your uploaded or generated photos to train our or any third-party AI model.",
    "B12 fact 8": "Last updated: 2026-08-20.",
    # Block 13
    "Footer safe-hat": "Designed to prioritize identity. AI may add plausible details not in the original.",
    "Footer microcopy": "\u00a9 {Year} {Brand}. All trademarks belong to their owners.",
    # Forbidden
    "FORBIDDEN: 2024": "2024",
    "FORBIDDEN: fixed 2026 footer substitution": "© 2026",
    "FORBIDDEN: Archival Restoration Desk": "Archival Restoration Desk",
    "FORBIDDEN: CodeFormer": "CodeFormer",
    "FORBIDDEN: fal.ai": "fal.ai",
    "FORBIDDEN: OpenAI": "OpenAI",
    # Placeholders
    "Placeholder {Brand}": "{Brand}",
    "Placeholder {Year}": "{Year}",
    "Placeholder {max-mb-pending-Owner}": "{max-mb-pending-Owner}",
    "Placeholder {max-pixel-pending-Owner}": "{max-pixel-pending-Owner}",
}

def check(html, label):
    print(f"\n=== {label} ({len(html)} chars) ===")
    pass_count = 0
    fail = []
    for name, needle in verbatim.items():
        is_forbidden = name.startswith("FORBIDDEN")
        present = needle in html
        if is_forbidden:
            ok = not present
            marker = "[FORBIDDEN OK]" if ok else "[FORBIDDEN LEAK!]"
        else:
            ok = present
            marker = "[PASS]" if ok else "[FAIL]"
        if ok and not is_forbidden:
            pass_count += 1
        elif not ok and is_forbidden:
            pass_count += 1
        else:
            fail.append((name, needle))
        if not ok:
            print(f"  {marker} {name}: needle={needle[:80]!r}")
    print(f"  Required passes: {pass_count}/{len(verbatim)}")
    if fail:
        print(f"  Failed count: {len(fail)}")
    return fail

with open('/tmp/stitch-r1/desktop-r2.html') as f:
    d = f.read()
with open('/tmp/stitch-r1/mobile-r2.html') as f:
    m = f.read()

d_fail = check(d, "DESKTOP r2")
m_fail = check(m, "MOBILE r2")

summary = {
    "desktop_pass": len(verbatim) - len(d_fail),
    "desktop_fail": [{"name": n, "needle": s[:120]} for n, s in d_fail],
    "mobile_pass": len(verbatim) - len(m_fail),
    "mobile_fail": [{"name": n, "needle": s[:120]} for n, s in m_fail],
    "total_required": len(verbatim),
}
print("\n=== SUMMARY ===")
print(json.dumps(summary, indent=2))
