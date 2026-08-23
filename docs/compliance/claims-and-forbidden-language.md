# Claims & Forbidden Language — Face Photo Restorer

> Status: 苏盾 (Compliance) draft. Mirror of upstream `docs/prd/prd-owner-review.md` §5.5, §10.4, §15.1–§15.3 and `docs/seo/seo-ia-strategy.md` §8.4. Owner and 苏笔 (Copy) must both use this list. 苏设计 (Visual) must also honor §3 of this file. The lists are not exhaustive; absence of a phrase from this list does NOT make it safe to use.

## 0. Document control

- Effective date: `pending-Owner-Release-Gate`
- Last updated: `2026-08-18`
- Owner of record: `suyy-devops` (苏盾)
- Mirror sources: PRD §5.5 NOT-DO, §10.4 license, §15.1 tone, §15.3 forbidden visual patterns; SEO §8.4 trust / claim risks

## 1. Hard-banned phrases (anywhere user-facing: copy, FAQ, schema, OG, ad, schema, alt, llms.txt, Key Facts block)

The following are FORBIDDEN in any user-facing text. They are not "tone problems" — they create legal exposure (false advertising, deceptive practice, identity fraud implication) regardless of intent.

| Banned phrase | Why banned | Safe replacement |
|---|---|---|
| `100% accurate` | Implies warranty; AI restoration is probabilistic | `designed to prioritize identity` |
| `100% free` | Implies unconditional free use; conflicts with credits / paid downloads | `free preview` (only if true) |
| `100% identity preserving` | Same as 100% accurate | `designed to prioritize identity` |
| `perfect restoration` | Implies deterministic perfection | `best-effort restoration` |
| `forensic` / `forensic-grade` / `forensic-level` | Implies evidence-grade identity; misuses a regulated term | `best-effort` |
| `military-grade` / `government-grade` | Borrowed authority; irrelevant to consumer photo restoration | (do not use) |
| `guaranteed` (without clearly defined remedy) | Implies warranty | (do not use) |
| `unlimited` (free or restoration count) | Conflicts with cost / retention / queue limits | (do not use) |
| `always free` | Conflicts with credits / paid downloads | (do not use) |
| `always works` | Implies deterministic success | (do not use) |
| `official` (when applied to a third-party model, dataset, brand, or person) | Implies affiliation / endorsement not present | (use specific entity name) |
| `endorsed by` / `approved by` / `certified by` (without written authority) | Implies third-party endorsement not present | (do not use) |
| `works on every photo` / `works on all faces` | Overstates scope; ignores fairness gaps | (do not use) |
| `restore any photo` / `unblur any photo` | Overstates scope; implies universal capability | (do not use) |
| `regain your identity` | Identity-fraud risk; sensitive phrasing | `improve clarity of faces in the photo` |
| `guaranteed identification` / `ID verification` / `passport-ready` | Implies legal-grade identity output | (do not use; product is NOT for ID) |
| `medical-grade` / `clinical-grade` | Borrowed authority in a regulated domain | (do not use) |
| `the only AI` / `the best AI` | Comparative claim without auditable evidence | (do not use) |
| `instant` (for restoration that takes seconds to minutes) | Sets timing expectations we cannot meet on every device | `fast` (with no numeric promise) |
| `no signup` | Implies never; we may need to require signup for paid downloads | `preview without signup` (only for the preview path) |
| `no data collected` | Categorically false once analytics / cookies / logs exist | `we collect only what we explain in /privacy` |
| `your data is never shared` | Conflicts with payment processor, Cloudflare, moderation provider | `we share only with the providers listed in /privacy` |
| `training-free` (without definition) | Ambiguous; many providers reserve the right | `we do not use your photos to train our model` (only if true) |

## 2. Conditional phrases (require Owner + lawyer + benchmark sign-off)

These phrases are not banned outright, but require evidence on file before they can be used.

| Phrase | Required evidence | Owner / 04B check |
|---|---|---|
| `identity preserving` | `benchmark-report-v6.md` Faithful-tier identity-similarity pass + `docs/prd/prd-owner-review.md` §10 thresholds frozen | 苏策 benchmark + 苏盾 marketing claim check |
| `designed to prioritize identity preservation` | Default tier (Faithful) is locked to identity-priority configuration | Default allowed once BA1 is signed |
| `AI may add plausible details not in the original` | UI surfaces this on every job | Allowed by default; mandatory whenever the result is shown |
| `high fidelity` | Same evidence as `identity preserving` | Same as above |
| `natural` (in reference to the result) | Same evidence as `identity preserving` | Same as above |
| `better than [competitor]` | Red-team data with auditable metrics | 苏策 benchmark + 律师 + Owner |
| `CodeFormer`-named | Allowed only as a model identifier (e.g. `model_id: fal-ai/codeformer`); never in marketing copy implying affiliation | 苏盾 license check + 04A model-selection check |
| `OpenAI`-named | Allowed only as a provider identifier; never in marketing copy implying endorsement | 苏盾 license check |

