import React from 'react';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import { PhotoQualityEnhancerPage } from '@/pages/PhotoQualityEnhancer';
import { ToolWorkspace } from '@/components/ToolWorkspace';
import { R12_CATALOG_VERSION, R12_SPEC_VERSION } from '@/lib/r12-contract';

jest.mock('@/lib/local-photo-editor', () => ({
  imageHeaderDimensions: async () => ({ width: 640, height: 480 }),
  checkDimensions: (dimensions: unknown) => dimensions
}));

const originalFetch = Object.getOwnPropertyDescriptor(globalThis, 'fetch');
const originalCreate = Object.getOwnPropertyDescriptor(URL, 'createObjectURL');
const originalRevoke = Object.getOwnPropertyDescriptor(URL, 'revokeObjectURL');
const originalDecode = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, 'decode');
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), {
  status, headers: { 'content-type': 'application/json' }
});
const quote = {
  quote_id: 'quality_quote', quote_version: 1, catalog_version: R12_CATALOG_VERSION,
  spec_version: R12_SPEC_VERSION, mode: 'free', processing: { width: 640, height: 480 },
  expected_output: { width: 640, height: 480 }, cost_credits: 0, standard_equivalent: 0,
  resized: false, resize_consent: false, expires_at: 2000, retention_deadline_at: 87400
};
const job = { job_id: 'quality_job', mode: 'free', poll_after_ms: 250, cancelable: false, retryable: false };
let writes: Array<{ path: string; body: RequestInit['body'] }>;
let failPrepare: boolean;
let failDownload: boolean;
let signedIn: boolean;
let failedJob: boolean;

function restore(target: object, key: string, descriptor?: PropertyDescriptor) {
  if (descriptor) Object.defineProperty(target, key, descriptor);
  else Reflect.deleteProperty(target, key);
}

beforeEach(() => {
  sessionStorage.clear();
  writes = [];
  failPrepare = false;
  failDownload = false;
  failedJob = false;
  signedIn = true;
  Object.defineProperty(URL, 'createObjectURL', { configurable: true, value: jest.fn(() => 'blob:quality-original') });
  Object.defineProperty(URL, 'revokeObjectURL', { configurable: true, value: jest.fn() });
  Object.defineProperty(HTMLImageElement.prototype, 'decode', { configurable: true, value: async () => undefined });
  Object.defineProperty(globalThis, 'fetch', { configurable: true, writable: true, value: async (url: string, init?: RequestInit) => {
    const path = String(url);
    if (init?.method === 'POST') writes.push({ path, body: init.body });
    if (path === '/api/safety-status') return json({ guard_version: 'r10-protective-v1', checkout_paused: false, provider_submit_paused: false });
    if (path === '/api/auth/account') return json({ authenticated: signedIn, provider: signedIn ? 'google' : null });
    if (path === '/api/quota') return json({ free: { available: true, state: 'eligible' }, balances_by_version: [] });
    if (path === '/api/jobs') return json({ jobs: [] });
    if (path === '/api/uploads/prepare') {
      if (failPrepare) throw new Error('Fixture connection interrupted');
      return json({ ...quote, restoration_type: (init?.body as FormData).get('restoration_type') }, 201);
    }
    if (path === '/api/uploads') return json({ ...job, state: 'queued', phase: 'waiting' }, 202);
    if (path === '/api/jobs/quality_job') return json(failedJob
      ? { ...job, state: 'failed', phase: 'terminal', error_code: 'GENERATION_FAILED' }
      : { ...job, state: 'succeeded', phase: 'complete', result_available: true });
    if (path === '/api/jobs/quality_job/download') {
      if (failDownload) throw new Error('Fixture download unavailable');
      return json({ url: '/quality-result.png', debit_outcome: 'zero' });
    }
    throw new Error(`Unexpected request: ${path}`);
  } });
});

afterEach(() => {
  cleanup();
  jest.restoreAllMocks();
  restore(globalThis, 'fetch', originalFetch);
  restore(URL, 'createObjectURL', originalCreate);
  restore(URL, 'revokeObjectURL', originalRevoke);
  restore(HTMLImageElement.prototype, 'decode', originalDecode);
  sessionStorage.clear();
});

async function choosePhoto() {
  const file = new File(['fixture'], 'portrait.png', { type: 'image/png' });
  const input = screen.getByTestId('upload-input');
  fireEvent.change(input, { target: { files: [file] } });
  const preview = await screen.findByRole('img', { name: 'Local preview of your selected photo' });
  expect(preview).toHaveAttribute('src', 'blob:quality-original');
  return { file, preview, input };
}

async function prepare() {
  const button = await screen.findByRole('button', { name: 'Upload and review details' });
  await waitFor(() => expect(button).toBeEnabled());
  fireEvent.click(button);
}

