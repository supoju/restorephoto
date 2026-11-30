import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync, readdirSync } from 'node:fs';
import { D1Repository } from '../src/store/d1.js';
import { createApp } from '../src/index.js';
import { processQueueMessage } from '../src/queue/consumer.js';
import { createStripeClient } from '../src/stripe-client.js';

export function fixture({ upgrade = false, upgradeSeed } = {}) {
  const db = new DatabaseSync(':memory:');
  const files = readdirSync(new URL('../migrations/', import.meta.url)).filter(f => f.endsWith('.sql')).sort();
  for (const file of files) {
    if (upgrade && file.startsWith('0009')) { db.exec("INSERT INTO visitors(visitor_id,first_seen_at,last_seen_at,created_at,updated_at,credits_balance) VALUES('legacy',1,1,1,1,23)"); upgradeSeed?.(db); }
    db.exec(readFileSync(new URL('../migrations/' + file, import.meta.url), 'utf8'));
  }
  // batch executes synchronously inside one SQLite transaction, like a D1 batch.
  const binding = { prepare(sql) { return { bind(...args) { return {
    first: async () => db.prepare(sql).get(...args) ?? null,
    all: async () => ({ results: db.prepare(sql).all(...args) }),
    run: async () => ({ meta: { changes: Number(db.prepare(sql).run(...args).changes) } }),
    sql, args,
  }; } }; }, async batch(statements) {
    db.exec('BEGIN');
    try { const results = statements.map(s => ({ meta: { changes: Number(db.prepare(s.sql).run(...s.args).changes) } })); db.exec('COMMIT'); return results; }
    catch (e) { db.exec('ROLLBACK'); throw e; }
  } };
  let clock = 2000;
  const repo = new D1Repository(binding, { now: () => clock });
  const one = (sql, ...args) => db.prepare(sql).get(...args);
  const job = (id = 'j') => repo.saveJob({ job_id: id, visitor_id: 'v', state: 'queued', input_object_key: 'fixture.png', input_mime: 'image/png', input_width: 1, input_height: 1 });
  const pack = async (id = 'cs', credits = 15) => {
    await repo.recordStripeCheckoutSession({ session_id: id }, { visitorId: 'v', plan: 'pack_small', priceId: 'price_fixture', mode: 'payment' });
    const event = { id: 'evt_' + id, type: 'checkout.session.completed' };
    const claim = await repo.claimStripeEvent(event);
    assert.equal(await repo.applyStripePack(event, { sessionId: id, visitorId: 'v', plan: 'pack_small', priceId: 'price_fixture', paymentIntentId: 'pi_' + id, customerId: 'cus', credits, amountPaidMinor: 499 }, claim.claimToken), true);
  };
  return { db, repo, one, job, pack, clock: n => { clock = n; } };
}

test('R10 actual SQL cross-lot debit and next subscription period preserve independent packs',async()=>{
  const f=fixture(); await f.repo.ensureVisitor('v'); f.db.exec('UPDATE visitors SET free_trial_succeeded_total=1');
  await f.pack('first'); await f.pack('second');
  // Premium consumes 20 credits across the FIFO 15+15 lots, not 20 photos.
  await f.job(); f.db.exec("UPDATE jobs SET output_tier='hd_premium'");
  await f.repo.reserveGeneration('j'); await f.repo.completeGeneration('j',{output_object_key:'fixture.png'});
  assert.deepEqual(f.db.prepare('SELECT credits_remaining FROM pack_credit_lots ORDER BY lot_id').all().map(r=>r.credits_remaining),[0,10]);
  assert.equal(f.one('SELECT SUM(credits) n FROM credit_debit_lots').n,20);
  const invoice=async(id,start,end)=>{
    const event={id,type:'invoice.paid'}; const c=await f.repo.claimStripeEvent(event);
    return f.repo.applyStripeInvoice(event,{visitorId:'v',subscriptionId:'sub',customerId:'cus',priceId:'price',plan:'sub_starter_monthly',invoiceId:id,periodStart:start,periodEnd:end},60,c.claimToken);
  };
  await invoice('first-period',2000,3000); assert.equal((await f.repo.getQuota('v')).credits_balance,70);
  f.clock(3000); await invoice('second-period',3000,4000);
  assert.equal((await f.repo.getQuota('v')).credits_balance,70);
  assert.equal(f.one("SELECT credits_remaining FROM pack_credit_lots WHERE lot_id='lot_second'").credits_remaining,10);
  assert.equal(f.one('SELECT count(*) n FROM subscription_credit_periods').n,2);
  assert.equal(f.db.prepare('PRAGMA foreign_key_check').all().length,0);
  f.db.close();
});

