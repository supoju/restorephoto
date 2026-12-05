import test from 'node:test';import assert from 'node:assert/strict';
import {RESTORATION_OFFERS,RESTORATION_CREDIT_COST} from '../src/restoration-offers.js';
test('approved credit catalog has two monthly subscriptions and two one-time packs, explicit credits and calendar expiry',()=>{
 assert.equal(RESTORATION_CREDIT_COST,1);
 assert.deepEqual(RESTORATION_OFFERS.map(p=>[p.plan,p.amountCents,p.credits,p.mode,p.expiryMonths]),[['monthly_family_20261205',599,120,'subscription',null],['monthly_archive_20261205',999,240,'subscription',null],['oneoff_small_20261205',299,24,'payment',12],['oneoff_album_20261205',699,64,'payment',12]]);
});
