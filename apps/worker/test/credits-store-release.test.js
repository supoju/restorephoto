import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync, readdirSync } from 'node:fs';
import { D1Repository } from '../src/store/d1.js';
import { R12Scheduler } from '../src/queue/scheduler.js';
import { FREE_CYCLE_SECONDS } from '../src/store/free-policy.js';

const directory = new URL('../migrations/', import.meta.url);
const files = () => readdirSync(directory).filter(f => f.endsWith('.sql')).sort();
const migration = f => readFileSync(new URL(f, directory), 'utf8');
function database({ beforeRelease = false, beforeShared = false } = {}) {
  const db = new DatabaseSync(':memory:');
  db.exec('PRAGMA foreign_keys=ON');
  for (const f of files().filter(f => (!beforeRelease || f < '0012') && (!beforeShared || f < '0013'))) {
    db.exec('BEGIN');
    try { db.exec(migration(f)); db.exec('COMMIT'); }
    catch (error) { db.exec('ROLLBACK'); throw error; }
  }
  return db;
}
function repository(db) {
  return new D1Repository({ prepare(sql) { return { bind(...args) { return {
    first: async () => db.prepare(sql).get(...args) ?? null,
    all: async () => ({ results: db.prepare(sql).all(...args) }),
    run: async () => ({ meta: { changes: Number(db.prepare(sql).run(...args).changes) } }), sql, args,
  }; } }; }, async batch(statements) {
    db.exec('BEGIN');
    try { const results = statements.map(s => ({ meta: { changes: Number(db.prepare(s.sql).run(...s.args).changes) } })); db.exec('COMMIT'); return results; }
    catch (error) { db.exec('ROLLBACK'); throw error; }
  } }, { now: () => 2000 });
}
function visitor(db, id = 'v') {
  db.prepare('INSERT INTO visitors(visitor_id,first_seen_at,last_seen_at,created_at,updated_at) VALUES(?,1,1,1,1)').run(id);
}
function quote(overrides = {}) {
  return { quote_id:'q',visitor_id:'v',request_hash:'request',catalog_version:'r12_20260911',spec_version:'r12_pixels_v1',mode:'paid',target_long_side:1024,original_sha256:'original',normalized_sha256:'normalized',normalized_object_key:'normalized/q.png',source_width:10,source_height:10,input_width:10,input_height:10,input_bytes:100,cost_credits:1,resize_consent:false,created_at:1000,expires_at:3000,retention_deadline_at:9000,...overrides };
}
function rawQuote(db, q) {
  const row = { ...q, quote_version:1, normalizer_version:'cf_images_png_v1',resize_consent:0,state:'ready' };
  const keys = Object.keys(row);
  db.prepare(`INSERT INTO restoration_quotes(${keys}) VALUES(${keys.map(() => '?')})`).run(...keys.map(k => row[k]));
}
test('store freezes restoration type and rejects invalid new quote cost/type/mode combinations', async () => {
  const db = database(); visitor(db); const repo = repository(db);
  assert.equal(await repo.saveR12Quote(quote({restoration_type:'old_photo',cost_credits:4})),true);
  assert.equal((await repo.getR12Quote('q','v')).restoration_type,'old_photo');
  db.exec('DELETE FROM restoration_quotes');
  assert.equal(await repo.saveR12Quote(quote()),true);
  assert.equal((await repo.getR12Quote('q','v')).restoration_type,'face');
  db.exec('DELETE FROM restoration_quotes');
  for (const [cost, type, mode] of [[1,'old_photo','paid'],[4,'face','paid'],[1,'face','free'],[0,'face','paid'],[5,'face','paid'],[4,'invalid','paid']]) {
    assert.equal(await repo.saveR12Quote(quote({cost_credits:cost,restoration_type:type,mode})),false);
  }
  assert.equal(await repo.saveR12Quote(quote({cost_credits:0,mode:'free'})),true);
  db.exec('DELETE FROM restoration_quotes');
  assert.equal(await repo.saveR12Quote(quote({mode:'free',target_long_side:512,cost_credits:0,restoration_type:'old_photo'})),true);
  checks(db); db.close();
});

