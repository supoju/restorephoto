#!/usr/bin/env python3
"""SQLite/D1-compatible evidence for one-time Pack entitlement invariants."""
from pathlib import Path
import sqlite3

ROOT = Path(__file__).resolve().parents[1]
MIGRATIONS = ROOT / "migrations"


def main() -> None:
    db = sqlite3.connect(":memory:")
    for name in [
        "0001_fpr_foundation.sql", "0002_stripe_billing_fields.sql",
        "0003_stripe_webhook_semantics.sql", "0004_stripe_processing_lease.sql",
        "0005_stripe_pack_entitlements.sql",
    ]:
        db.executescript((MIGRATIONS / name).read_text())
    with db:
        db.execute("INSERT INTO visitors(visitor_id,first_seen_at,last_seen_at,created_at,updated_at,credits_balance) VALUES('v1',1,1,1,1,4)")
        db.execute("INSERT INTO stripe_checkout_sessions(session_id,visitor_id,plan_key,price_id,mode,created_at) VALUES('cs_1','v1','pack_small','price_small','payment',1)")
        db.execute("INSERT INTO stripe_events(event_id,type,received_at,state,attempt_count,claim_token,claimed_at,lease_expires_at) VALUES('evt_1','checkout.session.completed',1,'processing',1,'claim',1,301)")

    # Mirrors the four guarded D1 batch statements: all effects commit once.
    with db:
        assert db.execute("UPDATE visitors SET credits_balance=credits_balance+15 WHERE visitor_id='v1' AND EXISTS (SELECT 1 FROM stripe_events WHERE event_id='evt_1' AND state='processing' AND claim_token='claim')").rowcount == 1
        assert db.execute("INSERT INTO stripe_pack_purchases(session_id,visitor_id,plan_key,price_id,credits_granted,customer_id,payment_intent_id,stripe_event_id,created_at) SELECT 'cs_1','v1','pack_small','price_small',15,'cus_1','pi_1','evt_1',2 WHERE EXISTS (SELECT 1 FROM stripe_events WHERE event_id='evt_1' AND state='processing' AND claim_token='claim')").rowcount == 1
        assert db.execute("UPDATE stripe_checkout_sessions SET fulfilled_at=2 WHERE session_id='cs_1' AND fulfilled_at IS NULL AND EXISTS (SELECT 1 FROM stripe_events WHERE event_id='evt_1' AND state='processing' AND claim_token='claim')").rowcount == 1
        assert db.execute("UPDATE stripe_events SET state='applied',claim_token=NULL,lease_expires_at=NULL WHERE event_id='evt_1' AND state='processing' AND claim_token='claim'").rowcount == 1
    assert db.execute("SELECT credits_balance FROM visitors WHERE visitor_id='v1'").fetchone()[0] == 19
    assert db.execute("SELECT credits_granted FROM stripe_pack_purchases WHERE session_id='cs_1'").fetchone()[0] == 15

    # A replay has neither an active event claim nor a second purchase/credit grant.
    with db:
        assert db.execute("UPDATE visitors SET credits_balance=credits_balance+15 WHERE visitor_id='v1' AND EXISTS (SELECT 1 FROM stripe_events WHERE event_id='evt_1' AND state='processing' AND claim_token='claim')").rowcount == 0
    assert db.execute("SELECT credits_balance FROM visitors WHERE visitor_id='v1'").fetchone()[0] == 19

    # Schema rejects plan/credit values outside the frozen Packs.
    for sql in [
        "INSERT INTO stripe_checkout_sessions(session_id,visitor_id,plan_key,price_id,mode,created_at) VALUES('cs_bad','v1','sub_starter_monthly','price_sub','payment',1)",
        "INSERT INTO stripe_pack_purchases(session_id,visitor_id,plan_key,price_id,credits_granted,payment_intent_id,stripe_event_id,created_at) VALUES('cs_1','v1','pack_small','price_small',999,'pi_bad','evt_bad',1)",
    ]:
        try:
            db.execute(sql)
        except sqlite3.IntegrityError:
            pass
        else:
            raise AssertionError(f"mutation accepted: {sql}")
    assert db.execute("PRAGMA foreign_key_check").fetchall() == []
    print("BE3_R3_SQLITE_PROBES_PASS server_session paid_pack atomic_replay frozen_catalog foreign_keys")


if __name__ == "__main__":
    main()
