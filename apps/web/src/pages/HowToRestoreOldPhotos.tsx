import * as React from 'react';
import { absoluteUrl } from '@/lib/page-meta';
import { HOW_TO_RESTORE_OLD_PHOTOS_GUIDE as guide } from '@/lib/how-to-restore-old-photos-guide';

/** Keep aligned with the lastmod in apps/web/public/sitemap.xml. */
export const HOW_TO_RESTORE_OLD_PHOTOS_LAST_MODIFIED = '2026-08-25';

export function howToRestoreOldPhotosMeta() {
  const canonical = absoluteUrl(guide.path);
  let steps: readonly string[] = [];
  for (const section of guide.sections) {
    if (section.id === 'sequence' && 'steps' in section) steps = section.steps;
  }
  const jsonLd = JSON.stringify({
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebPage',
        '@id': canonical,
        name: guide.title,
        description: guide.description,
        url: canonical,
        dateModified: HOW_TO_RESTORE_OLD_PHOTOS_LAST_MODIFIED
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: absoluteUrl('/') },
          { '@type': 'ListItem', position: 2, name: 'Guides', item: absoluteUrl('/guides/') },
          { '@type': 'ListItem', position: 3, name: guide.h1, item: canonical }
        ]
      },
      {
        '@type': 'Article',
        headline: guide.h1,
        description: guide.description,
        mainEntityOfPage: canonical,
        dateModified: HOW_TO_RESTORE_OLD_PHOTOS_LAST_MODIFIED,
        datePublished: HOW_TO_RESTORE_OLD_PHOTOS_LAST_MODIFIED,
        author: { '@type': 'Organization', name: 'RestorePhoto', url: absoluteUrl('/about/') },
        publisher: { '@type': 'Organization', name: 'RestorePhoto' }
      },
      {
        '@type': 'HowTo',
        name: guide.h1,
        description: guide.description,
        step: steps.map((text, index) => ({
          '@type': 'HowToStep',
          position: index + 1,
          text
        }))
      },
      {
        '@type': 'FAQPage',
        mainEntity: guide.faq.map((item) => ({
          '@type': 'Question',
          name: item.question,
          acceptedAnswer: { '@type': 'Answer', text: item.answer }
        }))
      }
    ]
  });
  return {
    title: guide.title,
    description: guide.description,
    canonical,
    h1: guide.h1,
    jsonLd
  };
}

export function HowToRestoreOldPhotosPage() {
  return (
    <article className="growth-page">
      <header className="growth-hero">
        <nav aria-label="Breadcrumb">
          <a href="/">Home</a>
          <span aria-hidden="true"> / </span>
          <a href="/guides/">Guides</a>
          <span aria-hidden="true"> / </span>
          <span>{guide.h1}</span>
        </nav>
        <p className="photo-eyebrow">{guide.eyebrow}</p>
        <h1>{guide.h1}</h1>
        <p>{guide.description}</p>
      </header>
      <nav className="growth-jump" aria-label="On this page">
        {guide.sections.map((section) => (
          <a key={section.id} href={'#' + section.id}>{section.heading}</a>
        ))}
      </nav>
      {guide.sections.map((section) => {
        const steps = 'steps' in section ? section.steps : undefined;
        const links = 'links' in section ? section.links : undefined;
        return (
          <section key={section.id} id={section.id} className="growth-copy">
            <h2>{section.heading}</h2>
            {section.paragraphs.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
            {steps ? (
              <ol>
                {steps.map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ol>
            ) : null}
            {links ? (
              <ul>
                {links.map((link) => (
                  <li key={link.href}><a href={link.href}>{link.label}</a></li>
                ))}
              </ul>
            ) : null}
          </section>
        );
      })}
      <section className="growth-copy" id="faq" aria-labelledby="restore-old-photos-faq">
        <h2 id="restore-old-photos-faq">Questions before you restore</h2>
        <div className="archival-faq">
          {guide.faq.map((item) => {
            const links = 'links' in item ? item.links : undefined;
            return (
              <details key={item.question} className="archival-faq-item">
                <summary className="archival-faq-q">{item.question}</summary>
                <p className="archival-faq-a">{item.answer}</p>
                {links ? links.map((link) => (
                  <p key={link.href}><a href={link.href}>{link.label}</a></p>
                )) : null}
              </details>
            );
          })}
        </div>
      </section>
      <section className="growth-related" aria-labelledby="restore-old-photos-related">
        <h2 id="restore-old-photos-related">Related guides</h2>
        <ul>
          {guide.relatedLinks.map((link) => (
            <li key={link.href}>
              <a href={link.href}>{link.label}</a>
              <p>{link.text}</p>
            </li>
          ))}
        </ul>
      </section>
    </article>
  );
}

export default HowToRestoreOldPhotosPage;