function funded(db) {
  db.exec(`INSERT INTO r12_checkout_sessions(session_id,visitor_id,plan,price_id,mode,catalog_version,spec_version,amount_cents,credits,currency,created_at) VALUES('cs','v','pack_small','price','payment','r12_20260911','r12_pixels_v1',999,100,'usd',1);
    INSERT INTO r12_pack_credit_lots(lot_id,session_id,visitor_id,granted_at,expires_at,payment_intent_id,amount_paid_minor,currency,credits_granted,credits_remaining,status,created_at) VALUES('lot','cs','v',1,10000,'pi',999,'usd',100,100,'active',1);
    UPDATE visitors SET credits_balance=100 WHERE visitor_id='v';`);
}

test('consumption atomically copies server quote type, reserves and settles exact 1/4 credits', async () => {
  for (const [type,cost] of [['face',1],['old_photo',4]]) {
    const db = database(); visitor(db); funded(db); const repo = repository(db);
    await repo.saveR12Quote(quote({restoration_type:type,cost_credits:cost}));
    const result = await repo.consumeR12Quote('q','v',{job_id:'j',restoration_type:type === 'face' ? 'old_photo' : 'face',cost_credits:999,retention_deadline_at:9000});
    assert.ok(result);
    assert.equal(result.restoration_type,type);
    assert.equal(result.cost_credits,cost);
    assert.equal(db.prepare('SELECT cost FROM generation_reservations').get().cost,cost);
    assert.equal(db.prepare('SELECT credits_job_reserved FROM r12_pack_credit_lots').get().credits_job_reserved,cost);
    assert.equal(await repo.consumeR12Quote('q','v',{job_id:'duplicate',retention_deadline_at:9000}),null);
    await repo.completeGeneration('j',{output_object_key:'out.png'});
    assert.equal(db.prepare('SELECT delta_credits FROM credit_transactions').get().delta_credits,-cost);
    assert.equal(db.prepare('SELECT credits_remaining FROM r12_pack_credit_lots').get().credits_remaining,100-cost);
    checks(db); db.close();
  }
});

test('free face confirmation ignores forged client type and persists zero credits', async () => {
  const db = database(); visitor(db); const repo = repository(db);
  db.exec("INSERT INTO account_identities(identity_id,visitor_id,provider,subject,email_verified,created_at,updated_at) VALUES('identity','v','google','subject',1,1,1)");
  assert.equal(await repo.saveR12Quote(quote({mode:'free',cost_credits:0})),true);
  const result = await repo.consumeR12Quote('q','v',{job_id:'free',restoration_type:'old_photo',cost_credits:4,retention_deadline_at:9000});
  assert.equal(result.restoration_type,'face');
  assert.equal(result.cost_credits,0);
  assert.equal(db.prepare('SELECT class FROM generation_outbox').get().class,'free');
  assert.equal(db.prepare('SELECT count(*) AS n FROM generation_reservations').get().n,0);
  checks(db); db.close();
});

test('failed paid confirmation rolls back job, quote, reservation, allocation and outbox together', async () => {
  const db = database(); visitor(db); funded(db); const repo = repository(db);
  await repo.saveR12Quote(quote({restoration_type:'old_photo',cost_credits:4}));
  db.exec("CREATE TRIGGER fail_outbox BEFORE INSERT ON generation_outbox BEGIN SELECT RAISE(ABORT,'constraint: injected outbox failure'); END");
  assert.equal(await repo.consumeR12Quote('q','v',{job_id:'j',restoration_type:'face',retention_deadline_at:9000}),null);
  for (const table of ['jobs','generation_reservations','generation_allocations','generation_outbox']) assert.equal(db.prepare(`SELECT count(*) AS n FROM ${table}`).get().n,0,table);
  const current = await repo.getR12Quote('q','v');
  assert.equal(current.state,'ready'); assert.equal(current.job_id,null); assert.equal(current.restoration_type,'old_photo');
  assert.equal(db.prepare('SELECT credits_job_reserved FROM r12_pack_credit_lots').get().credits_job_reserved,0);
  db.exec('DROP TRIGGER fail_outbox');
  assert.equal((await repo.consumeR12Quote('q','v',{job_id:'j',retention_deadline_at:9000})).restoration_type,'old_photo');
  checks(db); db.close();
});