### 2.1 Legal-vs-marketing split — provider / model name allowlist

The legal pages (`/privacy`, `/terms`, `/refund`, `/contact`, `/about`) are a **legal-required disclosure** surface, not marketing. They may name the exact processor / model identifiers where necessary to disclose who actually handles user data, paired with the binding limitations / pending-Owner / fail-closed / `BLOCKED` posture. The marketing surface (`/`, `/pricing`, `/faq`, hero copy, CTAs, OG, ad copy, blog, llms.txt) remains under the §1 hard-banned and §2 conditional rules: it may NOT use the same identifiers in marketing language (e.g. `backed by OpenAI`, `CodeFormer-powered`).

| Identifier | Legal surface — allowed in | Marketing surface — forbidden phrasing | Required pairing in legal text |
|---|---|---|---|
| `OpenAI omni-moderation-latest` | `/privacy` §7 (content moderation), `/terms` §7, `/privacy` §8.4 (provider identification), `/contact` §10 / §14 (legal contact). | `backed by OpenAI`, `secured by OpenAI`, `trusted by OpenAI`. | Pair with: image-supported ≠ text-supported coverage limits (§4.3 in contract); `sexual/minors` text-only; endpoint is FREE per OpenAI-published FACT (re-verify per release); ChatGPT Plus is NOT the API. |
| `fal-ai/codeformer` | `/privacy` §4 (AI disclosure), `/terms` §4 (commercial-launch fail-closed) + §8.4 (provider identification), `/refund` §5 (provider-adjacent failure modes). | `CodeFormer-powered`, `powered by CodeFormer`, `CodeFormer by sczhou`. | Pair with: `LICENSED_BLOCKED_DEFAULT` posture (no commercial grant on file); `owner_override_not_licensed=true`; `S-06 = BLOCKED`; `non-commercial use only` per upstream LICENSE; commercial launch remains blocked until Path A (written `sczhou` / S-Lab grant) or Path B (commercially licensed alternative model) closes. |
| `sczhou/CodeFormer` | `/privacy` §4 (upstream LICENSE attribution), `/terms` §4 + §8.4 (upstream LICENSE attribution). | Same as `fal-ai/codeformer`; also `sczhou-built`, `sczhou-authored`. | Pair with: LICENSE = "non-commercial use only; commercial use requires contacting contributors". |
| `Cloudflare Pages / Workers / R2 / D1 / Queues` | `/privacy` §11 (international transfers / data residency), `/terms` §8.4 (provider identification), cookie draft. | `Cloudflare-grade security`, `backed by Cloudflare`. | Pair with: data-residency decision is `pending-Owner-Data-Residency-Decision`; Cloudflare DPA is `UNKNOWN_PENDING_OWNER`. |

**Decision rule for downstream Copy (苏笔) / QA / 苏盾.** If the legal draft contains an exact processor / model identifier required for the disclosure (e.g. `OpenAI omni-moderation-latest`), that identifier is allowed **only inside the legal surface** AND only when paired with the matching limitation/pending-Owner/fail-closed posture in the same sentence or adjacent clause. If a downstream page (homepage, marketing, blog, OG, ad) lifts the same identifier, it must use the §2 conditional / §6 phrase-level replacement — not the legal identifier in a marketing sentence. The runtime `BANNED_PHRASES` allowlist in `apps/web/src/lib/copy-guards.ts` is the contract-enforcement layer; any future change that brings a legal identifier into a marketing context must update the claims policy first, not the implementation.

## 3. Visual banned patterns (苏设计 must also honor)

The following visual patterns are forbidden even if the words are absent. They are part of the product's claim, not just its text.

- `100%` / `perfect` / `military-grade` / `government-grade` / `forensic-grade` badges or seals.
- Star ratings, review counts, aggregate rating, or trust scores unless they are independently auditable AND Owner has approved the source.
- Celebrity photos, newspaper mockups, or testimonial cards unless written permission is on file in `docs/compliance/legal-sample-manifest.csv` AND 苏盾 has reviewed.
- Game studio, model lab, or platform logos used as decorative trust signals unless written permission is on file.
- "Before/after" comparisons that imply an identity change the model did not perform.
- A "one-click age reversal" / "look younger" / "look better" effect that misrepresents the model's behavior.
- Color or imagery that mimics law enforcement, government, or medical visual language.

