# Contract validation and mutation evidence

Run from repository root:

```bash
python3 docs/api/scripts/validate_contract.py
```

The validator is offline-only. It parses JSON and OpenAPI YAML, checks operation/schema/error/state cross-references, verifies invariants, and runs isolated mutation tests. It does not call networks, models, providers, Cloudflare, payment systems, or process real-user data.

Required mutation rejections: debit on failure; periodic free reset; duplicate success double-debit; unresolved provider marked release-enabled; secret-like value in example env.

This proves artifact consistency only; it does not prove provider behavior, legal clearance, production configuration, network behavior, or pricing approval.