test('populated forward upgrade preserves every row, dependency, index and AUTOINCREMENT high-water mark', async () => {
  const db = database({beforeRelease:true}); visitor(db); funded(db); const repo = repository(db);
  for (const cost of [0,5,10,20]) {
    const id = `legacy${cost}`;
    rawQuote(db,quote({quote_id:id,normalized_object_key:`${id}.png`,cost_credits:cost}));
    db.prepare("UPDATE restoration_quotes SET state='consumed',job_id=? WHERE quote_id=?").run(id,id);
    await repo.saveJob({job_id:id,visitor_id:'v',state:'succeeded',input_object_key:'in',output_object_key:'out',input_mime:'image/png',input_width:10,input_height:10,provider_request_id:`opaque-${cost}`,retention_input_object_key:'tombstone'});
    db.prepare('UPDATE jobs SET quote_id=?,cost_credits=?,catalog_version=?,spec_version=?,retention_input_object_key=? WHERE job_id=?').run(id,cost,'r12_20260911','r12_pixels_v1','old-private-key',id);
    db.prepare("INSERT INTO generation_reservations(job_id,visitor_id,source,cost,status,created_at) VALUES(?,'v','credits',?,'settled',1)").run(id,cost);
    db.prepare("INSERT INTO generation_allocations(job_id,source,lot_id,credits) VALUES(?,'r12_pack','lot',1)").run(id);
    db.prepare("INSERT INTO audit_events(job_id,visitor_id,event,details,actor,created_at) VALUES(?,'v','legacy','opaque','system',1)").run(id);
    db.prepare("INSERT INTO credit_transactions(job_id,visitor_id,event,delta_credits,tier,source,created_at) VALUES(?,'v','generation_succeeded',?,'sd','pack',1)").run(id,cost ? -cost : 1);
    db.prepare("INSERT INTO generation_outbox(job_id,attempt_no,class,not_before,expires_at,state) VALUES(?,0,'paid',1,9999,'delivered')").run(id);
    db.prepare("INSERT INTO generation_attempts(attempt_id,job_id,attempt_no,catalog_version,spec_version,normalized_sha256,dispatch_token,claim_at,claim_lease_expires_at,state,reserved_usd_micros,budget_policy_version) VALUES(?,?,0,'r12_20260911','r12_pixels_v1','hash',?,1,2,'succeeded',1,'policy')").run(id,id,id);
  }
  db.exec(`INSERT INTO stripe_checkout_sessions(session_id,visitor_id,plan_key,price_id,mode,created_at) VALUES('old-cs','v','pack_small','old-price','payment',1);
    INSERT INTO pack_credit_lots(lot_id,session_id,visitor_id,granted_at,expires_at,payment_intent_id,amount_paid_minor,credits_granted,credits_remaining,created_at) VALUES('old-lot','old-cs','v',1,9000,'old-pi',99,10,10,1);
    INSERT INTO credit_debit_lots(job_id,lot_id,visitor_id,credits,source,created_at) VALUES('legacy5','old-lot','v',5,'pack',1);
    INSERT INTO free_principals(principal_id,kind) VALUES('legacy-principal','legacy_once');
    INSERT INTO free_success_holds(job_id,attempt_id,principal_id,reserved_at) VALUES('legacy0','legacy0','legacy-principal',1);
    INSERT INTO audit_events(id,event,details,actor,created_at) VALUES(500,'deleted','{}','system',1);
    DELETE FROM audit_events WHERE id=500;`);
  const tables = db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name").all().map(r => r.name);
  const before = new Map(tables.map(t => [t, db.prepare(`SELECT * FROM ${t} ORDER BY rowid`).all().map(r => ({...r}))]));
  const indexes = db.prepare("SELECT name,sql FROM sqlite_master WHERE type='index' AND sql IS NOT NULL ORDER BY name").all();
  checks(db);
  const schemaBefore = db.prepare("SELECT type,name,sql FROM sqlite_master ORDER BY type,name").all();
  // An interrupted rebuild must not leave renamed/dropped parents or backups.
  const releaseSql = migration(files().find(f => f.startsWith('0012')));
  db.exec('BEGIN');
  assert.throws(() => db.exec(releaseSql.replace('DROP TABLE restoration_quotes;', 'DROP TABLE restoration_quotes; SELECT * FROM injected_missing_table;')),/injected_missing_table/);
  db.exec('ROLLBACK');
  assert.deepEqual(db.prepare("SELECT type,name,sql FROM sqlite_master ORDER BY type,name").all(),schemaBefore);
  for (const [table, rows] of before) assert.deepEqual(db.prepare(`SELECT * FROM ${table} ORDER BY rowid`).all().map(r => ({...r})),rows,`rollback ${table}`);
  checks(db);
  db.exec('BEGIN');
  try { for (const f of files().filter(f => f >= '0012')) db.exec(migration(f)); db.exec('COMMIT'); }
  catch (error) { db.exec('ROLLBACK'); throw error; }
  for (const [table, rows] of before) {
    const actual = db.prepare(`SELECT * FROM ${table} ORDER BY rowid`).all().map(row => {
      const r = {...row};
      if (table === 'jobs' || table === 'restoration_quotes') { assert.equal(r.restoration_type,'face'); delete r.restoration_type;assert.equal(r.processing_policy,'legacy_pixels_v1');delete r.processing_policy;if(table==='restoration_quotes'){assert.equal(r.upscale_factor,2);delete r.upscale_factor;} }
      return r;
    });
    assert.deepEqual(actual,rows,table);
  }
  assert.deepEqual(db.prepare("SELECT name,sql FROM sqlite_master WHERE type='index' AND sql IS NOT NULL AND name NOT IN ('one_active_r12_subscription_per_owner','one_active_r12_subscription_per_customer') ORDER BY name").all(),indexes);
  assert.equal(db.prepare("SELECT seq FROM sqlite_sequence WHERE name='audit_events'").get().seq,500);
  assert.equal(db.prepare("SELECT count(*) AS n FROM sqlite_master WHERE name LIKE 'release_%'").get().n,0);
  assert.throws(() => db.exec("UPDATE jobs SET restoration_type='invalid' WHERE job_id='legacy5'"),/constraint/i);
  assert.throws(() => db.exec("UPDATE jobs SET restoration_type='old_photo' WHERE job_id='legacy5'"),/constraint/i);
  assert.throws(() => db.exec("UPDATE jobs SET quote_id='missing' WHERE job_id='legacy5'"),/FOREIGN KEY/i);
  assert.throws(() => db.exec("DELETE FROM jobs WHERE job_id='legacy5'"),/FOREIGN KEY/i);
  // Legacy mode/cost pairs are not silently rewritten or stranded by triggers.
  db.exec("UPDATE restoration_quotes SET state='deleted' WHERE quote_id='legacy0'");
  for (const cost of [5,10,20]) {
    rawQuote(db,quote({quote_id:`ready${cost}`,cost_credits:cost,normalized_object_key:`ready${cost}.png`}));
    db.exec("UPDATE visitors SET credits_balance=110 WHERE visitor_id='v'");
    const consumed = await repo.consumeR12Quote(`ready${cost}`,'v',{job_id:`new${cost}`,retention_deadline_at:9000});
    assert.ok(consumed,`historical ${cost}-credit quote must remain consumable`);
    assert.equal(consumed.restoration_type,'face');
    assert.equal(consumed.cost_credits,cost);
  }
  checks(db); db.close();
});