## 4. Schema / JSON-LD banned properties

Schema must NOT include invented or unfrozen properties.

- `aggregateRating` — banned unless backed by a real, independently auditable rating source.
- `review` / `reviewCount` — banned unless backed by real reviews from real users.
- `price` / `offers.price` — banned until 04A accepted and 苏账 freezes numbers.
- `userCount` / `interactionCount` — banned unless independently auditable.
- `availableLanguage` beyond what the page actually serves.
- `featureList` containing `100%` / `perfect` / `unlimited` / `always free` style entries.

## 5. Required safe-hat (mandatory disclosure) sentences

These are MANDATORY on the user-facing surfaces indicated. They are the safe-hats that allow us to use less aggressive phrasing.

| Surface | Mandatory safe-hat |
|---|---|
| Upload flow | "I confirm I have the right to upload and process this image. AI restoration may add plausible details not in the original. The Service is not for ID, legal, or immigration use." |
| Result page | "AI restoration may add plausible details not in the original. Compare with the original before sharing." |
| Before/after example block (if used) | Each example must have a `<figcaption>` saying it is a `synthetic / lab-validated / partner-provided` sample and naming the model and parameters. |
| `/pricing` | "Failed or rejected jobs are not charged. See Refund." |
| `/refund` | See `refund-draft.md` §3. |
| `/privacy` | See `privacy-draft.md` §4 (AI disclosure). |
| `/terms` | See `terms-draft.md` §4 (AI restoration limits) and §10 (Prohibited uses). |
| `/about` | The product is "designed to prioritize identity preservation"; it is not forensic, ID, or legal. |
| Header / footer | "Designed to prioritize identity. AI may add plausible details not in the original." (optional but recommended) |

## 6. Phrase-level replacements (canonical substitution)

The left column is the dangerous phrasing; the right column is the canonical safe replacement. Use the right column.

| Don't say | Say |
|---|---|
| `restore any photo` | `restore faces in old, blurry, faded, or damaged photos` |
| `100% identity preserving` | `designed to prioritize identity preservation` |
| `unblur any photo` | `improve clarity of faces in the photo` |
| `perfect restoration` | `best-effort restoration` |
| `forensic-grade` | (omit; product is not forensic) |
| `works on every face` | `designed to work on a wide range of faces; results vary by input` |
| `AI is trained on your photos` | `we do not use your photos to train our model` (only if true) |
| `unlimited free` | `free preview` (only if true) |
| `instant` | `fast for typical inputs` (only if supported by data) |
| `government-grade` / `military-grade` | (omit) |
| `restore like magic` | `improve clarity while prioritizing identity` |
| `the best AI photo restorer` | (omit; no auditable evidence) |
| `CodeFormer-powered` | `runs on fal-ai/codeformer hosted by fal.ai` (if true) |
| `backed by OpenAI` | `uses OpenAI omni-moderation-latest for content safety` (if true) |

## 7. Reviewer checklist (Copy Freeze gate, 苏笔)

- [ ] No hard-banned phrase in §1 appears anywhere on the page (use Ctrl-F for the column on a grep basis).
- [ ] No conditional phrase in §2 appears without the corresponding evidence reference.
- [ ] No visual banned pattern in §3 is in the design.
- [ ] No banned schema property in §4 is in the JSON-LD.
- [ ] All safe-hat sentences in §5 are present on the corresponding surface.
- [ ] The phrase-level substitution in §6 is applied wherever the original wording was tempting.
- [ ] `/about`, `/pricing`, `/refund`, `/privacy`, `/terms` cross-link to each other and to the home.

## 8. Reviewer checklist (Compliance gate, 苏盾)

- [ ] The page text matches the current `data-flow-inventory.csv` and `third-party-service-matrix.csv`.
- [ ] The page text does not promise a feature, retention period, region, or provider that is not yet frozen.
- [ ] Any analytics disclosure matches `cookie-analytics-draft.md`.
- [ ] Any refund / dispute disclosure matches `refund-draft.md`.
- [ ] Any AI disclosure matches `terms-draft.md` §4 and `privacy-draft.md` §4.
- [ ] The page does not name a third party in marketing without the corresponding authorization on file.
- [ ] The schema (if generated) passes the schema-banned list in §4.

## 9. Discrepancy resolution

If the wording on a page conflicts with this list, this list wins. If this list conflicts with upstream `docs/prd/prd-owner-review.md`, the upstream PRD wins and this list is updated. If the conflict is unresolved, the page is BLOCKED until 苏盾 + 苏笔 + Owner re-converge.
