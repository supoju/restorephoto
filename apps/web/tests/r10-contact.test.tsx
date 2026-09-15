import React from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import { ContactPage } from '@/pages/Contact';
import type { FetchLike } from '@/lib/api-client';

afterEach(cleanup);

const TOPICS = [
  ['Support', 'Support'],
  ['Refund', 'Refund'],
  ['Deletion request', 'Deletion'],
  ['Abuse report', 'Abuse'],
  ['Copyright / privacy complaint', 'Copyright_Privacy'],
] as const;

function fillAndSubmit(label = 'Support') {
  fireEvent.change(screen.getByLabelText(/Your name/), { target: { value: 'Test User' } });
  fireEvent.change(screen.getByLabelText(/Email \(required/), { target: { value: 'test@example.com' } });
  const option = screen.getByRole('option', { name: label }) as HTMLOptionElement;
  fireEvent.change(screen.getByLabelText('Topic'), { target: { value: option.value } });
  fireEvent.change(screen.getByLabelText(/Message \(required/), { target: { value: 'Please help with my request.' } });
  fireEvent.click(screen.getByRole('checkbox'));
  fireEvent.click(screen.getByTestId('contact-submit'));
}

function fixture(status: number, body: unknown) {
  const calls: Array<{ input: RequestInfo | URL; init?: RequestInit }> = [];
  const fetcher: FetchLike = async (input, init) => {
    calls.push({ input, init });
    return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
  };
  return { calls, fetcher };
}

const RECEIVED = 'Your request has been received. Keep the reference for follow-up.';
const UNKNOWN = 'We could not confirm your request. Keep your message and contact support@restorephoto.org for help.';

describe('R10 F5 contact contract', () => {
  test('202 with a reference shows only frozen receipt copy and reference', async () => {
    const { fetcher } = fixture(202, { request_id: 'contact-reference' });
    render(<ContactPage apiFetcher={fetcher} />);
    fillAndSubmit();
    expect(await screen.findByTestId('contact-thanks')).toHaveTextContent(`${RECEIVED} (Reference: contact-reference)`);
    expect(screen.getByRole('status')).not.toHaveTextContent(/email.*deliver|respond within|sent to|Thanks/i);
  });

  test.each([
    [200, { request_id: 'not-accepted' }],
    [201, { request_id: 'not-accepted' }],
    [202, {}],
    [202, { request_id: '' }],
    [202, { request_id: '   ' }],
    [202, { request_id: 123 }],
    [202, { request_id: { id: 'not-a-string' } }],
  ])('status %s and body %j must not claim receipt', async (status, body) => {
    const { fetcher } = fixture(status, body);
    render(<ContactPage apiFetcher={fetcher} />);
    fillAndSubmit('Deletion request');
    expect(await screen.findByTestId('contact-error')).toHaveTextContent(UNKNOWN);
    expect(screen.queryByTestId('contact-thanks')).not.toBeInTheDocument();
    expect(screen.getByLabelText(/Message \(required/)).toHaveValue('Please help with my request.');
    expect(screen.getByLabelText(/Your name/)).toHaveValue('Test User');
    expect(screen.getByLabelText(/Email \(required/)).toHaveValue('test@example.com');
    expect(screen.getByLabelText('Topic')).toHaveValue('Deletion');
    expect(screen.getByRole('checkbox')).toBeChecked();
    expect(screen.getByTestId('contact-submit')).toBeEnabled();
  });
  test.each(['network', 'server', 'malformed'] as const)('%s failure keeps every input and uses conservative copy', async (failure) => {
    const fetcher: FetchLike = async () => {
      if (failure === 'network') throw new TypeError('Failed to fetch');
      return new Response(failure === 'malformed' ? 'not json' : JSON.stringify({
        error_code: 'DURABLE_ROUTE_UNAVAILABLE', http_status: 503, retryable: true,
        user_message_key: 'error.durable_route_unavailable', debit_outcome: 'not_applicable', request_id: 'error-reference',
      }), { status: failure === 'malformed' ? 202 : 503, headers: { 'content-type': 'application/json' } });
    };
    render(<ContactPage apiFetcher={fetcher} />);
    fillAndSubmit('Refund');
    expect(await screen.findByTestId('contact-error')).toHaveTextContent(UNKNOWN);
    expect(screen.queryByTestId('contact-thanks')).not.toBeInTheDocument();
    expect(screen.getByLabelText(/Your name/)).toHaveValue('Test User');
    expect(screen.getByLabelText(/Email \(required/)).toHaveValue('test@example.com');
    expect(screen.getByLabelText('Topic')).toHaveValue('Refund');
    expect(screen.getByLabelText(/Message \(required/)).toHaveValue('Please help with my request.');
    expect(screen.getByRole('checkbox')).toBeChecked();
    expect(screen.getByTestId('contact-submit')).toBeEnabled();
  });

  test('401 session recovery replays the same body and idempotency key', async () => {
    const calls: Array<{ input: RequestInfo | URL; init?: RequestInit }> = [];
    const fetcher: FetchLike = async (input, init) => {
      calls.push({ input, init });
      const status = calls.length === 1 ? 401 : String(input) === '/api/session/start' ? 200 : 202;
      return new Response(JSON.stringify(status === 202 ? { request_id: 'after-session' } : {}), {
        status, headers: { 'content-type': 'application/json' },
      });
    };
    render(<ContactPage apiFetcher={fetcher} />);
    fillAndSubmit('Copyright / privacy complaint');
    expect(await screen.findByTestId('contact-thanks')).toHaveTextContent('after-session');
    expect(calls.map((call) => String(call.input))).toEqual(['/api/contact', '/api/session/start', '/api/contact']);
    expect(calls[2].init?.body).toBe(calls[0].init?.body);
    const key = new Headers(calls[0].init?.headers).get('Idempotency-Key');
    expect(key).toBeTruthy();
    expect(new Headers(calls[2].init?.headers).get('Idempotency-Key')).toBe(key);
    expect(calls.every((call) => call.init?.credentials === 'include')).toBe(true);
  });

  test.each(TOPICS)('visible %s submits Worker topic %s', async (label, value) => {
    const { calls, fetcher } = fixture(202, { request_id: 'contact-reference' });
    render(<ContactPage apiFetcher={fetcher} />);
    fillAndSubmit(label);
    await screen.findByTestId('contact-thanks');
    expect(calls).toHaveLength(1);
    expect(String(calls[0].input)).toBe('/api/contact');
    expect(calls[0].init?.method).toBe('POST');
    expect(calls[0].init?.credentials).toBe('include');
    expect(new Headers(calls[0].init?.headers).get('Idempotency-Key')).toMatch(/^[A-Za-z0-9_-]{16,128}$/);
    expect(JSON.parse(String(calls[0].init?.body))).toEqual({
      topic: value, name: 'Test User', email: 'test@example.com',
      message: 'Please help with my request.', confirm: true,
    });
    expect(screen.getAllByRole('option').map((option) => option.textContent)).toEqual(TOPICS.map(([text]) => text));
  });
});