test('R10 actual SQL upload queue failure releases admission and replay never enqueues again',async()=>{
  const f=fixture(); await f.repo.ensureVisitor('v'); let attempts=0;
  const app=createApp({store:f.repo,providerEnabled:true,queue:{send:async()=>{attempts++;throw new Error('queue offline');}},assets:{putInput:async()=> 'fixture.png',deleteObject:async()=>{}},moderation:{check:async()=>({flagged:false}),readiness:{usable:true}}});
  const request=()=>{
    const bytes=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jX1sAAAAASUVORK5CYII=','base64');
    const form=new FormData();form.set('file',new Blob([bytes],{type:'image/png'}),'fixture.png');form.set('consent','true');
    return new Request('https://local.test/api/uploads',{method:'POST',headers:{cookie:'__Host-fpr_session=v','Idempotency-Key':'same-upload-fixture'},body:form});
  };
  assert.equal((await (await app.fetch(request())).json()).state,'failed');
  assert.equal((await (await app.fetch(request())).json()).state,'failed');
  assert.equal(attempts,1); assert.equal((await f.repo.getQuota('v')).trial_available,true);
  assert.equal(f.one('SELECT status FROM generation_reservations').status,'released');
  f.db.close();
});

test('R10 global submit cap is shared by distinct visitors and invalid pixel configuration fails closed',async()=>{
  const f=fixture(); const policy={maxGlobalSubmits:1,maxVisitorSubmits:1,windowSeconds:3600,maxInputPixels:16777216};
  for(const id of ['a','b']) { await f.repo.ensureVisitor(id); await f.repo.saveJob({job_id:id,visitor_id:id,state:'queued',input_object_key:'fixture.png',input_mime:'image/png',input_width:4096,input_height:4096}); await f.repo.reserveGeneration(id); }
  assert.equal(await f.repo.claimProviderSubmission('a',{...policy,maxInputPixels:0}),false);
  assert.equal(await f.repo.claimProviderSubmission('a',{...policy,maxInputPixels:16777217}),false);
  assert.equal(await f.repo.claimProviderSubmission('a',{...policy,maxInputPixels:1}),false);
  const admitted=await Promise.all(['a','b'].map(id=>f.repo.claimProviderSubmission(id,policy)));
  assert.equal(admitted.filter(Boolean).length,1);
  assert.equal(f.one("SELECT submits FROM provider_submit_budgets WHERE scope='global'").submits,1);
  f.db.close();
});

test('R10 cache drift after reservation is quarantined, never erased at success',async()=>{
  const f=fixture(); await f.repo.ensureVisitor('v'); f.db.exec('UPDATE visitors SET free_trial_succeeded_total=1');
  await f.pack(); await f.job(); await f.repo.reserveGeneration('j');
  f.db.exec('UPDATE visitors SET credits_balance=92');
  assert.equal(await f.repo.validateReservation('j'),false);
  await assert.rejects(f.repo.completeGeneration('j',{output_object_key:'result.png'}),/RESERVATION_REQUIRED/);
  assert.equal(f.one('SELECT credits_balance FROM visitors').credits_balance,92);
  assert.equal(f.one('SELECT count(*) n FROM credit_transactions').n,0);
  f.db.close();
});

test('R10 failed refund preserves the right to a new request while the old request remains idempotent', async () => {
  const f=fixture(); await f.repo.ensureVisitor('v'); await f.pack();
  await f.repo.reserveRefund('lot_cs','v','failed-request');
  await f.repo.finalizeRefund('failed-request','re_failed','failed');
  const next=await f.repo.reserveRefund('lot_cs','v','new-request');
  assert.equal(next.refundableCredits,15);
  assert.equal((await f.repo.getRefundRequest('failed-request','v')).status,'failed');
  assert.equal((await f.repo.getQuota('v')).credits_balance,0);
  f.db.close();
});

