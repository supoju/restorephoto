import React from 'react';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { decodePhotoLocally } from '@/lib/upload-validation';
import { clearPendingPhoto, pendingPhotoTicket, readPendingPhoto, savePendingPhoto } from '@/lib/pending-photo';
import { UploadTool } from '@/components/UploadTool';
import { PRODUCT_FACTS } from '@/lib/product-facts';
import type { FetchLike } from '@/lib/api-client';
jest.mock('@/lib/service-guard', () => ({ useServiceGuard: () => ({ guard: { provider_submit_paused:false, checkout_paused:false }, loaded:true }) }));
test('anonymous 401 is a sign-in entry state, never a failed restoration queue',async()=>{
 const calls:string[]=[];
 const fetcher:FetchLike=async(url)=>{calls.push(String(url));return new Response(JSON.stringify({error_code:'AUTH_REQUIRED',user_message_key:'error.auth_required'}),{status:401,headers:{'content-type':'application/json'}});};
 await act(async()=>{render(<UploadTool apiFetcher={fetcher}/>);});
 expect(calls).toContain('/api/jobs');expect(screen.queryByText('Your restorations')).toBeNull();
 expect(screen.queryByRole('alert')).toBeNull();expect(screen.getByText(/Your available free photo is applied automatically/)).toBeInTheDocument();
 expect(screen.getByRole('button',{name:'Check my photo'})).toBeDisabled();
});

jest.mock('@/lib/upload-validation', () => ({ ...jest.requireActual('@/lib/upload-validation'), decodePhotoLocally: jest.fn() }));
jest.mock('@/lib/pending-photo', () => ({
  HOME_PHOTO_RETURN: '/#restore-photo',
  pendingPhotoTicket: jest.fn(), readPendingPhoto: jest.fn(), savePendingPhoto: jest.fn(), clearPendingPhoto: jest.fn()
}));

const ticket = { id: 'local-only', expiresAt: 60_000 };
const photo = new File(['original bytes'], 'original.png', { type: 'image/png' });
const json = (body: unknown) => new Response(JSON.stringify(body));
const neverProcesses = (calls: string[]) => expect(calls.filter(path => path.startsWith('/api/uploads'))).toEqual([]);

beforeEach(() => {
  jest.resetAllMocks();
  jest.mocked(decodePhotoLocally).mockResolvedValue(undefined);
  jest.mocked(clearPendingPhoto).mockResolvedValue(undefined);
  jest.mocked(pendingPhotoTicket).mockReturnValue(null);
});

test('home decodes before presenting sign-in, retries failed saves, and supports replacing and clearing', async () => {
  const calls: string[] = [];
  const fetcher: FetchLike = async url => {
    calls.push(String(url));
    return json({ authenticated: false, jobs: [] });
  };
  jest.mocked(decodePhotoLocally).mockRejectedValueOnce(new Error('bad image'));
  jest.mocked(savePendingPhoto).mockRejectedValue(new Error('storage unavailable'));
  render(<UploadTool apiFetcher={fetcher} onRestoreHomeMode={jest.fn()} />);
  const input = screen.getByTestId('upload-input');
  fireEvent.change(input, { target: { files: [photo] } });
  expect(await screen.findByText(/This photo could not be opened/)).toBeInTheDocument();
  expect(calls).not.toContain('/api/auth/account');
  const replacement = new File(['replacement'], 'replacement.png', { type: 'image/png' });
  fireEvent.change(input, { target: { files: [replacement] } });
  const signIn = await screen.findByRole('button', { name: 'Sign in with Google to continue' });
  expect(screen.getByText(/check your free allowance or saved credit balance/)).toBeInTheDocument();
  fireEvent.click(signIn);
  await screen.findByText(/could not save or open the sign-in handoff/);
  fireEvent.click(signIn);
  await waitFor(() => expect(savePendingPhoto).toHaveBeenCalledTimes(2));
  expect(savePendingPhoto).toHaveBeenLastCalledWith(replacement, 'face');
  await screen.findByText(/could not save or open the sign-in handoff/);
  fireEvent.click(screen.getByRole('button', { name: 'Clear photo' }));
  expect(screen.queryByTestId('upload-filename')).toBeNull();
  expect(clearPendingPhoto).toHaveBeenCalledTimes(3);
  neverProcesses(calls);
});

test('home recovery requires a verified session, retries a read failure, and restores without submitting', async () => {
  const calls: string[] = [];
  let signedIn = false;
  const fetcher: FetchLike = async url => {
    const path = String(url);
    calls.push(path);
    return json(path === '/api/auth/account' ? { authenticated: signedIn, provider: signedIn ? 'google' : null } : { jobs: [] });
  };
  const restoreMode = jest.fn();
  jest.mocked(pendingPhotoTicket).mockReturnValue({ ...ticket, expiresAt: Date.now() + 60_000 });
  jest.mocked(readPendingPhoto).mockRejectedValueOnce(new Error('read failed')).mockImplementationOnce(async saved => ({ ...saved, file: photo, mode: 'old_photo' }));
  render(<UploadTool apiFetcher={fetcher} onRestoreHomeMode={restoreMode} />);
  await screen.findByText(/Sign-in wasn’t confirmed/);
  expect(readPendingPhoto).not.toHaveBeenCalled();
  signedIn = true;
  fireEvent.click(screen.getByRole('button', { name: 'Retry recovery' }));
  await screen.findByText(/couldn’t verify sign-in or recover/);
  fireEvent.click(screen.getByRole('button', { name: 'Retry recovery' }));
  expect(await screen.findByText(/Photo checked in this browser/)).toBeInTheDocument();
  expect(decodePhotoLocally).toHaveBeenCalledWith(photo);
  expect(restoreMode).toHaveBeenCalledWith('old_photo');
  expect(screen.getByTestId('upload-filename')).toHaveTextContent(photo.name);
  expect(screen.getByRole('button', { name: 'Continue to review restoration' })).toBeInTheDocument();
  neverProcesses(calls);
});

test('expired browser handoff is cleared without reading or decoding the original', async () => {
  const fetcher: FetchLike = async () => json({ jobs: [] });
  jest.mocked(pendingPhotoTicket).mockReturnValue({ ...ticket, expiresAt: Date.now() - 1 });
  render(<UploadTool apiFetcher={fetcher} onRestoreHomeMode={jest.fn()} />);
  expect(await screen.findByText(/Your saved photo expired/)).toBeInTheDocument();
  expect(clearPendingPhoto).toHaveBeenCalledTimes(1);
  expect(readPendingPhoto).not.toHaveBeenCalled();
  expect(decodePhotoLocally).not.toHaveBeenCalled();
});