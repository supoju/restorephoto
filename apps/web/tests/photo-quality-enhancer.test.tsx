import React from 'react';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import { PhotoQualityEnhancerPage } from '@/pages/PhotoQualityEnhancer';
import { ToolWorkspace } from '@/components/ToolWorkspace';
import { R12_CATALOG_VERSION, R12_SPEC_VERSION } from '@/lib/r12-contract';
import type { FetchLike } from '@/lib/api-client';

jest.mock('@/lib/local-photo-editor', () => ({
  ...jest.requireActual('@/lib/local-photo-editor'),
  imageHeaderDimensions: async () => ({width: 640, height: 480})
}));

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), {
  status, headers: {'content-type': 'application/json'}
});
const job = {job_id:'quality_job', mode:'free', state:'queued', phase:'waiting', poll_after_ms:250, cancelable:false, retryable:false, result_available:false};
const quote = {
  quote_id:'quality_quote', quote_version:1, catalog_version:R12_CATALOG_VERSION,
  spec_version:R12_SPEC_VERSION, mode:'free', processing:{width:640,height:480},
  expected_output:{width:640,height:480}, cost_credits:0, standard_equivalent:0,
  resized:false, resize_consent:false, expires_at:2000, retention_deadline_at:87400
};
const restore: Array<() => void> = [];
function install(target: object, key: string, value: unknown) {
  const original = Object.getOwnPropertyDescriptor(target, key);
  Object.defineProperty(target, key, {configurable:true, writable:true, value});
  restore.push(() => {
    if (original) Object.defineProperty(target, key, original);
    else Reflect.deleteProperty(target, key);
  });
}
function setup(options: {failPrepare?:boolean; failDownload?:boolean; anonymous?:boolean; failedJob?:boolean} = {}) {
  const writes: string[] = [];
  const preparations: FormData[] = [];
  const create = jest.fn(() => 'blob:quality-preview');
  const revoke = jest.fn();
  const open = jest.fn();
  const fetcher: FetchLike = async (url, init) => {
    const path = String(url);
    if (init?.method === 'POST') writes.push(path);
    if (path === '/api/safety-status') return json({guard_version:'r10-protective-v1',provider_submit_paused:false,checkout_paused:false});
    if (path === '/api/auth/account') return json({authenticated:!options.anonymous,provider:'google'});
    if (path === '/api/quota') return json({free:{available:true,state:'eligible'},balances_by_version:[]});
    if (path === '/api/jobs') return json({jobs:[]});
    if (path === '/api/uploads/prepare') {
      const body = init!.body as FormData;
      preparations.push(body);
      if (options.failPrepare && preparations.length === 1) throw Error('Connection lost');
      return json({...quote,restoration_type:body.get('restoration_type')},201);
    }
    if (path === '/api/uploads') return json(job,202);
    if (path === '/api/jobs/quality_job') return json(options.failedJob
      ? {...job,state:'failed',phase:'terminal',error_code:'GENERATION_FAILED'}
      : {...job,state:'succeeded',phase:'complete',result_available:true});
    if (path === '/api/jobs/quality_job/download') {
      if (options.failDownload && writes.filter(p => p === path).length === 2) throw Error('Download interrupted');
      return json({url:'/quality-result.png',debit_outcome:'zero'});
    }
    throw Error(`Unexpected request: ${path}`);
  };
  install(globalThis,'fetch',fetcher);
  install(URL,'createObjectURL',create);
  install(URL,'revokeObjectURL',revoke);
  install(window,'open',open);
  install(HTMLImageElement.prototype,'decode',async () => undefined);
  install(HTMLImageElement.prototype,'naturalWidth',640);
  install(HTMLImageElement.prototype,'naturalHeight',480);
  return {writes,preparations,create,revoke,open};
}
const button = (name: string) => screen.getByRole('button',{name});
const radio = (name: RegExp) => screen.getByRole('radio',{name});
async function choose() {
  const file = new File(['photo'],'portrait.png',{type:'image/png'});
  fireEvent.change(screen.getByTestId('upload-input'),{target:{files:[file]}});
  const preview = await screen.findByAltText('Local preview of your selected photo');
  return {file,preview};
}
async function prepare() {
  const submit = await screen.findByRole('button',{name:'Upload and review details'});
  await waitFor(() => expect(submit).toBeEnabled());
  fireEvent.click(submit);
}
beforeEach(() => sessionStorage.clear());
afterEach(() => {
  cleanup();
  while (restore.length) restore.pop()!();
  sessionStorage.clear();
});

