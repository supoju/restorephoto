// Local-only R12 browser fixture. This entry is never part of the production
// route registry or client bundle. The browser evidence script builds it into
// a mkdtemp directory with a test-only service-guard module alias.
import * as React from 'react';
import { createRoot } from 'react-dom/client';
import { UploadTool } from '@/components/UploadTool';
createRoot(document.getElementById('app')!).render(<section className="hero-section"><div className="hero-inner"><h1>R12 local-only fixture</h1><p>This synthetic fixture calls only the loopback fixture API. It never reaches a provider, payment system, OAuth service, or remote API.</p><UploadTool /></div></section>);