test('R10 pack admission and atomic success create exactly one transaction with pack source', async () => {
  const f = fixture(); await f.repo.ensureVisitor('v');
  f.db.exec("UPDATE visitors SET free_trial_succeeded_total=1 WHERE visitor_id='v'");
  await f.pack(); await f.job();
  assert.equal(await f.repo.reserveGeneration('j'), true);
  await f.repo.completeGeneration('j', { output_object_key: 'result.png' });
  await f.repo.completeGeneration('j', { output_object_key: 'result.png' });
  assert.equal(f.one('SELECT count(*) n FROM credit_transactions').n, 1);
  assert.equal(f.one('SELECT source FROM credit_transactions').source, 'pack');
  assert.equal(f.one('SELECT credits_balance FROM visitors').credits_balance, 10);
  assert.equal(f.one('SELECT credits_used FROM pack_credit_lots').credits_used, 5);
  f.db.close();
});

test('R10 API rejects exhausted trial with zero balance before queue submission', async () => {
  const f=fixture(); await f.repo.ensureVisitor('v');
  f.db.exec("UPDATE visitors SET free_trial_succeeded_total=1");
  let submits=0;
  const app=createApp({store:f.repo,providerEnabled:true,queue:{send:async()=>{submits++;}},assets:{putInput:async()=> 'fixture.png',deleteObject:async()=>{}},moderation:{check:async()=>({flagged:false}),readiness:{usable:true}}});
  const bytes=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jX1sAAAAASUVORK5CYII=','base64');
  const form=new FormData(); form.append('file',new Blob([bytes],{type:'image/png'}),'fixture.png'); form.append('consent','true');
  const response=await app.fetch(new Request('https://local.test/api/uploads',{method:'POST',headers:{cookie:'__Host-fpr_session=v'},body:form}));
  assert.notEqual(response.status,202); assert.equal(submits,0);
  f.db.close();
});

test('R10 concurrency last credit/trial, concurrent completion exactly once, failed mutation rollback', async () => {
  for(const trial of [true,false]) {
    const f=fixture(); await f.repo.ensureVisitor('v');
    if(!trial) {
      f.db.exec('UPDATE visitors SET free_trial_succeeded_total=1'); await f.pack();
      for(const id of ['used1','used2']) { await f.job(id); await f.repo.reserveGeneration(id); await f.repo.completeGeneration(id,{output_object_key:'old.png'}); }
    }
    await f.job('a'); await f.job('b');
    const admitted=await Promise.all([f.repo.reserveGeneration('a'),f.repo.reserveGeneration('b')]);
    assert.equal(admitted.filter(Boolean).length,1);
    const id=admitted[0]?'a':'b';
    const results=await Promise.all([f.repo.completeGeneration(id,{output_object_key:'result.png'}),f.repo.completeGeneration(id,{output_object_key:'result.png'})]);
    assert.equal(results.length,2);
    assert.equal(f.one('SELECT count(*) n FROM credit_transactions').n,trial?1:3);
    f.db.close();
  }
});

test('R10 retention preserves unresolved provider ID in accounting reservation after private asset tombstone',async()=>{
  const f=fixture(); await f.repo.ensureVisitor('v'); await f.job(); await f.repo.reserveGeneration('j'); await f.repo.transitionJob('j','queued','processing');
  await f.repo.claimProviderSubmission('j',{maxGlobalSubmits:1,maxVisitorSubmits:1,windowSeconds:3600,maxInputPixels:16777216});
  await f.repo.persistProviderRequest('j','request_for_reconciliation','queued'); await f.repo.markGenerationUnknown('j');
  await f.repo.markRetentionExpired('j',1000000);
  const r=await f.repo.getGenerationReservation('j');
  assert.equal(r.provider_request_id,'request_for_reconciliation'); assert.equal(r.status,'unknown');
  assert.equal((await f.repo.getJob('j','v')).input_object_key,'deleted/j');
  f.db.close();
});

