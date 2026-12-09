import { readFileSync } from 'node:fs';
import { configureClarityConsent } from '@/lib/analytics-head';

const denied = { ad_Storage: 'denied', analytics_Storage: 'denied' };
const granted = { ad_Storage: 'denied', analytics_Storage: 'granted' };
const flush = async () => { await Promise.resolve(); await Promise.resolve(); };
const originalFetch = window.fetch;
const choice = 'restorephoto-clarity-consent-v2';
const listeners: Array<() => void> = [];

beforeEach(() => {
  for (const target of [window, document]) {
    const add = target.addEventListener.bind(target) as EventTarget['addEventListener'];
    jest.spyOn(target as EventTarget, 'addEventListener').mockImplementation((name, listener, options) => {
      add(name, listener, options);
      listeners.push(() => target.removeEventListener(name, listener, options));
    });
  }
  history.replaceState({}, '', '/');
  localStorage.clear();
  window.fetch = jest.fn(async () => ({ ok: true, json: async () => ({ authenticated: false }) } as Response));
});
afterEach(() => {
  listeners.splice(0).forEach(remove => remove());
  jest.restoreAllMocks();
  window.fetch = originalFetch;
  document.body.removeAttribute('data-clarity-mask');
  localStorage.clear();
});

test('defaults to denied, masks content, and grants storage only after opt-in and an anonymous account check', async () => {
  const command = jest.fn();
  configureClarityConsent(command);
  expect(command.mock.calls).toEqual([['consentv2', denied]]);
  expect(document.body.getAttribute('data-clarity-mask')).toBe('true');
  expect(window.fetch).not.toHaveBeenCalled();
  localStorage.setItem(choice, 'granted');
  window.dispatchEvent(new Event('fpr:cookie-consent'));
  await flush();
  expect(command).toHaveBeenLastCalledWith('consentv2', granted);
  localStorage.removeItem(choice);
  window.dispatchEvent(new Event('fpr:cookie-consent'));
  expect(command.mock.calls.slice(-2)).toEqual([['consentv2', denied], ['stop']]);
});

test.each(['/tools/crop-rotate-photo/', '/auth/complete/', '/contact/', '/pricing/?checkout=success'])('queues a stop on sensitive route %s', path => {
  history.replaceState({}, '', path);
  localStorage.setItem(choice, 'granted');
  const command = jest.fn();
  configureClarityConsent(command);
  expect(command.mock.calls).toEqual([['consentv2', denied], ['stop']]);
  expect(window.fetch).not.toHaveBeenCalled();
});

test('private preview handoff stops collection even while the account check is pending', async () => {
  localStorage.setItem(choice, 'granted');
  const command = jest.fn();
  configureClarityConsent(command);
  window.dispatchEvent(new Event('restorephoto:private-preview'));
  await flush();
  expect(command).not.toHaveBeenCalledWith('consentv2', granted);
  expect(command).toHaveBeenLastCalledWith('stop');
});

test('SSR does not emit a legacy vendor initializer', () => {
  const source = readFileSync('src/entry-server.tsx', 'utf8');
  expect(source).not.toMatch(/clarity-consent\.js|ANALYTICS_HEAD/);
});
