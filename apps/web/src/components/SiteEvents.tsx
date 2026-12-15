"use client";

import { useEffect } from 'react';
import { entranceProps, track } from '@/lib/shipsite-events';

const viewed = new WeakSet<Document>();

// Each page is a separately hydrated document. Keep the entrance guard across
// StrictMode effect replays and shell remounts, but release DOM listeners.
export function SiteEvents() {
  useEffect(() => {
    if (!viewed.has(document)) {
      viewed.add(document);
      track('page_view', entranceProps());
    }
    const press = (event: MouseEvent) => {
      if (!(event.target instanceof Element)) return;
      const control = event.target.closest('a[download],[data-shipsite-export]');
      if (control && !control.matches(':disabled,[aria-disabled="true"]')) track('export');
    };
    const restored = (event: PageTransitionEvent) => {
      if (event.persisted) track('page_view');
    };
    document.addEventListener('click', press, true);
    window.addEventListener('pageshow', restored);
    return () => {
      document.removeEventListener('click', press, true);
      window.removeEventListener('pageshow', restored);
    };
  }, []);
  return null;
}
