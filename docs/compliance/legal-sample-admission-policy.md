# Legal Sample Admission Policy — Face Photo Restorer

> Status: 苏盾 (Compliance) policy document. NOT legal advice. Companion to `legal-sample-manifest.csv`. The policy lives HERE; the CSV only contains real admitted asset rows (or only the header row when no asset is admitted yet).

## 0. Document control

- Effective date: `pending-Owner-Release-Gate`
- Last updated: `2026-08-18`
- Owner of record: `pending-Owner-Operator-Entity`
- Companion: `legal-sample-manifest.csv` (machine-readable admitted-asset ledger)

## 1. What this document is

This document is the human-readable admission policy. The policy lives HERE; `legal-sample-manifest.csv` only contains real admitted asset rows (or only the header row when no asset is admitted yet). Splitting policy from manifest keeps the CSV machine-readable: validators, importers, and reviewer scripts only need to count rows and check column counts, not interpret prose. Rows that ARE the policy conflate two different things:

- **Policy** = the human-readable rules for what may be admitted as a benchmark / internal-redteam asset. This is prose and changes rarely.
- **Manifest** = the machine-readable ledger of admitted assets, with one row per asset, with `source_url`, `license`, `hash`, `retrieved_at`, `owner_signoff`, and so on.

The manifest CSV holds only the header row and (eventually) admitted-asset rows. Policy prose NEVER appears as a manifest row.

## 2. Admission rules (the policy)

An asset is admitted to the Service's benchmark / internal-redteam inventory ONLY when ALL of the following are true:

1. **Source provenance is verifiable.** The asset is from a public dataset with a documented license (CC0 / CC-BY / CC-BY-SA / public-domain), a written permission letter on file, or a generated synthetic asset created inside an Owner-controlled pipeline with documented seed and parameters. Private user photos are NOT admissible.
2. **License permits the intended use.** The license on file permits at least one of: `private-benchmark-only`, `internal-redteam-only`, `model-evaluation-only`. The license MUST NOT prohibit commercial evaluation if the asset will be used in any commercial-evaluation context.
3. **Identity / privacy exposure is acceptable.** The asset does not depict an identifiable minor (unless the asset is the FFHQ `UNKNOWN_PER_ASSET` category with explicit per-asset triage on file — see §4). The asset does not depict a recognizable private individual whose consent is not on file.
4. **Right-of-publicity / publicity clearance.** If the asset depicts a recognizable public figure, the use is limited to private model evaluation (not a public demo, not marketing).
5. **Hash on file.** A `sha256` of the asset bytes at retrieval is recorded. Subsequent re-admissions re-verify against the hash.
6. **Owner sign-off.** The 苏盾 sign-off + Owner risk acceptance is recorded (Owner risk acceptance can be either an explicit decision key OR a written `OWNER_RISK_ACCEPTANCE_AND_DEPLOY_AUTHORIZATION` for the specific asset).
7. **No real customer photo.** Real customer photos are NEVER admissible to the benchmark / redteam inventory.
8. **No third-party family photo without written permission.** Third-party family photos require a written permission letter on file.

## 3. Excluded categories

The following are NEVER admissible under any owner override or evaluation-cohort mechanism:

- Any image the operator cannot prove is either synthetic, public-domain, CC-licensed, or under written permission.
- Any image of an identifiable minor, except as permitted by §4 below.
- Any image with no retrievable `source_url` / license / hash at admission time.
- Any image whose license prohibits the intended use.
- Any image that came from a private user photo, even with the user's verbal consent (consent must be written and on file).

## 4. FFHQ / similar dataset handling

FFHQ is a dataset candidate. Per-asset triage is required before any FFHQ image is admitted. The default status is `UNKNOWN_PER_ASSET`. Admitting a specific FFHQ image requires:

- The specific asset's `source_url` / license / hash on file.
- A per-asset苏盾 review confirming identity / privacy exposure is acceptable.
- Owner sign-off.

No blanket FFHQ admission is permitted under v0/v1.

## 5. Manifest contract (`legal-sample-manifest.csv`)

The CSV's column shape is the canonical schema. Columns:

| Column | Type | Required? | Notes |
|---|---|---|---|
| `asset_id` | string (UUIDv4) | Yes | Stable identifier; primary key |
| `source_url` | string (URL) | Yes | Pointer to the source asset / dataset page |
| `license` | enum | Yes | `CC0` / `CC-BY` / `CC-BY-SA` / `public-domain` / `written-permission-on-file` / `synthetic-generated-internal` |
| `scope_of_use` | enum | Yes | `private-benchmark-only` / `internal-redteam-only` / `model-evaluation-only` |
| `retrieved_at` | date | Yes | ISO 8601 |
| `hash_before_processing` | string (sha256) | Yes | The asset bytes at admission |
| `owner_signoff` | string (Owner decision key + sign-off date) | Yes | Owner decision key reference (e.g. `pending-Owner-XXX-YYYY-MM-DD`) |
| `admitted_for` | string | Yes | Free text: which evaluation this asset is admitted for (e.g. `benchmark-fal-CodeFormer`, `redteam-S-08-output-moderation`) |
| `notes` | string | Optional | Free text, no more than 250 chars |

Any row whose column count differs from the header (9 columns) is rejected by the validator. Any row that is the policy itself (rather than a real asset) is rejected by the validator. The validator's job is to enforce the schema, not to interpret prose.

## 6. Current state

As of `2026-08-18`, no assets are admitted. The CSV contains only the header row. The first asset admission requires all of §2.

## 7. Cross-references

- `compliance-contract.md` §3.1 (license triage for upstream model)
- `compliance-contract.md` §4 (moderation chain — admitted assets may be processed under §4 only if `S-06` license status permits)
- `claims-and-forbidden-language.md` §3 (visual banned patterns — applies to any demo of admitted assets)

---

**[DRAFT — REQUIRES OWNER + LAWYER REVIEW BEFORE FIRST ASSET ADMISSION]**