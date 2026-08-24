#!/usr/bin/env python3
"""SQLite/D1-compatible evidence for BE3 R2 processing-lease recovery."""
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import sqlite3
import tempfile

ROOT = Path(__file__).resolve().parents[1]
MIGRATIONS = ROOT / "migrations"
BASE = (MIGRATIONS / "0001_fpr_foundation.sql").read_text()
BILLING = (MIGRATIONS / "0002_stripe_billing_fields.sql").read_text()
R1 = (MIGRATIONS / "0003_stripe_webhook_semantics.sql").read_text()
R2 = (MIGRATIONS / "0004_stripe_processing_lease.sql").read_text()
LEASE_SECONDS = 300


def migrate(db: sqlite3.Connection, *, populated: bool = False) -> None:
    db.executescript(BASE)
    db.executescript(BILLING)
    db.executescript(R1)
    if populated:
        db.execute("INSERT INTO visitors(visitor_id,first_seen_at,last_seen_at,created_at,updated_at) VALUES('v1',1,1,1,1)")
        db.execute("INSERT INTO stripe_events(event_id,type,received_at,state,attempt_count) VALUES('evt_old_processing','invoice.paid',1,'processing',1)")
        db.execute("INSERT INTO stripe_events(event_id,type,received_at,state,attempt_count) VALUES('evt_old_applied','invoice.paid',1,'applied',1)")
        db.execute("INSERT INTO stripe_events(event_id,type,received_at,state,attempt_count) VALUES('evt_old_failed','invoice.paid',1,'failed',1)")
    db.executescript(R2)


def claim(db: sqlite3.Connection, event_id: str, now: int, token: str) -> dict:
    with db:
        inserted = db.execute(
            "INSERT OR IGNORE INTO stripe_events(event_id,type,received_at,state,attempt_count,claim_token,claimed_at,lease_expires_at) VALUES(?,'invoice.paid',?,'processing',1,?,?,?)",
            (event_id, now, token, now, now + LEASE_SECONDS),
        ).rowcount
        if inserted == 1:
            return {"state": "claimed", "token": token}
        reclaimed = db.execute(
            "UPDATE stripe_events SET state='processing',result=NULL,processed_at=NULL,attempt_count=attempt_count+1,last_error_at=NULL,claim_token=?,claimed_at=?,lease_expires_at=? WHERE event_id=? AND (state='failed' OR (state='processing' AND (lease_expires_at IS NULL OR lease_expires_at<=?)))",
            (token, now, now + LEASE_SECONDS, event_id, now),
        ).rowcount
        if reclaimed == 1:
            return {"state": "claimed", "token": token}
        state = db.execute("SELECT state FROM stripe_events WHERE event_id=?", (event_id,)).fetchone()[0]
        return {"state": state}


def finalize(db: sqlite3.Connection, event_id: str, token: str, result: str, now: int) -> bool:
    with db:
        changed = db.execute(
            "UPDATE stripe_events SET state=?,result=?,processed_at=?,last_error_at=?,claim_token=NULL,lease_expires_at=NULL WHERE event_id=? AND state='processing' AND claim_token=?",
            (result, result, now, now if result == "failed" else None, event_id, token),
        ).rowcount
    return changed == 1


def apply_invoice(db: sqlite3.Connection, event_id: str, token: str, now: int) -> bool:
    """Exercise the same claim-token predicates used by the D1 invoice batch."""
    with db:
        changes = [
            db.execute(
                "UPDATE visitors SET credits_balance=100,subscription_id='sub_apply',updated_at=? WHERE visitor_id='v1' AND EXISTS (SELECT 1 FROM stripe_events WHERE event_id=? AND state='processing' AND claim_token=?)",
                (now, event_id, token),
            ).rowcount,
            db.execute(
                "INSERT INTO subscriptions(id,visitor_id,price_id,status,customer_id,plan_key,credits_refresh,created_at,updated_at) SELECT 'sub_apply','v1','price_1','active','cus_1','starter_monthly',100,?,? WHERE EXISTS (SELECT 1 FROM stripe_events WHERE event_id=? AND state='processing' AND claim_token=?) ON CONFLICT(id) DO UPDATE SET updated_at=excluded.updated_at WHERE EXISTS (SELECT 1 FROM stripe_events WHERE event_id=? AND state='processing' AND claim_token=?)",
                (now, now, event_id, token, event_id, token),
            ).rowcount,
            db.execute(
                "INSERT INTO stripe_payment_links(invoice_id,visitor_id,customer_id,subscription_id,payment_intent_id,created_at,updated_at) SELECT 'in_apply','v1','cus_1','sub_apply','pi_apply',?,? WHERE EXISTS (SELECT 1 FROM stripe_events WHERE event_id=? AND state='processing' AND claim_token=?) ON CONFLICT(invoice_id) DO UPDATE SET updated_at=excluded.updated_at WHERE EXISTS (SELECT 1 FROM stripe_events WHERE event_id=? AND state='processing' AND claim_token=?)",
                (now, now, event_id, token, event_id, token),
            ).rowcount,
            db.execute(
                "UPDATE stripe_events SET state='applied',result='applied',processed_at=?,claim_token=NULL,lease_expires_at=NULL WHERE event_id=? AND state='processing' AND claim_token=?",
                (now, event_id, token),
            ).rowcount,
        ]
    return changes == [1, 1, 1, 1]