for (const firstType of ['face','old_photo']) test(`shared Google free hold and rolling cooldown across tools: ${firstType} first`, async () => {
  const db=database();visitor(db);const repo=repository(db);let now=2000;repo.now=()=>now;
  db.exec("INSERT INTO account_identities(identity_id,visitor_id,provider,subject,email_verified,created_at,updated_at) VALUES('identity','v','google','subject',1,1,1)");
  const scheduler=new R12Scheduler(repo,{now:()=>now,budget:{policyVersion:'local',freeReserveUsdMicros:50000,maxFreeAttemptsPerUtcDay:20,maxFreeAttemptsPerPrincipalWindow:20,principalWindowSeconds:86400,maxReservedUsdMicrosTotal:10000000,maxReservedUsdMicrosPerUtcDay:10000000}});
  const secondType=firstType==='face'?'old_photo':'face';
  const save=async(id,type)=>{assert.equal(await repo.saveR12Quote(quote({quote_id:id,normalized_object_key:`normalized/${id}`,restoration_type:type,mode:'free',cost_credits:0,target_long_side:512,created_at:now,expires_at:now+900,retention_deadline_at:now+86400})),true);};
  const admit=(id)=>repo.consumeR12Quote(id,'v',{job_id:id,retention_deadline_at:now+86400});
  await save('first',firstType);assert.equal((await admit('first')).restoration_type,firstType);
  await save('second',secondType);assert.equal(await admit('second'),null,'one shared active job across tools');
  assert.ok(await scheduler.claimFree('first'));assert.equal(await scheduler.releaseFree('first'),true);
  assert.ok(await admit('second'),'failure consumes no free success');
  now+=90;assert.ok(await scheduler.claimFree('second'));assert.equal(await scheduler.settleFree('second',{resultKey:'out/success'}),true);
  assert.equal(await scheduler.settleFree('second',{resultKey:'out/success'}),false,'settlement replay cannot move cooldown');
  const principal=db.prepare('SELECT * FROM free_principals').get();assert.equal(principal.next_eligible_at,now+FREE_CYCLE_SECONDS);
  await save('third',firstType);assert.equal(await admit('third'),null,'success in either tool blocks both');
  now+=FREE_CYCLE_SECONDS*3;db.exec("UPDATE restoration_quotes SET state='expired' WHERE quote_id='third'");
  await save('fourth',firstType);assert.ok(await admit('fourth'),'one opportunity after multiple idle cycles');
  await save('fifth',secondType);assert.equal(await admit('fifth'),null,'missed cycles never accumulate');
  assert.equal(db.prepare('SELECT credits_balance FROM visitors').get().credits_balance,0);
  assert.equal(db.prepare('SELECT count(*) AS n FROM generation_allocations').get().n,0);
  checks(db);db.close();
});


