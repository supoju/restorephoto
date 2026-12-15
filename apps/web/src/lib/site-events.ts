import { useEffect, useRef } from 'react';
import { track } from './shipsite-events';

type Lane = 'device' | 'cloud';
type Next = 'play' | 'download' | 'adjust' | 'retry' | 'another' | 'leave';
type Facts = { lane: Lane; fmt?: string; megapixels?: number };
type Attempt = { started: number; facts: Facts };
type Outcome = Facts & { outcome: 'ok' | 'error' | 'stopped'; ms: number; reason?: string };

// The hook holds only coarse job facts, in memory. A result callback may run
// more than once, and opening an old result has no active attempt to finish.
export function usePhotoJob(lane: Lane) {
  const active = useRef<Attempt | null>(null);
  const pending = useRef<Outcome | null>(null);
  const starts = useRef(0);
  const next = (action: Next) => {
    const job = pending.current;
    if (!job) return;
    pending.current = null;
    track('tool_job', { ...job, next: action });
  };
  const finish = (outcome: Outcome['outcome'], reason?: string) => {
    const attempt = active.current;
    if (!attempt) return;
    active.current = null;
    pending.current = { ...attempt.facts, outcome, ms: Math.max(0, Date.now() - attempt.started), ...(reason ? { reason } : {}) };
    if (outcome === 'ok') track('task_complete');
    if (outcome === 'error') track('task_error', { reason: reason || 'unknown' });
  };
  const start = (mime?: string, dimensions?: { width: number; height: number }, action: 'retry' | 'another' | 'adjust' = 'another') => {
    if (active.current) finish('stopped');
    next(action);
    const facts: Facts = { lane };
    if (mime && /^image\/(jpeg|jpg|png|webp)$/.test(mime)) facts.fmt = mime.slice(6);
    if (dimensions && Number.isFinite(dimensions.width) && Number.isFinite(dimensions.height)) facts.megapixels = dimensions.width * dimensions.height / 1000000;
    active.current = { started: Date.now(), facts };
    track('task_start', starts.current++ > 0 || action === 'retry' ? { retry: true } : {});
  };
  useEffect(() => {
    const leave = () => next('leave');
    const hidden = () => { if (document.visibilityState === 'hidden') leave(); };
    window.addEventListener('pagehide', leave);
    document.addEventListener('visibilitychange', hidden);
    return () => {
      window.removeEventListener('pagehide', leave);
      document.removeEventListener('visibilitychange', hidden);
      leave();
    };
  }, []);
  return { start, finish, next, active };
}
