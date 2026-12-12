import React from 'react';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { HomePage } from '@/pages/Home';
import { checkPhoto } from '@/lib/upload-validation';
import { clearPendingPhoto, loadPendingPhoto } from '@/lib/pending-photo';

jest.mock('@/lib/service-guard', () => ({ COMMERCIAL_RELEASE_APPROVED: true, useServiceGuard: () => ({ guard: { provider_submit_paused: false } }) }));
jest.mock('@/lib/pending-photo', () => ({ loadPendingPhoto: jest.fn(), clearPendingPhoto: jest.fn(), savePendingPhoto: jest.fn() }));
jest.mock('@/lib/upload-validation', () => ({ ...jest.requireActual('@/lib/upload-validation'), checkPhoto: jest.fn() }));
const photo = new File(['fixture'], 'private-name.png', {type:'image/png'});
const load = jest.mocked(loadPendingPhoto);
const check = jest.mocked(checkPhoto);
const clear = jest.mocked(clearPendingPhoto);
const originalCreate = Object.getOwnPropertyDescriptor(URL, 'createObjectURL');
const originalRevoke = Object.getOwnPropertyDescriptor(URL, 'revokeObjectURL');
let signedIn: boolean;
let requests: string[];

beforeEach(() => {
  signedIn = false;
  requests = [];
  load.mockResolvedValue(null);
  clear.mockResolvedValue(undefined);
  check.mockResolvedValue({width:1200,height:900});
  Object.defineProperty(URL, 'createObjectURL', {configurable:true,value:jest.fn(()=>'blob:local-preview')});
  Object.defineProperty(URL, 'revokeObjectURL', {configurable:true,value:jest.fn()});
  jest.spyOn(globalThis, 'fetch').mockImplementation(async (url) => {
    const path = String(url);
    requests.push(path);
    const body = path === '/api/auth/account' ? {authenticated:signedIn, provider:signedIn?'google':null}
      : path === '/api/quota' ? {free:{state:'eligible',available:true},balances_by_version:[]}
      : path === '/api/uploads/prepare' ? {quote_id:'q',quote_version:1,catalog_version:'r12_20260911',spec_version:'r12_pixels_v1',mode:'free',restoration_type:'old_photo',cost_credits:0,processing:{width:512,height:384},expected_output:{width:1024,height:768},resized:false,resize_consent:false}
      : {jobs:[]};
    return new Response(JSON.stringify(body));
  });
});
afterEach(() => {
  cleanup();
  jest.restoreAllMocks();
  jest.clearAllMocks();
  if (originalCreate) Object.defineProperty(URL,'createObjectURL',originalCreate); else Reflect.deleteProperty(URL,'createObjectURL');
  if (originalRevoke) Object.defineProperty(URL,'revokeObjectURL',originalRevoke); else Reflect.deleteProperty(URL,'revokeObjectURL');
});
const uploadRequests = () => requests.filter(path => path.startsWith('/api/uploads'));
const choose = (file: File) => fireEvent.change(screen.getByTestId('upload-input'), {target:{files:[file]}});

test('the home CTA reaches the mounted native input and checking never calls account or upload APIs', async () => {
  render(<HomePage/>);
  const native = jest.spyOn(screen.getByTestId('upload-input'), 'click').mockImplementation(() => {});
  fireEvent.click(screen.getByRole('button',{name:'Upload an old photo'}));
  expect(native).toHaveBeenCalledTimes(1);
  choose(photo);
  expect(screen.queryByRole('checkbox')).toBeNull();
  fireEvent.click(screen.getByRole('button',{name:'Check my photo'}));
  expect(await screen.findByText(/1,200 × 900 px/)).toBeInTheDocument();
  expect(check).toHaveBeenCalledWith(photo);
  expect(requests).not.toContain('/api/auth/account');
  expect(uploadRequests()).toEqual([]);
  expect(screen.queryByText(photo.name)).toBeNull();
  fireEvent.click(screen.getByRole('button',{name:'Continue to restoration'}));
  expect(await screen.findByRole('button',{name:'Sign in with Google to continue'})).toBeEnabled();
  expect(screen.getByText(/Sign in to use your account/)).toBeInTheDocument();
  expect(uploadRequests()).toEqual([]);
});

test('a saved selection on return restores the local preview without preparing or confirming', async () => {
  signedIn = true;
  load.mockResolvedValue({file:photo,expiresAt:Date.now()+60_000});
  render(<HomePage/>);
  expect(await screen.findByRole('img',{name:'Selected photo preview'})).toHaveAttribute('src','blob:local-preview');
  expect(uploadRequests()).toEqual([]);
  fireEvent.click(screen.getByRole('button',{name:'Continue to restoration'}));
  await screen.findByTestId('r12-quote');
  expect(uploadRequests()).toEqual(['/api/uploads/prepare']);
  expect(clear).toHaveBeenCalled();
});

test('an unsigned return can retry and clear the saved photo', async () => {
  load.mockResolvedValue({file:photo,expiresAt:Date.now()+60_000});
  render(<HomePage/>);
  fireEvent.click(await screen.findByRole('button',{name:'Continue to restoration'}));
  expect(await screen.findByRole('button',{name:'Sign in with Google to continue'})).toBeEnabled();
  fireEvent.click(screen.getByRole('button',{name:'Clear photo'}));
  await waitFor(() => expect(clear).toHaveBeenCalled());
  expect(screen.queryByRole('img',{name:'Selected photo preview'})).toBeNull();
  expect(screen.getByRole('button',{name:'Check my photo'})).toBeDisabled();
  expect(uploadRequests()).toEqual([]);
});

test('expiry and invalid replacement never make a photo ready for upload', async () => {
  load.mockResolvedValue({file:photo,expiresAt:Date.now()-1});
  render(<HomePage/>);
  expect(await screen.findByText(/saved photo expired/)).toBeInTheDocument();
  expect(check).not.toHaveBeenCalled();
  await act(async () => choose(new File(['pdf'],'file.pdf',{type:'application/pdf'})));
  expect(screen.getByTestId('upload-issue')).toHaveTextContent('not supported');
  expect(screen.getByRole('button',{name:'Check my photo'})).toBeDisabled();
  expect(uploadRequests()).toEqual([]);
});
