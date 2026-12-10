import { RESTORATION_OFFERS, OFFER_VERSION } from '../../worker/src/restoration-offers.js';
import { readFileSync, writeFileSync } from 'node:fs';
const path=new URL('../src/lib/restoration-plans.generated.ts',import.meta.url);
const plans=RESTORATION_OFFERS.map(p=>({slug:p.plan,name:p.name,amountCents:p.amountCents,restorations:p.restorations,group:p.mode==='payment'?'one_time':'monthly',cadence:p.mode==='payment'?'one_time':'monthly',priceLabel:`$${(p.amountCents/100).toFixed(2)}${p.mode==='subscription'?' per month':' one-time'}`,creditsLabel:`${p.credits.toLocaleString('en-US')} credits${p.mode==='subscription'?' per paid billing period':''}`,photoCountLabel:`${p.restorations} restorations${p.mode==='subscription'?'/month':''}`,popular:Boolean(p.popular),points:p.mode==='payment'?['One-time payment','No automatic renewal','Valid for 12 months']:['Renews monthly','Cancel anytime','Unused restorations expire at the end of each billing period'],audience:'',cta:`Buy ${p.name}`}));
const content=`// Generated from the immutable backend offers. Run generate-restoration-plans.mjs.\nexport const OFFER_VERSION = ${JSON.stringify(OFFER_VERSION)} as const;\nexport const RESTORATION_PLANS = ${JSON.stringify(plans,null,2)} as const;\n`;
if (process.argv.includes('--check')) {
  // Ignore only checkout CRLF conversion; all other bytes must still match.
  const existing = readFileSync(path, 'latin1').replace(/\r\n/g, '\n');
  const expected = Buffer.from(content, 'utf8').toString('latin1');
  if (existing !== expected) throw Error('Restoration plans are out of sync with backend');
  console.log('Restoration offer parity OK');
}
else{writeFileSync(path,content);console.log('Generated 5 backend-matched restoration plans');}
