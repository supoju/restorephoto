/** @jest-environment node */
import { installClarityConsent } from '@/lib/analytics-head';
const { JSDOM } = require('jsdom');
const sessions: any[] = [];
afterEach(() => { sessions.splice(0).forEach(d => d.window.close()); });
const flush = () => new Promise(resolve => setImmediate(resolve));
async function setup({ path = '/', choice = null as string | null, account = false as boolean | null, gpc = false, pending = false } = {}) {
  const d = new JSDOM('<html><head></head><body><input type="file"></body></html>', { url: 'https://restorephoto.org' + path });
  sessions.push(d);
  const w = d.window;
  if (choice) w.localStorage.setItem('restorephoto-clarity-consent-v2', choice);
  let finish!: (value: unknown) => void;
  const response = { ok: true, json: async () => ({ authenticated: account }) };
  w.fetch = jest.fn(() => pending ? new Promise(resolve => { finish = resolve; }) : Promise.resolve(response));
  Object.defineProperty(w.navigator, 'globalPrivacyControl', { value: gpc });
  const load = jest.fn(() => { w.clarity = jest.fn(); });
  installClarityConsent(w, load);
  await flush();
  return { w, load, resolveAccount: () => finish(response) };
}
function choose(w: any, value: string) {
  w.localStorage.setItem('restorephoto-clarity-consent-v2', value);
  w.dispatchEvent(new w.Event('fpr:cookie-consent'));
}

test('no load before consent; explicit consent starts once after masking', async () => {
  const { w, load } = await setup();
  expect(load).not.toHaveBeenCalled();
  choose(w, 'granted');
  await flush();
  expect(load).toHaveBeenCalledTimes(1);
  expect(w.document.body.getAttribute('data-clarity-mask')).toBe('true');
  installClarityConsent(w, load);
  choose(w, 'granted');
  await flush();
  expect(load).toHaveBeenCalledTimes(1);
});

test.each(['/tools/crop-rotate-photo/','/auth/complete/','/contact/','/api/jobs/private','/pricing/?checkout=success','/unknown-private'])('excludes sensitive path %s', async path => {
  const { w, load } = await setup({ path, choice: 'granted' });
  expect(load).not.toHaveBeenCalled();
  expect(w.fetch).not.toHaveBeenCalled();
});

test.each([true, null])('signed-in or unverifiable account %s cannot start', async account => {
  const { load } = await setup({ choice: 'granted', account });
  expect(load).not.toHaveBeenCalled();
});

test('denial and Global Privacy Control prevent loading', async () => {
  for (const args of [{ choice: 'denied' }, { choice: 'granted', gpc: true }]) {
    expect((await setup(args)).load).not.toHaveBeenCalled();
  }
});

test.each(['deny', 'file', 'private-preview'])('%s stops collection without restarting in the same document', async action => {
  const { w, load } = await setup({ choice: 'granted' });
  expect(load).toHaveBeenCalledTimes(1);
  if (action === 'deny') choose(w, 'denied');
  else if (action === 'file') w.document.querySelector('input').dispatchEvent(new w.Event('change', { bubbles: true }));
  else w.dispatchEvent(new w.Event('restorephoto:private-preview'));
  expect(w.clarity).toHaveBeenLastCalledWith('stop');
  choose(w, 'granted');
  await flush();
  expect(load).toHaveBeenCalledTimes(1);
});

test('photo selection while account check is pending prevents late recording start', async () => {
  const { w, load, resolveAccount } = await setup({ path: '/restore-blurry-face-photo/', choice: 'granted', pending: true });
  w.document.querySelector('input').dispatchEvent(new w.Event('change', { bubbles: true }));
  resolveAccount();
  await flush();
  expect(load).not.toHaveBeenCalled();
});
