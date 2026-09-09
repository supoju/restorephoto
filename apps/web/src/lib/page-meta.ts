// Page contract types + canonical metadata/schema builders.
// Per docs/copy/site-copy-freeze.md §4 + §7.
//
// Every page module exports a `pageFor(path)` that returns:
//   - title: <title> text
//   - description: meta description
//   - canonical: absolute canonical URL (uses {final-domain} placeholder)
//   - h1: visible H1
//   - jsonLd: full @graph JSON-LD string (in lockstep with §4 schema blocks)
//
// Stage 12B-R3 (Owner decision sync, 2026-08-25):
//   - `{Brand}` → `RestorePhoto`  (Owner brand wordmark)
//   - `{final-domain}` → `restorephoto.org` (Owner production domain)
//   - `{max-mb-pending-Owner}` / `{max-pixel-pending-Owner}` resolved to
//     `20 MB` / `16,777,216` (max side `8,192 px`) for the UploadTool CTA
//     label; Privacy §2.1 + §5/§12 are byte-equal to the freeze.
//   - `{Operator-Legal-Name}` / `{Jurisdiction-pending-Owner}` removed
//     from the public body; About + legal pages use generic phrasing.
//   - `{min-age-pending-Owner-and-Legal}` removed; no public minimum age.
//   - All `{retention-*-pending-OD-*}` resolved to 24 hours.
//   - Effective date `pending-Owner-Release-Gate` → `2026-08-25`.
//   - Mailboxes keep their `placeholder until smoke-test` disclaimer.
// See docs/compliance/stage-12b-r3-owner-decision-sync.md.

export interface PageMeta {
  title: string;
  description: string;
  canonical: string;
  h1: string;
  jsonLd: string;
}

// Stage 12B-R3: Owner-bound literal values. No more `{Brand}` /
// `{final-domain}` placeholders in user-visible HTML metadata.
const BRAND = 'RestorePhoto';
const DOMAIN = 'restorephoto.org';
const MAX_MB = 20;
const MAX_PIXELS = 16777216;
const MAX_DIMENSION_PX = 8192;
const EFFECTIVE_DATE = '2026-08-25';

export function placeholderBrand(): string {
  return BRAND;
}

export function placeholderDomain(): string {
  return DOMAIN;
}

export function uploadMaxMb(): number {
  return MAX_MB;
}

export function uploadMaxPixels(): number {
  return MAX_PIXELS;
}

export function uploadMaxDimension(): number {
  return MAX_DIMENSION_PX;
}

export function legalEffectiveDate(): string {
  return EFFECTIVE_DATE;
}

/**
 * Build an absolute URL using the resolved production domain
 * `restorephoto.org`. Stage 12B-R3: the canonical URL layer now emits the
 * real domain per Owner G3 sign-off; the §11 SEO indexing hold
 * (`public_indexing = false`) keeps the noindex flag in place so the
 * page is not crawled. DNS binding / production deploy remain gated by
 * a separate Owner Release Gate.
 */
export function absoluteUrl(path: string): string {
  const norm = path.startsWith('/') ? path : '/' + path;
  const url = new URL(norm, `https://${DOMAIN}`);
  const pages = ['/', '/pricing', '/about', '/contact', '/privacy', '/terms', '/refund', '/cookies', '/faq', '/auth/complete'];
  if (pages.includes(url.pathname) && url.pathname !== '/') url.pathname += '/';
  return url.href;
}

interface SchemaNode {
  '@type': string;
  [key: string]: unknown;
}

function jsonGraph(nodes: SchemaNode[]): string {
  return JSON.stringify(
    {
      '@context': 'https://schema.org',
      '@graph': nodes
    },
    null,
    0
  );
}