test('one chooser previews locally and switches both ways without replacing the file or posting it', async () => {
  const api = setup();
  const {container} = render(<PhotoQualityEnhancerPage />);
  expect(screen.getByRole('heading',{level:1,name:'Photo Quality Enhancer'})).toBeVisible();
  expect(container.querySelectorAll('input[type=file]')).toHaveLength(1);
  const input = screen.getByTestId('upload-input');
  const click = jest.spyOn(input,'click');
  fireEvent.click(button('Choose a photo'));
  expect(click).toHaveBeenCalledTimes(1);
  const {file,preview} = await choose();
  expect(preview).toHaveAttribute('src','blob:quality-preview');
  expect(api.create).toHaveBeenCalledWith(file);
  fireEvent.click(radio(/Old Photo Restoration/));
  expect(screen.getByTestId('upload-tool')).toHaveAttribute('data-restoration-type','old_photo');
  expect(screen.getByText(/4 credits per successful paid photo/)).toBeVisible();
  fireEvent.click(radio(/Face Enhancer/));
  expect(screen.getByText(/1 credit per successful paid photo/)).toBeVisible();
  expect(screen.getByAltText('Local preview of your selected photo')).toBe(preview);
  expect(screen.getByTestId('upload-input')).toBe(input);
  expect(api.create).toHaveBeenCalledTimes(1);
  expect(api.revoke).not.toHaveBeenCalled();
  expect(api.writes).toEqual([]);
  await prepare();
  await screen.findByTestId('r12-quote');
  expect(api.preparations[0].get('restoration_type')).toBe('face');
  expect(api.preparations[0].get('file')).toBe(file);
  expect(api.writes).toEqual(['/api/uploads/prepare']);
});

test('anonymous visitors can choose the repair before Google sign-in without uploading', async () => {
  const api = setup({anonymous:true});
  render(<PhotoQualityEnhancerPage />);
  await choose();
  fireEvent.click(radio(/Old Photo Restoration/));
  expect(await screen.findByRole('button',{name:'Sign in with Google to continue'})).toBeEnabled();
  expect(radio(/Old Photo Restoration/)).toBeChecked();
  expect(api.writes).toEqual([]);
  fireEvent.click(button('Clear photo'));
  expect(screen.queryByAltText('Local preview of your selected photo')).toBeNull();
  expect(api.revoke).toHaveBeenCalledWith('blob:quality-preview');
});

test('prepare failure retains the selection; explicit confirmation polls and download retry requests only a new grant', async () => {
  const api = setup({failPrepare:true,failDownload:true});
  render(<PhotoQualityEnhancerPage />);
  const {file} = await choose();
  fireEvent.click(radio(/Old Photo Restoration/));
  await prepare();
  expect(await screen.findByRole('alert')).toHaveTextContent(/could not prepare/i);
  expect(screen.getByAltText('Local preview of your selected photo')).toBeVisible();
  expect(radio(/Old Photo Restoration/)).toBeChecked();
  await prepare();
  expect(await screen.findByTestId('r12-quote')).toHaveTextContent('Whole-photo restoration');
  expect(api.preparations).toHaveLength(2);
  for (const form of api.preparations) {
    expect(form.get('file')).toBe(file);
    expect(form.get('restoration_type')).toBe('old_photo');
  }
  expect(api.writes).not.toContain('/api/uploads');
  fireEvent.click(button('Confirm restoration'));
  expect(await screen.findByText('Waiting to process')).toBeVisible();
  expect(screen.getByText(/Checking restoration status/)).toBeVisible();
  const result = await screen.findByAltText('Restored photo');
  expect(result).toHaveAttribute('src','/quality-result.png');
  expect(screen.getByAltText('Original photo')).toHaveAttribute('src','blob:quality-preview');
  fireEvent.load(result);
  expect(screen.getByText(/Check each face against the original/)).toBeVisible();
  fireEvent.click(button('Download result'));
  fireEvent.click(await screen.findByRole('button',{name:'Request download again'}));
  await waitFor(() => expect(api.open).toHaveBeenCalledWith('/quality-result.png','_blank','noopener,noreferrer'));
  expect(api.writes.filter(p => p === '/api/uploads')).toHaveLength(1);
  expect(api.writes.filter(p => p.endsWith('/download'))).toHaveLength(3);
});

test('confirmed processing failure returns to the picker without automatic resubmission', async () => {
  const api = setup({failedJob:true});
  render(<PhotoQualityEnhancerPage />);
  await choose();
  await prepare();
  fireEvent.click(await screen.findByRole('button',{name:'Confirm restoration'}));
  fireEvent.click(await screen.findByRole('button',{name:'Try another photo'}));
  expect(button('Choose a photo')).toBeEnabled();
  expect(screen.queryByRole('radio')).toBeNull();
  expect(api.writes).toEqual(['/api/uploads/prepare','/api/uploads']);
});

test.each([true,false])('existing workspace keeps its fixed tool and example (whole photo: %s)', async wholePhoto => {
  setup();
  const {container} = render(<ToolWorkspace wholePhoto={wholePhoto} />);
  expect(screen.getByTestId('upload-tool')).toHaveAttribute('data-restoration-type',wholePhoto?'old_photo':'face');
  expect(screen.getByTestId('upload-picker')).toHaveTextContent(wholePhoto?'Upload an old photo':'Upload a photo');
  expect(screen.getByRole('slider')).toBeInTheDocument();
  expect(container.querySelectorAll('input[type=file]')).toHaveLength(1);
  expect(screen.queryByRole('radio')).toBeNull();
  await waitFor(() => expect(screen.getByRole('slider')).toHaveAttribute('data-ready','true'));
});