def expired_contenders_probe() -> None:
    with tempfile.TemporaryDirectory() as directory:
        path = Path(directory) / "expired.sqlite"
        setup = sqlite3.connect(path)
        migrate(setup)
        assert claim(setup, "evt_concurrent_expired", 100, "first")["state"] == "claimed"
        setup.close()

        def contender(token: str) -> dict:
            connection = sqlite3.connect(path, timeout=5)
            try:
                return claim(connection, "evt_concurrent_expired", 100 + LEASE_SECONDS, token)
            finally:
                connection.close()

        with ThreadPoolExecutor(max_workers=2) as pool:
            outcomes = list(pool.map(contender, ["second-a", "second-b"]))
        assert sorted(outcome["state"] for outcome in outcomes) == ["claimed", "processing"], outcomes
        verify = sqlite3.connect(path)
        row = verify.execute("SELECT attempt_count,claim_token FROM stripe_events WHERE event_id='evt_concurrent_expired'").fetchone()
        assert row[0] == 2
        assert row[1] in {"second-a", "second-b"}
        verify.close()


def main() -> None:
    db = sqlite3.connect(":memory:")
    migrate(db, populated=True)
    assert db.execute("PRAGMA foreign_key_check").fetchall() == []

    # A populated pre-R2 processing row has no active lease and is safely reclaimable.
    recovered = claim(db, "evt_old_processing", 1_000, "recovered")
    assert recovered == {"state": "claimed", "token": "recovered"}
    assert claim(db, "evt_old_processing", 1_299, "inside") == {"state": "processing"}
    assert claim(db, "evt_old_processing", 1_300, "active") == {"state": "claimed", "token": "active"}
    assert db.execute("SELECT attempt_count FROM stripe_events WHERE event_id='evt_old_processing'").fetchone()[0] == 3

    # The abandoned claimant cannot finalize either outcome after a newer CAS claim.
    assert finalize(db, "evt_old_processing", "recovered", "applied", 1_300) is False
    assert finalize(db, "evt_old_processing", "recovered", "failed", 1_300) is False
    assert finalize(db, "evt_old_processing", "active", "applied", 1_301) is True
    assert claim(db, "evt_old_processing", 9_999, "never") == {"state": "applied"}

    # Failed is immediately reclaimable; applied remains terminal.
    failed = claim(db, "evt_old_failed", 2_000, "failed-retry")
    assert failed == {"state": "claimed", "token": "failed-retry"}
    assert claim(db, "evt_old_applied", 9_999, "never") == {"state": "applied"}

    # Guard every fulfillment statement, not only finalization: stale workers
    # cannot refresh credits before discovering that their final CAS lost.
    first_apply = claim(db, "evt_apply", 3_000, "apply-old")
    assert first_apply["state"] == "claimed"
    active_apply = claim(db, "evt_apply", 3_000 + LEASE_SECONDS, "apply-active")
    assert active_apply == {"state": "claimed", "token": "apply-active"}
    assert apply_invoice(db, "evt_apply", "apply-old", 3_301) is False
    assert db.execute("SELECT credits_balance FROM visitors WHERE visitor_id='v1'").fetchone()[0] == 0
    assert apply_invoice(db, "evt_apply", "apply-active", 3_301) is True
    assert apply_invoice(db, "evt_apply", "apply-active", 3_302) is False
    assert db.execute("SELECT credits_balance FROM visitors WHERE visitor_id='v1'").fetchone()[0] == 100
    assert db.execute("SELECT state FROM stripe_events WHERE event_id='evt_apply'").fetchone()[0] == "applied"

    expired_contenders_probe()
    assert db.execute("PRAGMA foreign_key_check").fetchall() == []
    print("BE3_R2_SQLITE_PROBES_PASS crash inside_lease expired_reclaim concurrent_one_winner stale_finalize stale_mutation active_applied_once applied_terminal populated_migration foreign_keys")


if __name__ == "__main__":
    main()
