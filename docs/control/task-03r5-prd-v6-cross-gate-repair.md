# FPR-03R5 — PRD v6 final cross-gate wording repair

## Preservation and outputs

Preserve all v1–v5 files byte-for-byte. Create only:
- `docs/prd/prd-v6.md`
- `docs/prd/model-benchmark-contract-v5.md`
- `docs/prd/acceptance-matrix-v6.csv`
- `docs/prd/traceability-matrix-v6.csv`
- `docs/prd/owner-decisions-v6.md`
- `docs/prd/handoff-to-owner-g1-v6.md`
- `docs/prd/prd-v6-validation-report.md`
- `docs/prd/scripts/prd-v6-checks.py`

Stop at `WAITING_ORCHESTRATOR_PRODUCT_GATE`; no downstream dispatch.

## Exact remaining defects in v5

1. **Top-level verification split still contradicts itself**
   - `prd-v5.md` §1 first wedge bullet still says its “商业 / 用户层面效果” must be jointly handled by 03A benchmark + Copy Freeze + 04B compliance, even though the next bullet correctly says user demand/willingness requires private experiments and funnel evidence.
   - Remove the contradictory sentence entirely. At the first occurrence, state three separate paths with no umbrella “商业 / 用户效果由三者共同验证” wording:
     - technical identity-drift/control -> benchmark;
     - lawful claim wording -> 04B + Copy Freeze;
     - demand/willingness-to-pay -> later private experiment + pricing-funnel evidence.

2. **04A Pricing Gate cannot be accepted by 苏盾**
   - `prd-v5.md` §16.1 says 04A output is “Owner + 苏盾联合接受”. This crosses Pricing and Compliance ownership.
   - 04A exits through its independent Pricing Gate, verified by orchestrator/苏策 against the pricing contract and Owner decisions where required.
   - 04B exits through its independent Compliance Gate, verified separately.
   - Cross-input is allowed, but neither specialist is the business acceptance authority for the other specialist’s Gate.

3. **Standard G2 dependency is reversed in benchmark/Owner docs**
   - Project control authority says: `06 Design -> G2 Owner Design/Implementation Gate -> 07 API/Data Contract -> 08 implementation`.
   - `model-benchmark-contract-v4.md` and `owner-decisions-v5.md` incorrectly say G2 input is `06 + 07`, which would make 07 occur before the Gate that unlocks it.
   - v6 must state:
     - G2 input: accepted 06 Design Source/Handoff + frozen upstream PRD/Copy/Pricing/Compliance contracts;
     - G2 output: authorization to create 07 API/Data Contract and later execute 08 only after 07 itself is accepted.
   - BA1 remains independent and does not unlock G2/07/08.

4. **Remove contradictory BA1 wording**
   - Replace “BA1 入口条件（非入口，仅是 BA1 之前必备）” with plain “BA1 prerequisites”.

5. **Durable probes**
   - Fail if the first wedge narrative attributes commercial/user effects jointly to benchmark + copy + compliance.
   - Fail if 04A exit names 苏盾 as Pricing Gate acceptance authority or 04B exit names 苏账 as Compliance Gate acceptance authority.
   - Fail if any current-authority file says G2 input includes 07 or `06 + 07`; require the authoritative chain `06 -> G2 -> 07 -> 08`.
   - Fail on contradictory “入口条件（非入口” wording.
   - Retain all v5 structure, CSV, route, evidence, license, BA1, hard-floor and authorization probes.

Preserve all prohibitions: no paid API execution, real family photos, domain/DNS, deployment, payment activation, indexing, analytics activation, or public posting.

Final line: `[DONE]`, `[BLOCKED]`, or `[NEEDS_REVIEW]`.
