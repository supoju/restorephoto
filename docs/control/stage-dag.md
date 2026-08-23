# Face Photo Restorer — Stage DAG

```text
01 Research evidence completion (苏探)
  → Research Gate (大内总管 acceptance)
    → 02 SEO/SERP/IA + brand/domain direction (苏引)
      → SEO/IA Gate (大内总管 acceptance)
        → 03 Chinese self-contained PRD + model benchmark contract (苏策)
          → Product Gate (大内总管 semantic acceptance)
            → G1 Owner PRD confirmation (hunter)
              → 04A Pricing (苏账)
              → 04B Compliance (苏盾)
                → 05 English SEO-Copy Freeze (苏笔)
                  → 06 Design Source (苏设计)
                    → G2 Owner Implementation authorization
                      → 07 API/Data Contract (后端开发)
                        → 08A Frontend implementation
                        → 08B Backend implementation
                          → 09A PM acceptance
                          → 09B SEO recheck
                          → 09C Compliance recheck
                            → 10 Independent QA / Repair / Re-QA
                              → G3 Owner Release Gate
                                → 11 Deploy/DNS/Index/Analytics/Email (explicit booleans)
                                  → G4 Owner Public Growth Gate
                                    → 12 Data review
```

## Dependency rules

- 01 → 02 → 03 is strictly serial.
- Pricing and compliance run only after G1 and may run in parallel.
- Copy waits for accepted pricing and compliance boundaries.
- Design waits for frozen copy.
- Frontend/backend wait for accepted PRD/routes, pricing, compliance, copy, design, G2, and API/Data Contract.
- QA is independent; P0/P1 requires repair and independent Re-QA.
- Production, DNS, payment, real-user data, indexing, and public actions require explicit Owner booleans.
