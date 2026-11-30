import test from 'node:test';import assert from 'node:assert/strict';
import {RESTORATION_OFFERS,RESTORATION_CREDIT_COST} from '../src/restoration-offers.js';
test('approved credit catalog has three one-time packs, explicit credits and calendar expiry',()=>{
 assert.equal(RESTORATION_CREDIT_COST,1);
 assert.deepEqual(RESTORATION_OFFERS.map(p=>[p.plan,p.amountCents,p.credits,p.mode,p.expiryMonths]),[['credits_starter',299,25,'payment',12],['credits_family',599,60,'payment',12],['credits_archive',999,120,'payment',12]]);
});
