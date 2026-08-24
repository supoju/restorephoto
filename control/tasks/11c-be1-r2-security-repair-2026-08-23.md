# FPR 11C-BE1 R2 — Security/correctness repair before BE1 acceptance

Review of `t_feacc2f3` run #187 found a locally green candidate but BE1 is NOT accepted yet. Preserve good migration/D1/R2 work; repair these concrete failures with RED→GREEN tests.

1. **Cookie integrity:** expiry/TTL must be inside the HMAC-signed payload. Modifying either visitor id or expiry must fail verification. Reject malformed, expired and unreasonable future TTL values. Keep constant-time WebCrypto verify.
2. **Secret separation:** derive pseudonymous visitor id with `IP_HASH_HMAC_SECRET`; sign cookie with separate `SESSION_SECRET`. Never expose/log either.
3. **Auth middleware:** production authed routes must parse and verify `__Host-fpr_session`; never treat the raw cookie value as owner. Renew the 30-minute cookie sliding window on successful authenticated requests.
4. **Session-start contract:** if `TURNSTILE_SECRET_KEY` is bound, token is mandatory and siteverify fail-closed. If unbound, only allow when exact env `accounts_allow_anonymous_no_turnstile=true`; otherwise 503. `turnstile_required` must reflect the real branch. Do not use PROVIDER_DISABLED as a missing-session-secret error; return a stable fail-closed envelope/status.
5. **Durable visitor:** successful session start must ensure/update the D1 visitor row when D1 is bound.
6. **Production D1 safety:** with `fpr_db` bound, `/api/quota` and other currently Map-only routes must not throw because `D1Repository` lacks `.visitors/.jobs/.idempotency`. At BE1 either add an explicit safe durable routing boundary for supported routes or return a stable offline/not-yet-integrated envelope for deferred step-5 routes. No silent MemoryStore fallback. Add a test proving no TypeError/500 leak on the default export with fake D1 binding.
7. Correct handoff claims and add focused tamper/no-Turnstile/D1-bound tests.

Stay within BE1 file boundary. Do not implement queue/provider/payment yet. Rerun worker full suite/build/lint, Stage 07 and production contract validators, diff/secret checks. No network calls, deploy/resources/Git actions. Finish `STAGE_11C_BE1_REPAIR_READY` + `[DONE]` for independent review.