// ────────────────────────────────────────────────────────────────────────────
// FAQ entries shared by / (homepage Block 10) and /faq (when indexable).
// Byte-equal to site-copy-freeze.md §4.1 FAQPage schema; validator in
// docs/copy/copy-validation.md enforces this.
// ────────────────────────────────────────────────────────────────────────────
export const FAQ_HOME = [
  {
    '@type': 'Question',
    name: 'What is a face photo restorer?',
    acceptedAnswer: {
      '@type': 'Answer',
      text: `An AI face photo restorer is a tool that uses a machine learning model to recover detail in human faces inside a digital photo. ${BRAND} is designed to improve clarity while prioritizing identity preservation. AI restoration may add plausible details not in the original.`
    }
  },
  {
    '@type': 'Question',
    name: 'How does AI restore old faces?',
    acceptedAnswer: {
      '@type': 'Answer',
      text: `${BRAND} sends the uploaded photo through an AI model trained on face-image restoration. The default mode prioritizes identity preservation. The result is a best-effort restoration, not a forensic image.`
    }
  },
  {
    '@type': 'Question',
    name: "Will AI change the person's identity?",
    acceptedAnswer: {
      '@type': 'Answer',
      text: 'The default mode is designed to prioritize identity. AI restoration may still add plausible details not in the original. Identity is prioritized, not guaranteed.'
    }
  },
  {
    '@type': 'Question',
    name: 'Can it restore multiple faces in one photo?',
    acceptedAnswer: {
      '@type': 'Answer',
      text: 'Upload one photo at a time. There is no individual face selector or per-face retry control; review the whole result before downloading.'
    }
  },
  {
    '@type': 'Question',
    name: 'Can it restore black-and-white photos without colorizing them?',
    acceptedAnswer: {
      '@type': 'Answer',
      text: 'You can upload a black-and-white photo, but there is no dedicated color-preservation or colorization control. Check the result against your original; exact tone preservation is not guaranteed.'
    }
  },
  {
    '@type': 'Question',
    name: 'Is the tool free to try?',
    acceptedAnswer: {
      '@type': 'Answer',
      text: 'One free preview per IP, no sign-up, up to 1024px with a small watermark. The free preview is one-time only and does not refresh. Live paid plans are available after sign-in.'
    }
  },
  {
    '@type': 'Question',
    name: 'How long are uploaded photos stored?',
    acceptedAnswer: {
      '@type': 'Answer',
      text: 'Stored photos are scheduled for cleanup after a 24-hour retention window from upload. Cleanup can be delayed by processing failures. Use Delete on the result, or contact support for deletion help. Provider handling is described on the Privacy page.'
    }
  },
  {
    '@type': 'Question',
    name: 'Are uploaded photos used to train AI models?',
    acceptedAnswer: {
      '@type': 'Answer',
      text: 'Photos are sent to third-party services to process your request. Their data-use and retention terms apply; we cannot promise that every provider excludes all training use. Read the Privacy page before uploading sensitive photos.'
    }
  },
  {
    '@type': 'Question',
    name: 'What happens when a face is too blurry or damaged?',
    acceptedAnswer: {
      '@type': 'Answer',
      text: 'A severely blurry or damaged face may not improve, and processing can fail. There is no guaranteed confidence score or identity verification. Failed, timed out, and rejected jobs are never charged. Try a clearer source photo if the result is not useful.'
    }
  },
  {
    '@type': 'Question',
    name: 'What image formats and sizes are supported?',
    acceptedAnswer: {
      '@type': 'Answer',
      text: 'JPG, JPEG, PNG, and WEBP. Maximum file size and pixel limits are published on the Privacy page. Files outside those limits return a friendly message and are not processed.'
    }
  }
];

export const FAQ_PRICING = [
  {
    '@type': 'Question',
    name: 'How much does a face photo restoration cost?',
    acceptedAnswer: {
      '@type': 'Answer',
      text: 'Authenticated users can start live Stripe Checkout. Server availability is confirmed at request time; checkout may fail or be unavailable. The four offers are Small Pack ($4.99 one-time, 15 credits), Family Pack ($14.99 one-time, 75 credits), Starter Monthly ($7.99/month, 60 credits), and Standard Monthly ($14.99/month, 250 credits).'
    }
  },
  {
    '@type': 'Question',
    name: 'How are credits used?',
    acceptedAnswer: {
      '@type': 'Answer',
      text: 'Credits are used once when a restoration succeeds: 5 for SD, 10 for HD, or 20 for HD-premium. Downloading the same result again costs no extra credits. Failed, timed-out, or safety-rejected restorations are never charged and do not use your free preview.'
    }
  },
  {
    '@type': 'Question',
    name: "Why don't unused monthly credits roll over?",
    acceptedAnswer: {
      '@type': 'Answer',
      text: 'Monthly credits refresh every 30 days. Unused credits do not roll over to keep the cost predictable and to prevent credit hoarding. One-time packs last until used or expired per Terms.'
    }
  },
  {
    '@type': 'Question',
    name: 'What if a restoration fails or is rejected?',
    acceptedAnswer: {
      '@type': 'Answer',
      text: 'Failed, timed-out, and rejected jobs are never charged. No credit is deducted for those jobs and they do not consume the free preview, the pack balance, or the monthly plan balance.'
    }
  },
  {
    '@type': 'Question',
    name: 'Do I have to sign up to use the free preview?',
    acceptedAnswer: {
      '@type': 'Answer',
      text: 'No. The one-time free preview works without sign-up. The free preview is one-time only and does not refresh weekly, monthly, or on any recurring cadence. HD download without watermark requires a one-time pack or a monthly plan.'
    }
  },
  {
    '@type': 'Question',
    name: 'Can I cancel anytime?',
    acceptedAnswer: {
      '@type': 'Answer',
      text: 'Contact support to request cancellation of a monthly plan. The Refund policy explains eligible unused-credit refunds. One-time pack credits expire 12 months after they are added; monthly credits refresh every 30 days without rollover.'
    }
  },
  {
    '@type': 'Question',
    name: 'Are prices in USD?',
    acceptedAnswer: {
      '@type': 'Answer',
      text: 'Yes. Prices on this page are in US dollars.'
    }
  },
  {
    '@type': 'Question',
    name: 'Do you offer business or enterprise pricing?',
    acceptedAnswer: {
      '@type': 'Answer',
      text: 'There is no business or enterprise plan in the current catalog. Contact support with questions about your use case.'
    }
  }
];