test('R10 Stripe refund read uses GET and returns verification fields without creating payment objects',async()=>{
  let calls=0;
  const stripe=createStripeClient({apiKey:['sk','test','fixture'].join('_'),webhookSecret:'whsec_fixture',paymentEnabled:true,origin:'https://local.test',transport:async(url,init)=>{
    calls++; assert.equal(url,'https://api.stripe.com/v1/refunds/re_fixture'); assert.equal(init.method,'GET'); assert.equal(init.body,undefined);
    return new Response(JSON.stringify({id:'re_fixture',status:'succeeded',amount:499,payment_intent:'pi_cs'}));
  }});
  assert.deepEqual(await stripe.retrieveRefund('re_fixture'),{refund_id:'re_fixture',status:'succeeded',amount_minor:499,payment_intent_id:'pi_cs'});
  await assert.rejects(stripe.retrieveRefund('../other'),/INVALID_REQUEST/); assert.equal(calls,1);
});

test('R10 durable refund recovery retrieves the existing external ID and validates payment ownership',async()=>{
  const f=fixture(); await f.repo.ensureVisitor('v'); await f.pack(); let creates=0,reads=0,wrong=true;
  const stripeClient={paymentEnabled:true,createRefund:async()=>{creates++; return {refund_id:'re_fixture',status:'pending',amount_minor:499};},retrieveRefund:async id=>{reads++; assert.equal(id,'re_fixture'); return {refund_id:id,status:'succeeded',amount_minor:499,payment_intent_id:wrong?'pi_other':'pi_cs'};}};
  const app=createApp({store:f.repo,paymentEnabled:true,stripeClient});
  const req=()=>new Request('https://local.test/api/billing/refund',{method:'POST',headers:{cookie:'__Host-fpr_session=v','content-type':'application/json','Idempotency-Key':'fixture-refund-key-002'},body:JSON.stringify({lot_id:'lot_cs'})});
  await app.fetch(req()); await app.fetch(req()); assert.equal(f.one('SELECT credits_reserved FROM pack_credit_lots').credits_reserved,15);
  wrong=false; const final=await (await app.fetch(req())).json(); assert.equal(final.status,'succeeded');
  assert.equal(creates,1); assert.equal(reads,2); assert.equal(f.one('SELECT credits_refunded FROM pack_credit_lots').credits_refunded,15);
  f.db.close();
});

test('R10 definitive failure permits one re-reserved retry; unknown never authorizes retry',async()=>{
  const f=fixture(); await f.repo.ensureVisitor('v'); await f.job(); await f.repo.reserveGeneration('j');
  await f.repo.releaseGeneration('j',{confirmed:true}); await f.repo.updateJob('j',{state:'failed'});
  assert.equal(await f.repo.claimRetry('j','failed','queued'),true);
  assert.equal(await f.repo.reserveGeneration('j'),true);
  assert.equal((await f.repo.getQuota('v')).trial_available,false);
  await f.repo.markGenerationUnknown('j');
  assert.equal(await f.repo.claimRetry('j','processing','queued'),false);
  f.db.close();
});

test('R10 actual SQL consumer pending outcome retains reservation then trusted failure releases without resubmit',async()=>{
  const f=fixture(); await f.repo.ensureVisitor('v'); await f.job(); await f.repo.reserveGeneration('j');
  let submits=0,state='unknown';
  const env={REPOSITORY:f.repo,GENERATION_POLICY:{maxGlobalSubmits:2,maxVisitorSubmits:2,windowSeconds:3600,maxInputPixels:16777216},INPUT_BUCKET:{get:async()=>({arrayBuffer:async()=>new Uint8Array([1]).buffer})},OUTPUT_BUCKET:{put:async()=>{}},MODERATION:{check:async()=>({flagged:false})},PROVIDER:{submit:async()=>{submits++; return {request_id:'req'};},status:async()=>({state}),result:async()=>({bytes:new Uint8Array([1])})}};
  const message={body:{job_id:'j',visitor_id:'v'},ack(){}};
  const first=await processQueueMessage(message,env); assert.equal(first.held,true);
  assert.equal((await f.repo.getGenerationReservation('j')).status,'unknown');
  state='failed'; await processQueueMessage(message,env);
  assert.equal(submits,1);
  assert.equal((await f.repo.getGenerationReservation('j')).status,'released');
  assert.equal((await f.repo.getQuota('v')).trial_available,true);
  f.db.close();
});

