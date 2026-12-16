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
const EFFECTIVE_DATE = '2026-12-06';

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
import { PRODUCT_FACTS, PRODUCT_FAQ, HOME_FAQ } from './product-facts';
export const FAQ_HOME = HOME_FAQ;
export const FAQ_DETAILS = [
  ...PRODUCT_FAQ,
  { '@type': 'Question', name: 'How does AI restoration work?', acceptedAnswer: { '@type': 'Answer', text: 'RestorePhoto processes your photo with an AI restoration model, then lets you compare the result against the original. It is not a face-swap tool or a manual photo editor.' } },
  { '@type': 'Question', name: 'Will AI change facial features?', acceptedAnswer: { '@type': 'Answer', text: `${PRODUCT_FACTS.caution} Facial features and fine details can change. Compare the result carefully; identity preservation is not guaranteed.` } },
  { '@type': 'Question', name: 'Can it restore multiple faces or black-and-white photos?', acceptedAnswer: { '@type': 'Answer', text: 'You can upload these photos, but there is no individual face selector, per-face retry, or dedicated color-preservation control. Review the whole result against your original.' } },
  { '@type': 'Question', name: 'How long are photos available?', acceptedAnswer: { '@type': 'Answer', text: 'Original uploads, prepared images, and results share a photo-access deadline 24 hours after the original upload is first accepted. Refreshing or retrying does not extend it. Use Delete or contact support for deletion help; physical cleanup can be delayed. See Privacy for provider handling.' } },
  { '@type': 'Question', name: 'Are photos used to train AI models?', acceptedAnswer: { '@type': 'Answer', text: 'Photos are sent to third-party services to process your request. Their data-use and retention terms apply; we cannot promise every provider excludes all training use. Read Privacy before uploading sensitive photos.' } },
  { '@type': 'Question', name: 'What happens if restoration fails?', acceptedAnswer: { '@type': 'Answer', text: 'A confirmed failed, timed-out, or safety-rejected restoration does not use a paid restoration or a free successful-preview allowance. Attempts remain subject to safety limits. An unconfirmed result is not proof of failure: check its saved status before submitting again.' } },
  { '@type': 'Question', name: 'Can I use restored photos for identification or evidence?', acceptedAnswer: { '@type': 'Answer', text: 'No. The service is not for forensic, legal, immigration, or ID use. AI can add plausible details rather than recover facts. See Terms for acceptable-use rules.' } }
];

import { FAQ_PRICING } from './pricing-copy';
export { FAQ_PRICING };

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
    title: `AI Old Photo Restoration – Repair Faded & Damaged Photos | ${BRAND}`,
    description:
      'Restore old portraits and faded family photos with AI. Try a free preview, compare before and after, and save a photo worth sharing.',
    canonical: absoluteUrl('/'),
    h1: 'Restore old photos',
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
        name: `AI Old Photo Restoration – Repair Faded & Damaged Photos | ${BRAND}`,
        isPartOf: { '@id': `${absoluteUrl('/')}#website` }
      },
      {
        '@type': 'SoftwareApplication',
        url: absoluteUrl('/'),
        name: `${BRAND} Old Photo Restoration`,
        applicationCategory: 'MultimediaApplication',
        operatingSystem: 'Web',
        description:
          'AI photo restoration for old portraits, faded faces, and family photos. Compare the result with your original before downloading.'
      },
      { '@type': 'FAQPage', mainEntity: FAQ_HOME },
      breadcrumb([{ name: 'Home', item: absoluteUrl('/') }])
    ])
  };
}

export const RESTORE_PHOTO_GUIDE_HEADING = 'How to use RestorePhoto';

export function restorePhotoGuideMeta(): PageMeta {
  const canonical = absoluteUrl('/guides/restorephoto/');
  const title = 'How to Use RestorePhoto | Quick Start';
  const description = 'Choose the right RestorePhoto tool, select a photo, sign in with Google, review the processing details, and download your result.';
  return {
    title,
    description,
    canonical,
    h1: RESTORE_PHOTO_GUIDE_HEADING,
    jsonLd: jsonGraph([{ '@type': 'WebPage', '@id': canonical, url: canonical, name: title, description }])
  };
}