function breadcrumb(items: Array<{ name: string; item: string }>): SchemaNode {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: items.map((it, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: it.name,
      item: it.item
    }))
  };
}

// ────────────────────────────────────────────────────────────────────────────
// Per-page metadata + JSON-LD builders. Each returns the full PageMeta shape.
// ────────────────────────────────────────────────────────────────────────────

export function homeMeta(): PageMeta {
  return {
    title: `Face Photo Restorer – Restore Old Faces | ${BRAND}`,
    description:
      'Restore blurry, faded, or damaged faces in old family photos with identity-prioritizing AI. Preview the result online and compare before and after.',
    canonical: absoluteUrl('/'),
    h1: 'Restore Old Face Photos with AI',
    jsonLd: jsonGraph([
      {
        '@type': 'Organization',
        name: BRAND,
        url: absoluteUrl('/'),
        '@id': `${absoluteUrl('/')}#organization`
      },
      {
        '@type': 'WebSite',
        '@id': `${absoluteUrl('/')}#website`,
        name: BRAND,
        url: absoluteUrl('/')
      },
      {
        '@type': 'WebPage',
        '@id': `${absoluteUrl('/')}#webpage`,
        url: absoluteUrl('/'),
        name: `Face Photo Restorer – Restore Old Faces | ${BRAND}`,
        isPartOf: { '@id': `${absoluteUrl('/')}#website` }
      },
      {
        '@type': 'SoftwareApplication',
        url: absoluteUrl('/'),
        name: `${BRAND} Face Photo Restorer`,
        applicationCategory: 'MultimediaApplication',
        operatingSystem: 'Web',
        description:
          'AI face photo restorer for blurry, faded, or damaged faces in old family photos. Designed to prioritize identity preservation.'
      },
      { '@type': 'FAQPage', mainEntity: FAQ_HOME },
      breadcrumb([{ name: 'Home', item: absoluteUrl('/') }])
    ])
  };
}

export function pricingMeta(): PageMeta {
  return {
    title: `Pricing – Packs and Monthly Plans from $4.99 | ${BRAND}`,
    description:
      'Try one free preview. Packs start at $4.99; monthly plans start at $7.99. Compare credits, output sizes, and download options. Failed jobs are not charged.',
    canonical: absoluteUrl('/pricing'),
    h1: 'Pay only when you need more than the free preview.',
    jsonLd: jsonGraph([
      {
        '@type': 'WebPage',
        '@id': `${absoluteUrl('/pricing')}#webpage`,
        url: absoluteUrl('/pricing'),
        name: `Pricing – Packs and Monthly Plans from $4.99 | ${BRAND}`,
        isPartOf: { '@id': `${absoluteUrl('/')}#website` }
      },
      { '@type': 'FAQPage', mainEntity: FAQ_PRICING },
      breadcrumb([
        { name: 'Home', item: absoluteUrl('/') },
        { name: 'Pricing', item: absoluteUrl('/pricing') }
      ])
    ])
  };
}

export function privacyMeta(): PageMeta {
  return {
    title: `Privacy Policy – ${BRAND} Face Photo Restorer`,
    description: `How ${BRAND} handles uploaded photos, generated results, account data, cookies, and third-party processing.`,
    canonical: absoluteUrl('/privacy'),
    h1: 'Privacy Policy',
    jsonLd: jsonGraph([
      {
        '@type': 'WebPage',
        '@id': `${absoluteUrl('/privacy')}#webpage`,
        url: absoluteUrl('/privacy'),
        name: `Privacy Policy – ${BRAND} Face Photo Restorer`,
        isPartOf: { '@id': `${absoluteUrl('/')}#website` }
      },
      breadcrumb([
        { name: 'Home', item: absoluteUrl('/') },
        { name: 'Privacy Policy', item: absoluteUrl('/privacy') }
      ])
    ])
  };
}