test('R10 real SQL completion CHECK and zero-row failures leave lot/job/cache/main transaction unchanged',async()=>{
  for(const failure of ['check','zero']) {
    const f=fixture(); await f.repo.ensureVisitor('v'); f.db.exec('UPDATE visitors SET free_trial_succeeded_total=1'); await f.pack(); await f.job(); await f.repo.reserveGeneration('j');
    if(failure==='check') f.db.exec("CREATE TRIGGER inject_failure BEFORE UPDATE OF credits_remaining ON pack_credit_lots BEGIN SELECT RAISE(ABORT,'injected CHECK'); END");
    else f.db.exec("UPDATE jobs SET state='deleted' WHERE job_id='j'");
    await assert.rejects(f.repo.completeGeneration('j',{output_object_key:'result.png'}));
    assert.equal(f.one('SELECT count(*) n FROM credit_transactions').n,0);
    assert.equal(f.one('SELECT credits_balance FROM visitors').credits_balance,15);
    assert.deepEqual(Object.values(f.one('SELECT credits_remaining,credits_used,credits_job_reserved FROM pack_credit_lots')),[15,0,5]);
    assert.equal(f.one('SELECT status FROM generation_reservations').status,'reserved');
    f.db.close();
  }
});

test('R10 expiry boundary/cron delay, disputed lot, and refund release do not leak usable credits',async()=>{
  const f=fixture(); await f.repo.ensureVisitor('v'); f.db.exec('UPDATE visitors SET free_trial_succeeded_total=1'); await f.pack();
  const expiry=f.one('SELECT expires_at FROM pack_credit_lots').expires_at;
  f.clock(expiry-1); assert.equal((await f.repo.getQuota('v')).credits_balance,15);
  f.clock(expiry); assert.equal((await f.repo.getQuota('v')).credits_balance,0);
  f.clock(expiry+1); await f.repo.expirePackLots(); assert.equal((await f.repo.getQuota('v')).credits_balance,0);
  assert.equal(f.one('SELECT credits_balance FROM visitors').credits_balance,15);
  f.clock(2000); f.db.exec("UPDATE pack_credit_lots SET status='disputed'");
  await f.job(); assert.equal(await f.repo.reserveGeneration('j'),false);
  f.db.exec("UPDATE pack_credit_lots SET status='active'");
  await f.repo.reserveRefund('lot_cs','v','r'); assert.equal(await f.repo.reserveGeneration('j'),false);
  await f.repo.finalizeRefund('r','re_failed','failed'); await f.repo.finalizeRefund('r','re_failed','failed');
  assert.equal((await f.repo.getQuota('v')).credits_balance,15);
  assert.equal(await f.repo.reserveGeneration('j'),true);
  f.db.close();
});

test('R10 populated historical upgrade preserves pack/child rows and quarantines unexplained aggregate',async()=>{
  const f=fixture({upgrade:true,upgradeSeed:db=>db.exec(`
    INSERT INTO visitors(visitor_id,first_seen_at,last_seen_at,created_at,updated_at,credits_balance) VALUES('v',1,1,1,1,15);
    INSERT INTO stripe_checkout_sessions(session_id,visitor_id,plan_key,price_id,mode,created_at) VALUES('cs','v','pack_small','price_fixture','payment',1);
    INSERT INTO pack_credit_lots(lot_id,session_id,visitor_id,granted_at,expires_at,payment_intent_id,amount_paid_minor,credits_granted,credits_remaining,credits_reserved,status,created_at) VALUES('lot_cs','cs','v',1,999999,'pi_fixture',499,15,15,15,'refund_pending',1);
    INSERT INTO pack_refund_requests(refund_id,lot_id,visitor_id,refundable_credits,amount_minor,idempotency_key,status,created_at,updated_at) VALUES('oldr','lot_cs','v',15,499,'oldr','reserved',1,1);
  `)});
  assert.equal(f.one('PRAGMA integrity_check').integrity_check,'ok');
  assert.equal(f.db.prepare('PRAGMA foreign_key_check').all().length,0);
  assert.equal(f.one("SELECT expires_at FROM pack_credit_lots").expires_at,999999);
  assert.equal((await f.repo.getQuota('v')).credits_balance,0);
  assert.equal((await f.repo.getQuota('legacy')).reconciliation_required,true);
  assert.equal((await f.repo.getQuota('legacy')).historical_credits_balance,23);
  assert.equal(f.one("SELECT status FROM pack_refund_requests WHERE refund_id='oldr'").status,'unknown');
  assert.equal(await f.repo.claimRefundSubmission('oldr','v'),false);
  assert.equal(await f.repo.finalizeRefund('oldr','re_old','succeeded'),true);
  assert.equal(f.one('SELECT credits_refunded FROM pack_credit_lots').credits_refunded,15);
  f.db.close();
});

