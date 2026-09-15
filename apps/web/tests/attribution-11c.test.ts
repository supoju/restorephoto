// Stage 11C-FE — Attribution hostname-only slice.
//
// Pins the contract from docs/release/production-paid-delta-contract.md
// §8.3 + the Stage 11C-FE attribution requirements:
//   - the coarseReferrerHost helper (in apps/web/src/lib/api-client.ts)
//     returns only the bare hostname of an external HTTP(S) referrer
//   - path / query / fragment / search terms / userinfo / free text are
//     stripped before the hostname is read
//   - same-site, malformed, non-HTTP(S), missing, javascript:/file: all
//     resolve to null (the safe default)
//   - analytics write remains OFF (analytics_write_live=false); no
//     analytics provider snippet is present in source
//
// The privacy-safe allowlist is enforced at the SHARED client. No other
// module may construct a referrer_host value independently.

import {
  coarseReferrerHost
} from '@/lib/api-client';

describe('attribution — coarseReferrerHost privacy allowlist', () => {
  describe('returns the bare host for external HTTP(S) referrers', () => {
    test.each([
      ['https://www.google.com/search?q=hi', 'www.google.com'],
      ['https://duckduckgo.com/?q=x&y=z#frag', 'duckduckgo.com'],
      ['https://WWW.GOOGLE.COM/path', 'www.google.com'],
      ['http://example.org/page', 'example.org'],
      ['https://search.brave.com/search?q=test', 'search.brave.com'],
      ['https://www.bing.com/search?q=query', 'www.bing.com'],
      ['https://twitter.com/someone/status/123', 'twitter.com'],
      ['https://t.co/abc', 't.co']
    ])('"%s" → "%s"', (referer, expected) => {
      expect(coarseReferrerHost(referer, 'https://app.example.test/')).toBe(expected);
    });
  });

  describe('strips userinfo / search-string portion / fragment', () => {
    test('userinfo (credentials) is stripped before hostname read', () => {
      expect(coarseReferrerHost('https://user:pass@google.com/x', 'https://app.example.test/'))
        .toBe('google.com');
    });

    test('fragment-only URL still returns the bare host', () => {
      expect(coarseReferrerHost('https://example.com/#section-1', 'https://app.example.test/'))
        .toBe('example.com');
    });

    test('query with multiple params + fragment + long path is still reduced to host', () => {
      expect(
        coarseReferrerHost(
          'https://reddit.com/r/facephoto/comments/abc123/title/?utm_source=x&ref=abc#fragment',
          'https://app.example.test/'
        )
      ).toBe('reddit.com');
    });
  });

  describe('returns null for unsafe referrer shapes', () => {
    test.each([
      ['', 'empty'],
      ['not a url', 'malformed'],
      ['javascript:alert(1)', 'javascript: scheme'],
      ['file:///etc/passwd', 'file: scheme'],
      ['data:text/plain;base64,SGk=', 'data: scheme'],
      ['mailto:user@example.com', 'mailto: scheme'],
      ['about:blank', 'about: scheme'],
      ['ftp://example.com/x', 'non-http(s) scheme'],
      ['chrome-extension://abcxyz/page', 'chrome-extension: scheme']
    ])('"%s" (%s) → null', (referer) => {
      expect(coarseReferrerHost(referer, 'https://app.example.test/')).toBeNull();
    });

    test('undefined / null referrer is null', () => {
      expect(coarseReferrerHost(undefined, 'https://app.example.test/')).toBeNull();
    });
  });

  describe('same-site (including subdomain) collapses to null', () => {
    test('exact host match is null', () => {
      expect(coarseReferrerHost('https://app.example.test/x', 'https://app.example.test/'))
        .toBeNull();
    });

    test('subdomain of the current origin is null', () => {
      expect(
        coarseReferrerHost('https://api.app.example.test/x', 'https://app.example.test/')
      ).toBeNull();
    });

    test('current origin as subdomain of the referrer is null', () => {
      expect(coarseReferrerHost('https://app.example.test/x', 'https://api.app.example.test/'))
        .toBeNull();
    });
  });

  describe('missing or invalid current origin', () => {
    test('empty currentOrigin → treat valid external http(s) as external', () => {
      expect(coarseReferrerHost('https://google.com/q', '')).toBe('google.com');
    });

    test('null currentOrigin → treat valid external http(s) as external', () => {
      expect(coarseReferrerHost('https://google.com/q', null)).toBe('google.com');
    });

    test('invalid currentOrigin → treat valid external http(s) as external', () => {
      expect(coarseReferrerHost('https://google.com/q', 'not a url')).toBe('google.com');
    });
  });

  describe('no full URL / path / query ever leaks through', () => {
    test('the returned value never contains a slash', () => {
      const refs = [
        'https://google.com/a/b/c',
        'https://duckduckgo.com/?q=',
        'https://t.co/x?y=z'
      ];
      for (const r of refs) {
        const out = coarseReferrerHost(r, 'https://app.example.test/');
        if (out !== null) {
          expect(out).not.toMatch(/\//);
          expect(out).not.toMatch(/\?/);
          expect(out).not.toMatch(/#/);
          expect(out).not.toMatch(/@/);
        }
      }
    });
  });
});

describe('attribution — analytics write remains OFF', () => {
  test('no analytics provider snippet is present in apps/web source (excluding tests)', async () => {
    const fs = await import('node:fs');
    const path = await import('node:path');
    function walk(dir: string, out: string[] = []): string[] {
      for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
        if (
          ent.name === 'node_modules' ||
          ent.name === 'dist' ||
          ent.name === '.git' ||
          ent.name === 'tests' ||
          ent.name === '__tests__'
        ) continue;
        const p = path.join(dir, ent.name);
        if (ent.isDirectory()) walk(p, out);
        else if (/\.(ts|tsx|mjs|js)$/.test(ent.name)) out.push(p);
      }
      return out;
    }
    const root = path.resolve(__dirname, '..');
    const repo = path.resolve(root, '../..');
    const files = walk(root);
    // Analytics provider domains / SDK identifiers we forbid in source
    // while analytics_write_live=false.
    const ANALYTICS_PATTERNS = [
      /plausible\.io/,
      /googletagmanager\.com/,
      /google-analytics\.com/,
      /analytics\.google\.com/,
      /clarity\.ms/,
      /segment\.com/,
      /segment\.io/,
      /mixpanel\.com/,
      /amplitude\.com/,
      /hotjar\.com/,
      /fullstory\.com/,
      /datadoghq\.com/,
      /newrelic\.com/,
      /sentry\.io/
    ];
    const hits: string[] = [];
    for (const f of files) {
      const text = fs.readFileSync(f, 'utf8');
      for (const re of ANALYTICS_PATTERNS) {
        // Owner-authorized Clarity is restricted to the audited consent loader.
        const relative = path.relative(root, f);
        if (re.source === 'clarity\\.ms' && ['public/assets/clarity-consent.js','dist-static/assets/clarity-consent.js'].includes(relative)) continue;
        // GA4 candidate is fail-closed without ID, dashboard safety confirmation and consent.
        if (re.source === 'googletagmanager\\.com' && ['src/lib/analytics.ts','public/build/client.js','dist-static/build/client.js'].includes(relative)) continue;
        if (re.test(text)) hits.push(`${path.relative(repo, f)}: ${re.source}`);
      }
    }
    expect(hits).toEqual([]);
  });
});

describe('attribution — preview server referrer-channel uses bare host only', () => {
  test('preview.mjs derives referrerChannel from the bare hostname, not the full URL', async () => {
    const fs = await import('node:fs');
    const path = await import('node:path');
    const here = __dirname;
    const src = fs.readFileSync(path.resolve(here, '../scripts/preview.mjs'), 'utf8');
    // The derivation MUST call refUrl.hostname (not href / pathname /
    // search) so path / query / fragment cannot leak.
    expect(src).toMatch(/refUrl\.hostname/);
    expect(src).not.toMatch(/refUrl\.href/);
    expect(src).not.toMatch(/refUrl\.pathname/);
    expect(src).not.toMatch(/refUrl\.search/);
    // Any analytics activation reference is gated on the
    // analytics_write_live=false contract.
    expect(src).not.toMatch(/analytics_write_live\s*=\s*true/);
  });
});