test('one picker previews locally and switches either way without replacing the original or submitting', async () => {
  const { container } = render(<PhotoQualityEnhancerPage />);
  expect(screen.getByRole('heading', { level: 1, name: 'Photo Quality Enhancer' })).toBeInTheDocument();
  expect(container.querySelectorAll('input[type=file]')).toHaveLength(1);
  const open = jest.spyOn(screen.getByTestId('upload-input'), 'click');
  fireEvent.click(screen.getByRole('button', { name: 'Choose a photo' }));
  expect(open).toHaveBeenCalledTimes(1);
  const { file, preview, input } = await choosePhoto();
  const face = screen.getByRole('radio', { name: /Face Enhancer/ });
  const whole = screen.getByRole('radio', { name: /Old Photo Restoration/ });
  fireEvent.click(face);
  expect(face).toBeChecked();
  expect(screen.getByText(/1 credit per successful paid photo/)).toBeInTheDocument();
  fireEvent.click(whole);
  expect(whole).toBeChecked();
  expect(screen.getByText(/4 credits per successful paid photo/)).toBeInTheDocument();
  expect(screen.getByTestId('upload-input')).toBe(input);
  expect(screen.getByAltText('Local preview of your selected photo')).toBe(preview);
  expect(URL.createObjectURL).toHaveBeenCalledTimes(1);
  expect(URL.createObjectURL).toHaveBeenCalledWith(file);
  expect(writes).toEqual([]);
  await prepare();
  expect(await screen.findByTestId('r12-quote')).toHaveTextContent('Whole-photo restoration');
  expect(writes.map(w => w.path)).toEqual(['/api/uploads/prepare']);
  expect((writes[0].body as FormData).get('restoration_type')).toBe('old_photo');
  fireEvent.click(screen.getByRole('button', { name: 'Change tool' }));
  fireEvent.click(await screen.findByRole('radio', { name: /Face Enhancer/ }));
  expect(screen.getByAltText('Local preview of your selected photo')).toHaveAttribute('src', 'blob:quality-original');
  expect(writes).toHaveLength(1);
  await prepare();
  expect(await screen.findByTestId('r12-quote')).toHaveTextContent('Face enhancement');
  expect((writes[1].body as FormData).get('restoration_type')).toBe('face');
  expect((writes[1].body as FormData).get('file')).toBe(file);
  expect(writes.every(w => w.path === '/api/uploads/prepare')).toBe(true);
});

test('anonymous preview keeps the selected tool and requires sign-in before upload', async () => {
  signedIn = false;
  render(<PhotoQualityEnhancerPage />);
  await choosePhoto();
  fireEvent.click(screen.getByRole('radio', { name: /Face Enhancer/ }));
  expect(await screen.findByRole('button', { name: 'Sign in with Google to continue' })).toBeEnabled();
  expect(screen.getByRole('radio', { name: /Face Enhancer/ })).toBeChecked();
  expect(writes).toEqual([]);
  fireEvent.click(screen.getByRole('button', { name: 'Clear photo' }));
  expect(screen.queryByRole('radio')).toBeNull();
  expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:quality-original');
});

test('preparation retry preserves the file, confirmation starts polling and download retry does not restore again', async () => {
  const open = jest.spyOn(window, 'open').mockImplementation(() => null);
  render(<PhotoQualityEnhancerPage />);
  const { file } = await choosePhoto();
  fireEvent.click(screen.getByRole('radio', { name: /Face Enhancer/ }));
  failPrepare = true;
  await prepare();
  expect(await screen.findByRole('alert')).toHaveTextContent(/could not prepare/i);
  expect(screen.getByRole('radio', { name: /Face Enhancer/ })).toBeChecked();
  expect(screen.queryByText(/Nothing has been uploaded/)).toBeNull();
  failPrepare = false;
  await prepare();
  const confirm = await screen.findByRole('button', { name: 'Confirm restoration' });
  expect((writes[1].body as FormData).get('file')).toBe(file);
  expect(writes.some(w => w.path === '/api/uploads')).toBe(false);
  fireEvent.click(confirm);
  expect(await screen.findByText('Waiting to process')).toBeVisible();
  expect(screen.queryByRole('radio')).toBeNull();
  expect(await screen.findByAltText('Restored photo')).toHaveAttribute('src', '/quality-result.png');
  expect(screen.getByAltText('Original photo')).toHaveAttribute('src', 'blob:quality-original');
  failDownload = true;
  fireEvent.click(screen.getByRole('button', { name: 'Download result' }));
  const retry = await screen.findByRole('button', { name: 'Request download again' });
  failDownload = false;
  fireEvent.click(retry);
  await waitFor(() => expect(open).toHaveBeenCalledWith('/quality-result.png', '_blank', 'noopener,noreferrer'));
  expect(screen.getByRole('link', { name: 'Open result' })).toHaveAttribute('href', '/quality-result.png');
  expect(writes.filter(w => w.path === '/api/uploads')).toHaveLength(1);
});

test('confirmed terminal failure returns to the picker without repeating the job', async () => {
  failedJob = true;
  render(<PhotoQualityEnhancerPage />);
  await choosePhoto();
  await prepare();
  fireEvent.click(await screen.findByRole('button', { name: 'Confirm restoration' }));
  fireEvent.click(await screen.findByRole('button', { name: 'Try another photo' }));
  expect(screen.getByRole('button', { name: 'Choose a photo' })).toBeEnabled();
  expect(writes.filter(w => w.path === '/api/uploads')).toHaveLength(1);
});

test.each([true, false])('existing fixed workspace keeps its original picker and example: wholePhoto=%s', async wholePhoto => {
  render(<ToolWorkspace wholePhoto={wholePhoto} />);
  expect(screen.getByRole('button', { name: wholePhoto ? 'Upload an old photo' : 'Upload a photo' })).toBeEnabled();
  expect(screen.getByRole('slider')).toBeInTheDocument();
  await chooseInline();
  expect(screen.queryByRole('radio')).toBeNull();
  expect(screen.getByTestId('upload-tool')).toHaveAttribute('data-restoration-type', wholePhoto ? 'old_photo' : 'face');
  expect(writes).toEqual([]);
});

async function chooseInline() {
  fireEvent.change(screen.getByTestId('upload-input'), { target: { files: [new File(['fixture'], 'inline.png', { type: 'image/png' })] } });
  await screen.findByText('Your free restoration is ready to use.');
}