test('R10 partial refund after success rounds down and duplicate concurrent reserve cannot strand credits',async()=>{
  const f=fixture(); await f.repo.ensureVisitor('v'); f.db.exec('UPDATE visitors SET free_trial_succeeded_total=1'); await f.pack(); await f.job(); await f.repo.reserveGeneration('j'); await f.repo.completeGeneration('j',{output_object_key:'result.png'});
  assert.equal((await f.repo.refundQuote('lot_cs','v')).amountMinor,332);
  const results=await Promise.allSettled([f.repo.reserveRefund('lot_cs','v','a'),f.repo.reserveRefund('lot_cs','v','b')]);
  assert.equal(results.filter(r=>r.status==='fulfilled' && r.value).length,1);
  assert.equal(f.one('SELECT count(*) n FROM pack_refund_requests').n,1);
  const id=f.one('SELECT refund_id FROM pack_refund_requests').refund_id;
  await f.repo.finalizeRefund(id,'re_partial','succeeded');
  assert.deepEqual(Object.values(f.one('SELECT credits_used,credits_remaining,credits_refunded FROM pack_credit_lots')),[5,0,10]);
  assert.equal(f.one('SELECT refunded_minor FROM pack_credit_lots').refunded_minor,332);
  f.db.close();
});

test('R10 quota API reports reserved trial unavailable and explicit reconciliation without erasing history',async()=>{
  const f=fixture({upgrade:true}); await f.repo.ensureVisitor('v'); await f.job(); await f.repo.reserveGeneration('j');
  const app=createApp({store:f.repo});
  const get=async owner=>(await app.fetch(new Request('https://local.test/api/quota',{headers:{cookie:`__Host-fpr_session=${owner}`}}))).json();
  assert.equal((await get('v')).trial.available,false);
  const old=await get('legacy'); assert.equal(old.reconciliation_required,true); assert.equal(old.historical_credits_balance,23);
  assert.equal(f.one("SELECT credits_balance FROM visitors WHERE visitor_id='legacy'").credits_balance,23);
  f.db.close();
});

test('R10 refund API never confirms pending or releases a timeout; durable replay makes no second refund', async () => {
  for(const mode of ['pending','timeout','local_failure']) {
    const f=fixture(); await f.repo.ensureVisitor('v'); await f.pack(); let calls=0;
    const stripeClient={paymentEnabled:true,createRefund:async()=>{calls++; if(mode==='timeout') throw new Error('timeout'); return {refund_id:'re_fixture',status:mode==='pending'?'pending':'succeeded',amount_minor:499};}};
    const app=createApp({store:f.repo,paymentEnabled:true,stripeClient});
    if(mode==='local_failure') f.db.exec("CREATE TRIGGER inject_failure BEFORE UPDATE OF credits_refunded ON pack_credit_lots BEGIN SELECT RAISE(ABORT,'injected local failure'); END");
    const req=()=>new Request('https://local.test/api/billing/refund',{method:'POST',headers:{cookie:'__Host-fpr_session=v','content-type':'application/json','Idempotency-Key':'fixture-refund-key-001'},body:JSON.stringify({lot_id:'lot_cs'})});
    const first=await app.fetch(req()); const firstBody=await first.json();
    assert.notEqual(firstBody.status,'succeeded');
    assert.equal(f.one('SELECT credits_reserved FROM pack_credit_lots').credits_reserved,15);
    await app.fetch(req()); assert.equal(calls,1);
    assert.equal((await f.repo.getQuota('v')).credits_balance,0);
    f.db.close();
  }
});

test('R10 consumer budget fail-closed, one global submission, and durable replay prevention', async () => {
  const f=fixture(); await f.repo.ensureVisitor('v'); await f.job();
  assert.equal(await f.repo.reserveGeneration('j'),true);
  assert.equal(await f.repo.claimProviderSubmission('j',{}),false);
  const policy={maxGlobalSubmits:1,maxVisitorSubmits:1,windowSeconds:3600,maxInputPixels:16777216};
  assert.equal(await f.repo.claimProviderSubmission('j',policy),true);
  assert.equal(await f.repo.claimProviderSubmission('j',policy),false);
  assert.equal(f.one("SELECT submits FROM provider_submit_budgets WHERE scope='global'").submits,1);
  await f.repo.markGenerationUnknown('j');
  assert.equal(await f.repo.releaseGeneration('j'),false);
  assert.equal((await f.repo.getQuota('v')).trial_available,false);
  f.db.close();
});

