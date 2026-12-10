import { execFileSync } from 'node:child_process';
import { readFileSync, statSync, writeFileSync } from 'node:fs';

const check = process.argv.includes('--check');
const offersUrl = new URL('../../worker/src/restoration-offers.js', import.meta.url);
const offersRepoPath = 'apps/worker/src/restoration-offers.js';

async function loadOffers() {
  try {
    statSync(offersUrl);
  } catch (error) {
    if (!check || error.code !== 'ENOENT') throw error;
    // Sparse previews can omit the Worker tree. Check against this checkout's
    // committed backend source, not against the generated frontend catalog.
    let source;
    try {
      source = execFileSync('git', ['cat-file', 'blob', `HEAD:${offersRepoPath}`], {
        cwd: new URL('../../../', import.meta.url),
        stdio: ['ignore', 'pipe', 'ignore'],
      });
    } catch (cause) {
      throw new Error(`Restoration offer parity requires ${offersRepoPath}; it is missing from the working tree and could not be read from HEAD.`, { cause });
    }
    console.log(`Restoration offer parity: using committed source HEAD:${offersRepoPath}`);
    return import(`data:text/javascript;base64,${source.toString('base64')}`);
  }
  // Do not fall back if a present source fails to load or evaluate.
  return import(offersUrl.href);
}

const { RESTORATION_OFFERS, OFFER_VERSION } = await loadOffers();
const path=new URL('../src/lib/restoration-plans.generated.ts',import.meta.url);
const plans=RESTORATION_OFFERS.map(p=>({slug:p.plan,name:p.name,amountCents:p.amountCents,restorations:p.restorations,group:p.mode==='payment'?'one_time':'monthly',cadence:p.mode==='payment'?'one_time':'monthly',priceLabel:`$${(p.amountCents/100).toFixed(2)}${p.mode==='subscription'?' per month':' one-time'}`,creditsLabel:`${p.credits.toLocaleString('en-US')} credits${p.mode==='subscription'?' per paid billing period':''}`,photoCountLabel:`${p.restorations} restorations${p.mode==='subscription'?'/month':''}`,popular:Boolean(p.popular),points:p.mode==='payment'?['One-time payment','No automatic renewal','Valid for 12 months']:['Renews monthly','Cancel anytime','Unused restorations expire at the end of each billing period'],audience:'',cta:`Buy ${p.name}`}));
const content=`// Generated from the immutable backend offers. Run generate-restoration-plans.mjs.\nexport const OFFER_VERSION = ${JSON.stringify(OFFER_VERSION)} as const;\nexport const RESTORATION_PLANS = ${JSON.stringify(plans,null,2)} as const;\n`;
if (check) {
  // Git may check out the generated catalog with CRLF. Ignore only that
  // line-ending difference; all other content must match the backend offers.
  const existing = readFileSync(path, 'utf8').replace(/\r\n/g, '\n');
  if (existing !== content) {
    throw Error('Restoration plans are out of sync with backend; regenerate the frontend catalog from a full checkout');
  }
  console.log('Restoration offer parity OK');
} else {
  writeFileSync(path, content);
  console.log('Generated 5 backend-matched restoration plans');
}