test('shared-free forward migration preserves populated old-photo jobs, ledgers and rollback atomically',async()=>{
 const db=database({beforeShared:true});visitor(db);funded(db);const repo=repository(db);
 // Seed the actual historical schema directly: today's writer requires the
 // append-only processing_policy column, which deliberately does not exist yet.
 rawQuote(db,quote({restoration_type:'old_photo',cost_credits:4}));
 await repo.saveJob({job_id:'whole',visitor_id:'v',state:'succeeded',input_object_key:'in',output_object_key:'whole/output.png',input_mime:'image/png',input_width:10,input_height:10});
 db.exec("UPDATE jobs SET quote_id='q',catalog_version='r12_20260911',spec_version='r12_pixels_v1',cost_credits=4,restoration_type='old_photo' WHERE job_id='whole'; UPDATE restoration_quotes SET state='consumed',job_id='whole' WHERE quote_id='q'; INSERT INTO generation_reservations(job_id,visitor_id,source,cost,status,created_at) VALUES('whole','v','credits',4,'settled',1); INSERT INTO generation_allocations(job_id,source,lot_id,credits) VALUES('whole','r12_pack','lot',4)");
 const tables=db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name").all().map(r=>r.name);
 const before=new Map(tables.map(t=>[t,db.prepare(`SELECT * FROM ${t} ORDER BY rowid`).all()]));
 const schema=db.prepare('SELECT type,name,sql FROM sqlite_master ORDER BY type,name').all();
 const sql=migration(files().find(f=>f.startsWith('0013')));
 db.exec('BEGIN');assert.throws(()=>db.exec(sql.replace('DROP TABLE restoration_quotes;','DROP TABLE restoration_quotes; SELECT * FROM interrupted_shared_upgrade;')),/interrupted_shared_upgrade/);db.exec('ROLLBACK');
 assert.deepEqual(db.prepare('SELECT type,name,sql FROM sqlite_master ORDER BY type,name').all(),schema);
 db.exec('BEGIN');try{db.exec(sql);db.exec('COMMIT');}catch(e){db.exec('ROLLBACK');throw e;}
 for(const[t,rows]of before)assert.deepEqual(db.prepare(`SELECT * FROM ${t} ORDER BY rowid`).all(),rows,t);
 assert.equal((await repo.getJob('whole','v')).restoration_type,'old_photo');checks(db);db.close();
});


