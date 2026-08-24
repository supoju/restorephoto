#!/usr/bin/env python3
"""Executable SQLite evidence for BE3 R1 D1-compatible webhook invariants."""
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
import sqlite3
import tempfile

ROOT = Path(__file__).resolve().parents[1]
MIGRATIONS = ROOT / "migrations"
BASE = (MIGRATIONS / "0001_fpr_foundation.sql").read_text()
BILLING = (MIGRATIONS / "0002_stripe_billing_fields.sql").read_text()
R1 = (MIGRATIONS / "0003_stripe_webhook_semantics.sql").read_text()


def populated() -> sqlite3.Connection:
    db = sqlite3.connect(":memory:")
    db.executescript(BASE)
    db.executescript(BILLING)
    db.execute("INSERT INTO visitors(visitor_id,first_seen_at,last_seen_at,created_at,updated_at) VALUES('v1',1,1,1,1)")
    db.execute("INSERT INTO stripe_events(event_id,type,received_at,processed_at,result) VALUES('evt_failed','invoice.paid',1,2,'failed')")
    db.execute("INSERT INTO stripe_events(event_id,type,received_at,processed_at,result) VALUES('evt_applied','invoice.paid',1,2,'applied')")
    db.executescript(R1)
    return db


def claim(db: sqlite3.Connection, event_id: str) -> str:
    with db:
        inserted = db.execute("INSERT OR IGNORE INTO stripe_events(event_id,type,received_at,state,attempt_count) VALUES(?, 'invoice.paid', 10, 'processing', 1)", (event_id,)).rowcount
        if inserted == 1:
            return "claimed"
        reclaimed = db.execute("UPDATE stripe_events SET state='processing',result=NULL,processed_at=NULL,attempt_count=attempt_count+1 WHERE event_id=? AND state='failed'", (event_id,)).rowcount
        if reclaimed == 1:
            return "claimed"
        return db.execute("SELECT state FROM stripe_events WHERE event_id=?", (event_id,)).fetchone()[0]


def concurrent_claim_probe() -> None:
    with tempfile.TemporaryDirectory() as directory:
        path = Path(directory) / "claims.sqlite"
        setup = sqlite3.connect(path)
        setup.executescript(BASE)
        setup.executescript(BILLING)
        setup.executescript(R1)
        setup.close()

        def contender() -> str:
            connection = sqlite3.connect(path, timeout=5)
            try:
                return claim(connection, "evt_concurrent")
            finally:
                connection.close()

        with ThreadPoolExecutor(max_workers=2) as pool:
            outcomes = sorted(pool.map(lambda _: contender(), range(2)))
        assert outcomes == ["claimed", "processing"], outcomes


def main() -> None:
    db = populated()
    assert db.execute("SELECT state FROM stripe_events WHERE event_id='evt_failed'").fetchone()[0] == "failed"
    assert db.execute("SELECT state FROM stripe_events WHERE event_id='evt_applied'").fetchone()[0] == "applied"
    assert claim(db, "evt_first") == "claimed"
    assert claim(db, "evt_first") == "processing"
    concurrent_claim_probe()
    db.execute("UPDATE stripe_events SET state='failed',result='failed' WHERE event_id='evt_first'")
    assert claim(db, "evt_first") == "claimed"
    assert db.execute("SELECT attempt_count FROM stripe_events WHERE event_id='evt_first'").fetchone()[0] == 2

    # Atomic fulfillment: a late statement failure rolls back credits and subscription.
    db.execute("INSERT INTO stripe_events(event_id,type,received_at,state,attempt_count) VALUES('evt_atomic','invoice.paid',1,'processing',1)")
    db.commit()
    try:
        with db:
            db.execute("UPDATE visitors SET credits_balance=100,subscription_id='sub_1' WHERE visitor_id='v1'")
            db.execute("INSERT INTO subscriptions(id,visitor_id,price_id,status,customer_id,plan_key,credits_refresh,created_at,updated_at) VALUES('sub_1','v1','price_1','active','cus_1','starter_monthly',100,1,1)")
            db.execute("INSERT INTO stripe_payment_links(invoice_id,visitor_id,customer_id,subscription_id,payment_intent_id,created_at) VALUES('in_1','missing','cus_1','sub_1','pi_1',1)")
    except sqlite3.IntegrityError:
        pass
    else:
        raise AssertionError("partial mutation did not fail")
    assert db.execute("SELECT credits_balance FROM visitors WHERE visitor_id='v1'").fetchone()[0] == 0
    assert db.execute("SELECT COUNT(*) FROM subscriptions").fetchone()[0] == 0
    assert db.execute("SELECT state FROM stripe_events WHERE event_id='evt_atomic'").fetchone()[0] == "processing"

    # Exact refund owner + exactly-once audit in one transaction.
    with db:
        db.execute("INSERT INTO stripe_payment_links(invoice_id,visitor_id,customer_id,subscription_id,payment_intent_id,created_at) VALUES('in_ok','v1','cus_1','sub_1','pi_1',1)")
        db.execute("INSERT INTO stripe_events(event_id,type,received_at,state,attempt_count) VALUES('evt_refund','charge.refunded',1,'processing',1)")
        owner = db.execute("SELECT visitor_id FROM stripe_payment_links WHERE payment_intent_id='pi_1' AND customer_id='cus_1'").fetchone()[0]
        db.execute("UPDATE visitors SET cooldown_until=999 WHERE visitor_id=?", (owner,))
        db.execute("INSERT INTO audit_events(visitor_id,event,details,actor,created_at,stripe_event_id) VALUES(?, 'webhook', '{}', 'stripe', 1, 'evt_refund')", (owner,))
        db.execute("UPDATE stripe_events SET state='applied',result='applied' WHERE event_id='evt_refund' AND state='processing'")
    assert db.execute("SELECT cooldown_until FROM visitors WHERE visitor_id='v1'").fetchone()[0] == 999
    assert db.execute("SELECT COUNT(*) FROM audit_events WHERE stripe_event_id='evt_refund'").fetchone()[0] == 1
    assert db.execute("PRAGMA foreign_key_check").fetchall() == []
    print("BE3_R1_SQLITE_PROBES_PASS first duplicate concurrent reclaim rollback populated_migration refund_owner foreign_keys")


if __name__ == "__main__":
    main()