export function termsMeta(): PageMeta {
  return {
    title: `Terms of Service – ${BRAND} Face Photo Restorer`,
    description: `The rules for using ${BRAND}: acceptable use, AI restoration limits, content rights, prohibited uses, and how complaints are handled.`,
    canonical: absoluteUrl('/terms'),
    h1: 'Terms of Service',
    jsonLd: jsonGraph([
      {
        '@type': 'WebPage',
        '@id': `${absoluteUrl('/terms')}#webpage`,
        url: absoluteUrl('/terms'),
        name: `Terms of Service – ${BRAND} Face Photo Restorer`,
        isPartOf: { '@id': `${absoluteUrl('/')}#website` }
      },
      breadcrumb([
        { name: 'Home', item: absoluteUrl('/') },
        { name: 'Terms of Service', item: absoluteUrl('/terms') }
      ])
    ])
  };
}

export function refundMeta(): PageMeta {
  return {
    title: `Refund Policy – ${BRAND} Face Photo Restorer`,
    description:
      'When failed, timed-out, or rejected jobs are not charged, when monthly credits do not roll over, and how cancellation and disputes work.',
    canonical: absoluteUrl('/refund'),
    h1: 'Refund Policy',
    jsonLd: jsonGraph([
      {
        '@type': 'WebPage',
        '@id': `${absoluteUrl('/refund')}#webpage`,
        url: absoluteUrl('/refund'),
        name: `Refund Policy – ${BRAND} Face Photo Restorer`,
        isPartOf: { '@id': `${absoluteUrl('/')}#website` }
      },
      breadcrumb([
        { name: 'Home', item: absoluteUrl('/') },
        { name: 'Refund Policy', item: absoluteUrl('/refund') }
      ])
    ])
  };
}

export function contactMeta(): PageMeta {
  return {
    title: `Contact ${BRAND} – Support and Deletion Requests`,
    description: `Reach ${BRAND} for support, refund questions, abuse reports, and data deletion requests. The Contact form does not accept image attachments.`,
    canonical: absoluteUrl('/contact'),
    h1: `Contact ${BRAND}`,
    jsonLd: jsonGraph([
      {
        '@type': 'WebPage',
        '@id': `${absoluteUrl('/contact')}#webpage`,
        url: absoluteUrl('/contact'),
        name: `Contact ${BRAND} – Support and Deletion Requests`,
        isPartOf: { '@id': `${absoluteUrl('/')}#website` }
      },
      {
        '@type': 'Organization',
        name: BRAND,
        url: absoluteUrl('/'),
        contactPoint: {
          '@type': 'ContactPoint',
          contactType: 'customer support',
          email: 'support@restorephoto.org',
          availableLanguage: ['en']
        }
      },
      breadcrumb([
        { name: 'Home', item: absoluteUrl('/') },
        { name: 'Contact', item: absoluteUrl('/contact') }
      ])
    ])
  };
}

export function aboutMeta(): PageMeta {
  return {
    title: `About ${BRAND} – AI Face Photo Restorer for Old Family Photos`,
    description: `What ${BRAND} is, what it does, and what it is not. Designed to prioritize identity preservation for old family photos. Best-effort restoration, not forensic, ID, or legal.`,
    canonical: absoluteUrl('/about'),
    h1: `About ${BRAND}`,
    jsonLd: jsonGraph([
      {
        '@type': 'Organization',
        name: BRAND,
        url: absoluteUrl('/'),
        description:
          'AI face photo restorer for old family photos. Designed to prioritize identity preservation.'
      },
      {
        '@type': 'AboutPage',
        '@id': `${absoluteUrl('/about')}#webpage`,
        url: absoluteUrl('/about'),
        name: `About ${BRAND} – AI Face Photo Restorer for Old Family Photos`,
        isPartOf: { '@id': `${absoluteUrl('/')}#website` }
      },
      breadcrumb([
        { name: 'Home', item: absoluteUrl('/') },
        { name: 'About', item: absoluteUrl('/about') }
      ])
    ])
  };
}

export function faqMeta(): PageMeta {
  return {
    title: `FAQ – ${BRAND} Face Photo Restorer`,
    description: `Frequently asked questions about ${BRAND}: pricing, identity preservation, retention, training, formats, and failures.`,
    canonical: absoluteUrl('/faq'),
    h1: 'Frequently asked questions',
    // /faq is noindex today; schema is the same FAQPage used by home but
    // kept here so a future Copy re-open can promote it to indexable.
    jsonLd: jsonGraph([
      {
        '@type': 'FAQPage',
        '@id': `${absoluteUrl('/faq')}#faqpage`,
        url: absoluteUrl('/faq'),
        name: `FAQ – ${BRAND} Face Photo Restorer`,
        mainEntity: FAQ_HOME
      },
      breadcrumb([
        { name: 'Home', item: absoluteUrl('/') },
        { name: 'FAQ', item: absoluteUrl('/faq') }
      ])
    ])
  };
}