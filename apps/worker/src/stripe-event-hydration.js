// Stripe webhook objects intentionally omit expandable resources. Retrieve only
// Stripe-owned IDs after signature/mode checks; never trust browser price data.
function sameMetadata(a,b) {
  if(!a || !b || typeof a!=='object' || typeof b!=='object' || Array.isArray(a) || Array.isArray(b)) return false;
  const keys=Object.keys(a);
  return keys.length===Object.keys(b).length && keys.every(key=>Object.prototype.hasOwnProperty.call(b,key) && typeof a[key]==='string' && a[key]===b[key]);
}
export async function hydrateR12StripeEvent(event, get) {
  const original=event?.data?.object;
  const prefix=event?.type==='checkout.session.completed'?'cs_':event?.type==='invoice.paid'?'in_':null;
  if(!prefix || typeof original?.id!=='string' || !new RegExp(`^${prefix}[A-Za-z0-9_]+$`).test(original.id)) throw new Error('stripe_object_invalid');
  const path=prefix==='cs_'?`/v1/checkout/sessions/${original.id}?expand[]=line_items`:`/v1/invoices/${original.id}?expand[]=payments`;
  const full=await get(path);
  if(full?.id!==original.id || full.livemode!==event.livemode) throw new Error('stripe_object_mismatch');
  if(prefix==='cs_') {
    if(full.payment_status!=='paid' || full.mode!==original.mode || !sameMetadata(full.metadata,original.metadata)) throw new Error('stripe_checkout_mismatch');
    if(full.line_items?.has_more || full.line_items?.data?.length!==1) throw new Error('stripe_line_items_invalid');
    return {...event,data:{...event.data,object:full}};
  }
  if(full.status!=='paid' || full.lines?.has_more || full.lines?.data?.length!==1) throw new Error('stripe_invoice_invalid');
  const line=full.lines.data[0];
  const priceId=typeof line.price==='string'?line.price:line.price?.id || line.pricing?.price_details?.price;
  if(typeof priceId!=='string' || !/^price_[A-Za-z0-9_]+$/.test(priceId)) throw new Error('stripe_price_invalid');
  const price=await get(`/v1/prices/${priceId}`);
  if(price?.id!==priceId || price.livemode!==event.livemode) throw new Error('stripe_price_mismatch');
  if(!Number.isSafeInteger(line.period?.start)||!Number.isSafeInteger(line.period?.end)||line.period.end<=line.period.start)throw new Error('stripe_period_invalid');
  return {...event,data:{...event.data,object:{...full,period_start:line.period.start,period_end:line.period.end,lines:{...full.lines,data:[{...line,price}]}}}};
}
