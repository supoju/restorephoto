import * as React from 'react';
import {render} from '@testing-library/react';
import {PrivacyPage} from '@/pages/Privacy';
import {TermsPage} from '@/pages/Terms';
import {RefundPage} from '@/pages/Refund';

const uploadRule = 'Only upload photos you own or are authorized to upload and have processed.';

test('Privacy states the upload rule once and preserves safeguards for people pictured', () => {
  const {container} = render(<PrivacyPage />);
  const text = container.textContent ?? '';
  expect(text.split(uploadRule)).toHaveLength(2);
  const section = container.querySelector('#photos-of-other-people-and-children')?.textContent;
  expect(section).toContain(uploadRule);
  expect(section).toContain('permission or other lawful authority for any recognizable third parties');
  expect(section).toContain('Photos of children may only be uploaded by an adult with lawful authority for family-photo restoration.');
});

test('Terms refers to Privacy without repeating the upload rule or dropping separate restrictions', () => {
  const {container} = render(<TermsPage />);
  expect(container.textContent).not.toContain(uploadRule);
  expect(container.textContent).not.toContain('You confirm that you have the right to upload and process the image');
  const responsibilities = container.querySelector('#your-responsibilities')?.textContent;
  expect(responsibilities).toContain('The photo requirements in the Privacy Policy (/privacy) apply to uploads under these Terms.');
  expect(responsibilities).toContain('content that infringes another person\'s rights');
  expect(responsibilities).toContain('applicable export-control or sanctions law');
  expect(container.querySelector('#intellectual-property')?.textContent).toContain('grant us a limited, worldwide, non-exclusive, royalty-free license');
  expect(container.querySelector('#prohibited-uses')?.textContent).toContain('by an adult with lawful authority');
});

test('Refund does not restate the photo upload rule', () => {
  const {container} = render(<RefundPage />);
  expect(container.textContent).not.toContain(uploadRule);
});