export function aiPhotoRestorationMeta(): PageMeta {
  const canonical = absoluteUrl('/ai-photo-restoration');
  const h1 = 'AI Photo Restoration';
  const title = `${h1} – Does It Still Look Like Them? | ${BRAND}`;
  const description = 'Restore an old photo with AI. Compare the gaze, corners of the mouth and face shape with the original to see if the person still looks like themselves.';
  return {
    title,
    description,
    canonical,
    h1,
    jsonLd: jsonGraph([
      { '@type': 'WebPage', '@id': canonical, url: canonical, name: title, description },
      breadcrumb([{ name: 'Home', item: absoluteUrl('/') }, { name: h1, item: canonical }])
    ])
  };
}

export function photoQualityEnhancerMeta(): PageMeta {
  const canonical = absoluteUrl('/photo-quality-enhancer');
  const h1 = 'Photo Quality Enhancer';
  const title = `${h1} – Choose the Right Tool | ${BRAND}`;
  const description = 'Preview your photo and choose Old Photo Restoration if the whole photo looks faded, or Face Enhancer if a recognizable face looks blurry.';
  return {
    title,
    description,
    canonical,
    h1,
    jsonLd: jsonGraph([
      { '@type': 'WebPage', '@id': canonical, url: canonical, name: title, description },
      breadcrumb([{ name: 'Home', item: absoluteUrl('/') }, { name: h1, item: canonical }])
    ])
  };
}

export function howToUnblurPhotoMeta(): PageMeta {
  const canonical = absoluteUrl('/how-to-unblur-a-photo');
  const h1 = 'How to Unblur a Photo';
  const title = `${h1} | ${BRAND}`;
  const description = 'Learn to spot motion blur, missed focus, compression artifacts and scan problems. Choose what to try first and compare the result with your original at full size.';
  return {
    title,
    description,
    canonical,
    h1,
    jsonLd: jsonGraph([{ '@type': 'WebPage', '@id': canonical, url: canonical, name: title, description }])
  };
}

export function pricingMeta(): PageMeta {
  return {
    title: `Photo Restoration Pricing | ${BRAND}`,
    description:
      "Restore one photo free every 30 days. Monthly plans from $5.99 for 120 credits, or one-time packs from $2.99. Compare both options and processing sizes.",
    canonical: absoluteUrl('/pricing'),
    h1: 'Give your memories another look',
    jsonLd: jsonGraph([
      {
        '@type': 'WebPage',
        '@id': `${absoluteUrl('/pricing')}#webpage`,
        url: absoluteUrl('/pricing'),
        name: `Photo Restoration Pricing | ${BRAND}`,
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
      'When failed, timed-out, or rejected jobs are not charged, when credits expire, and how cancellation and disputes work.',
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
    title: `About ${BRAND} – Old Photo Restoration & Face Enhancement`,
    description: `Learn about ${BRAND}'s whole-photo restoration and face enhancement tools, public operator suhunter, AI limitations, photo privacy, and support.`,
    canonical: absoluteUrl('/about'),
    h1: `About ${BRAND}`,
    jsonLd: jsonGraph([
      {
        '@type': 'Organization',
        name: BRAND,
        url: absoluteUrl('/'),
        description:
          'Whole-photo restoration and face enhancement for old portraits and family photos.'
      },
      {
        '@type': 'AboutPage',
        '@id': `${absoluteUrl('/about')}#webpage`,
        url: absoluteUrl('/about'),
        name: `About ${BRAND} – Old Photo Restoration & Face Enhancement`,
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
        mainEntity: FAQ_DETAILS
      },
      breadcrumb([
        { name: 'Home', item: absoluteUrl('/') },
        { name: 'FAQ', item: absoluteUrl('/faq') }
      ])
    ])
  };
}