test('R10 pack fulfillment zero-row failure rolls back every SQL mutation', async () => {
  const f=fixture(); await f.repo.ensureVisitor('v');
  await f.repo.recordStripeCheckoutSession({session_id:'bad'},{visitorId:'v',plan:'pack_small',priceId:'price_fixture',mode:'payment'});
  f.db.exec("UPDATE stripe_checkout_sessions SET fulfilled_at=1 WHERE session_id='bad'");
  const event={id:'bad_event',type:'checkout.session.completed'}; const claim=await f.repo.claimStripeEvent(event);
  await assert.rejects(f.repo.applyStripePack(event,{sessionId:'bad',visitorId:'v',plan:'pack_small',priceId:'price_fixture',paymentIntentId:'pi_bad',customerId:'cus',credits:15,amountPaidMinor:499},claim.claimToken),/constraint/i);
  assert.equal(f.one('SELECT credits_balance FROM visitors').credits_balance,0);
  assert.equal(f.one('SELECT count(*) n FROM stripe_pack_purchases').n,0);
  assert.equal(f.one('SELECT count(*) n FROM pack_credit_lots').n,0);
  assert.equal(f.one('SELECT state FROM stripe_events').state,'processing');
  f.db.close();
});

test('R10 refund pending/unknown retains funds and confirmed success conserves remaining+used+refunded', async () => {
  const f=fixture(); await f.repo.ensureVisitor('v'); await f.pack();
  const request=await f.repo.reserveRefund('lot_cs','v','r1');
  assert.equal(request.amountMinor,499);
  assert.equal((await f.repo.getQuota('v')).credits_balance,0);
  await f.repo.finalizeRefund('r1','re_fixture','pending');
  assert.equal(f.one('SELECT credits_reserved FROM pack_credit_lots').credits_reserved,15);
  await f.repo.finalizeRefund('r1','re_fixture','unknown');
  assert.equal(f.one('SELECT status FROM pack_refund_requests').status,'unknown');
  assert.equal(await f.repo.finalizeRefund('r1','re_fixture','succeeded'),true);
  assert.equal(await f.repo.finalizeRefund('r1','re_fixture','succeeded'),true);
  const lot=f.one('SELECT * FROM pack_credit_lots');
  assert.deepEqual([lot.credits_remaining,lot.credits_used,lot.credits_refunded,lot.credits_reserved],[0,0,15,0]);
  assert.equal(f.one('SELECT credits_balance FROM visitors').credits_balance,0);
  f.db.close();
});

test('R10 renewal preserves packs; duplicate invoice/period and older invoices do not refresh consumption', async () => {
  const f=fixture(); await f.repo.ensureVisitor('v'); await f.pack();
  const invoice=async (id,start=2000,end=3000,invoiceId=id) => {
    const event={id,type:'invoice.paid'}; const claim=await f.repo.claimStripeEvent(event);
    return f.repo.applyStripeInvoice(event,{visitorId:'v',subscriptionId:'sub',customerId:'cus',priceId:'price',plan:'sub_starter_monthly',invoiceId,periodStart:start,periodEnd:end},60,claim.claimToken);
  };
  assert.equal(await invoice('in1'),true);
  assert.equal(f.one('SELECT credits_balance FROM visitors').credits_balance,75);
  assert.equal(await invoice('duplicate',2000,3000,'in1'),false);
  assert.equal(await invoice('sameperiod'),false);
  assert.equal(await invoice('older',1000,2000),false);
  assert.equal(f.one('SELECT count(*) n FROM subscription_credit_periods').n,1);
  f.db.exec("UPDATE subscriptions SET status='canceled'");
  assert.equal((await f.repo.getQuota('v')).credits_balance,75);
  f.clock(3000);
  assert.equal((await f.repo.getQuota('v')).credits_balance,15);
  f.db.close();
});