test('quota auto-selection advertises first verified Google opportunity but includes shared daily capacity',async()=>{
 const db=database();visitor(db);const repo=repository(db);
 db.exec("INSERT INTO account_identities(identity_id,visitor_id,provider,subject,email_verified,created_at,updated_at) VALUES('identity','v','google','subject',1,1,1)");
 assert.equal((await repo.r12FreeQuota('v')).available,true,'first verified user can auto-select free before prepare');
 db.prepare('INSERT INTO free_daily_capacity(utc_day_start,successes) VALUES(0,200)').run();
 const exhausted=await repo.r12FreeQuota('v');assert.equal(exhausted.daily_state,'daily_capacity_exhausted');assert.equal(exhausted.available,false);
 db.exec('UPDATE free_daily_capacity SET successes=199');assert.equal((await repo.r12FreeQuota('v')).available,true);
 checks(db);db.close();
});


test('subscription checkout is one atomic shared owner gate; pending or unknown cannot open a second subscription',async()=>{
 const db=database();visitor(db);const repo=repository(db);
 const [a,b]=await Promise.all([repo.claimSubscriptionCheckout('v','checkout-a','family'),repo.claimSubscriptionCheckout('v','checkout-b','archive')]);
 assert.equal([a,b].filter(Boolean).length,1);
 assert.equal(await repo.claimSubscriptionCheckout('v','checkout-a','family'),false,'existing receipt replays at HTTP boundary; an existing guard never authorizes another submission');
 assert.equal(await repo.claimSubscriptionCheckout('v','checkout-a','archive'),false,'same key cannot change plan');
 assert.equal(await repo.claimSubscriptionCheckout('v','checkout-c','family'),false,'pending/unknown is not permission for another sale');
 checks(db);db.close();
});
test('existing subscription checkout rows block a second sale even before a paid invoice arrives',async()=>{
 const db=database();visitor(db);const repo=repository(db);
 db.exec("INSERT INTO r12_checkout_sessions(session_id,visitor_id,plan,price_id,mode,catalog_version,spec_version,amount_cents,credits,currency,created_at) VALUES('cs_pending','v','monthly_family_20261205','price_pending','subscription','r12_20260911','r12_pixels_v1',599,120,'usd',1)");
 assert.equal(await repo.claimSubscriptionCheckout('v','new-key','archive'),false);checks(db);db.close();
});

function checks(db) {
  assert.deepEqual(db.prepare('PRAGMA foreign_key_check').all(), []);
  assert.equal(db.prepare('PRAGMA integrity_check').get().integrity_check, 'ok');
}

test('fresh schema accepts 0/1/4, defaults type to face and constrains restoration types', () => {
  const db = database(); visitor(db);
  assert.ok(db.prepare('PRAGMA table_info(restoration_quotes)').all().some(c => c.name === 'restoration_type'));
  for (const [cost, type, mode] of [[0,'face','free'],[0,'old_photo','free'],[1,'face','paid'],[4,'old_photo','paid']]) {
    rawQuote(db, quote({cost_credits:cost,restoration_type:type,mode}));
    assert.equal(db.prepare('SELECT restoration_type FROM restoration_quotes').get().restoration_type,type);
    db.exec('DELETE FROM restoration_quotes');
  }
  rawQuote(db,quote());
  assert.equal(db.prepare('SELECT restoration_type FROM restoration_quotes').get().restoration_type,'face');
  db.exec('DELETE FROM restoration_quotes');
  for (const [cost, type, mode] of [[1,'old_photo','paid'],[4,'face','paid'],[1,'face','free'],[0,'face','paid'],[4,'invalid','paid']]) {
    assert.throws(() => rawQuote(db,quote({cost_credits:cost,restoration_type:type,mode})), /constraint/i);
  }
  checks(db); db.close();
});
