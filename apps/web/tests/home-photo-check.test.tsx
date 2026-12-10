import * as React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { HomePage } from '@/pages/Home';
import { checkLocalPhoto } from '@/lib/local-photo-check';
import { clearPendingPhoto, readPendingPhoto, savePendingPhoto } from '@/lib/pending-photo';

jest.mock('@/lib/service-guard', () => ({ COMMERCIAL_RELEASE_APPROVED: true, useServiceGuard: () => ({ guard: { provider_submit_paused: false } }) }));
jest.mock('@/lib/local-photo-check');
jest.mock('@/lib/pending-photo', () => ({ ...jest.requireActual('@/lib/pending-photo'), readPendingPhoto: jest.fn(), savePendingPhoto: jest.fn(), clearPendingPhoto: jest.fn() }));
const first = new File(['first'], 'first.png', { type: 'image/png' });
const second = new File(['second'], 'second.png', { type: 'image/png' });
const choose = (file: File) => fireEvent.change(screen.getByTestId('upload-input'), { target: { files: [file] } });
const check = () => fireEvent.click(screen.getByRole('button', { name: 'Check photo' }));
let signedIn: boolean;
let api: jest.SpyInstance;
const originalCreate = URL.createObjectURL;
const originalRevoke = URL.revokeObjectURL;

beforeEach(() => {
  signedIn = false;
  jest.resetAllMocks();
  jest.mocked(readPendingPhoto).mockResolvedValue(null);
  jest.mocked(clearPendingPhoto).mockResolvedValue(undefined);
  URL.createObjectURL = jest.fn(() => 'blob:local-test');
  URL.revokeObjectURL = jest.fn();
  api = jest.spyOn(globalThis, 'fetch').mockImplementation(async (url) => new Response(JSON.stringify(
    url === '/api/auth/account' ? { authenticated: signedIn, provider: signedIn ? 'google' : null } : { jobs: [] }
  )));
});
afterEach(() => {
  jest.restoreAllMocks();
  URL.createObjectURL = originalCreate;
  URL.revokeObjectURL = originalRevoke;
});

 test('the homepage primary button opens its real input; a late check cannot overwrite a replacement', async () => {
  let finish!: (value: { width: number; height: number }) => void;
  jest.mocked(checkLocalPhoto).mockImplementationOnce(() => new Promise(resolve => { finish = resolve; })).mockResolvedValueOnce({ width: 720, height: 480 });
  render(<HomePage />);
  const picker = jest.spyOn(screen.getByTestId('upload-input'), 'click');
  fireEvent.click(document.querySelector('[data-primary-action="upload"]')!);
  expect(picker).toHaveBeenCalledTimes(1);
  choose(first);
  check();
  choose(second);
  check();
  expect(await screen.findByText(/720 × 480 px/)).toBeInTheDocument();
  await act(async () => { finish({ width: 1, height: 1 }); });
  expect(screen.queryByText(/1 × 1 px/)).toBeNull();
  expect(screen.queryByRole('checkbox')).toBeNull();
  expect(api.mock.calls.every(([url]) => !String(url).startsWith('/api/uploads'))).toBe(true);
});

 test('failed staging offers another Google attempt without discarding the original', async () => {
  jest.mocked(savePendingPhoto).mockRejectedValue(new Error('storage unavailable'));
  render(<HomePage />);
  choose(first);
  fireEvent.click(screen.getByRole('button', { name: 'Restore this photo' }));
  const google = await screen.findByRole('button', { name: 'Sign in with Google' });
  expect(screen.getByText(/verify your restoration allowance/)).toBeInTheDocument();
  fireEvent.click(google);
  expect(await screen.findByRole('alert')).toHaveTextContent(/could not keep this photo/);
  fireEvent.click(google);
  await act(async () => {});
  expect(savePendingPhoto).toHaveBeenNthCalledWith(2, first);
  expect(screen.getByTestId('upload-filename')).toHaveTextContent(first.name);
  expect(api.mock.calls.every(([url]) => !String(url).startsWith('/api/uploads'))).toBe(true);
});

 test('return restores the photo without uploading; only an explicit continuation prepares it', async () => {
  signedIn = true;
  jest.mocked(readPendingPhoto).mockResolvedValue({ file: first, expiresAt: Date.now() + 60_000 });
  render(<HomePage />);
  expect(await screen.findByRole('img', { name: 'Selected photo preview' })).toBeInTheDocument();
  expect(api.mock.calls.some(([url]) => String(url).startsWith('/api/uploads'))).toBe(false);
  await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Continue to restoration' })); });
  expect(api.mock.calls.filter(([url]) => String(url).startsWith('/api/uploads')).map(([url]) => url)).toEqual(['/api/uploads/prepare']);
  expect(clearPendingPhoto).toHaveBeenCalled();
});

 test('a signed-out return can retry with the same file, or clear it', async () => {
  jest.mocked(readPendingPhoto).mockResolvedValue({ file: first, expiresAt: Date.now() + 60_000 });
  render(<HomePage />);
  await screen.findByRole('img', { name: 'Selected photo preview' });
  fireEvent.click(screen.getByRole('button', { name: 'Continue to restoration' }));
  expect(await screen.findByRole('button', { name: 'Sign in with Google' })).toBeEnabled();
  fireEvent.click(screen.getByRole('button', { name: 'Clear photo' }));
  expect(screen.queryByRole('img', { name: 'Selected photo preview' })).toBeNull();
  expect(screen.queryByRole('button', { name: 'Sign in with Google' })).toBeNull();
  expect(clearPendingPhoto).toHaveBeenCalled();
  expect(api.mock.calls.some(([url]) => String(url).startsWith('/api/uploads'))).toBe(false);
});

 test('an expired draft prompts for a new photo and exposes no continuation', async () => {
  jest.mocked(readPendingPhoto).mockResolvedValue('expired');
  render(<HomePage />);
  expect(await screen.findByRole('alert')).toHaveTextContent(/expired/);
  expect(screen.queryByRole('img', { name: 'Selected photo preview' })).toBeNull();
  expect(screen.queryByRole('button', { name: 'Continue to restoration' })).toBeNull();
});
