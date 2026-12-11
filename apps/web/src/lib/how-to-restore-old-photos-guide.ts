/** Copy contract for one practical guide at /guides/how-to-restore-old-photos/. Not an upload tool. */
export const HOW_TO_RESTORE_OLD_PHOTOS_GUIDE = {
  path: '/guides/how-to-restore-old-photos/',
  kind: 'guide',
  includesUploadTool: false,
  title: 'How to Restore Old Photos | RestorePhoto',
  h1: 'How to restore old photos',
  description: 'Learn how to restore old photos: keep the original, check a digital copy, and compare the restored result before you save it.',
  eyebrow: 'RESTOREPHOTO · PRACTICAL PHOTO RESTORATION',
  relatedLinks: [
    {href: '/', label: 'Home', text: 'The upload tool stays on the homepage. This guide does not start a restoration.'},
    {href: '/guides/how-to-scan-old-photos/', label: 'How to scan old photos', text: 'Protect the print, then make a separate working copy.'},
    {href: '/restore-old-family-photos/', label: 'Restore old family photos', text: 'Review every face in a group portrait or wedding photo.'},
    {href: '/restore-blurry-face-photo/', label: 'Restore blurry face photos', text: 'Judge a soft portrait, including a phone copy of a print, against the original.'},
    {href: '/guides/', label: 'All guides', text: 'Scanning, family photos, and blurry faces.'},
    {href: '/faq/', label: 'FAQ', text: 'Eligibility, file limits, and what the service does not do.'},
    {href: '/examples/', label: 'Examples', text: 'Synthetic inputs paired with actual model outputs.'},
    {href: '/privacy/', label: 'Privacy', text: 'Read this before uploading a sensitive family photograph.'},
    {href: '/tools/crop-rotate-photo/', label: 'Crop or rotate locally', text: 'Trim a scanner border on a duplicate, in the browser.'},
    {href: '/pricing/', label: 'Pricing', text: 'Compare plans if you need more than the eligible free restoration.'}
  ],
  sections: [
    {
      id: 'sequence',
      heading: 'Quick answer: restore one copy, then compare',
      paragraphs: [
        'Here’s how to restore old photos: keep the original print or file untouched, check the digital copy before uploading it, then restore a working copy and compare the result with the original before saving.'
      ],
      steps: [
        'If you need to scan and restore old photos from prints, start with the scanning guide. Use a flatbed scanner or photograph a stable print with your phone. Before uploading, check for glare, zoom in to check sharpness, and inspect the crop to make sure no faces or important details have been cut off.',
        'Keep the untouched digital master in your archive. Export a separate JPG, PNG, or WebP working copy. If it exceeds 20 MB, save a smaller copy for upload without overwriting the master. If a scanner border gets in the way, crop or rotate the working copy locally.',
        'Open the homepage tool and choose your working copy. Use portrait enhancement for a blurry face, or old photo restoration if the whole photo is faded. Review the prepared image before starting the restoration.',
        'Compare the result with the unedited copy before deciding whether to save it. Check facial features such as the eyes and mouth, then look at clothing details and the background for unwanted changes. If you keep the result, save it beside the master, not in its place.'
      ],
      links: [
        {href: '/guides/how-to-scan-old-photos/', label: 'How to scan old photos before you upload'},
        {href: '/', label: 'Try one photo on the homepage'},
        {href: '/tools/crop-rotate-photo/', label: 'Crop or rotate a working copy locally'}
      ]
    },
    {
      id: 'old-photo-restoration',
      heading: 'Old photo restoration',
      paragraphs: [
        'Use old photo restoration when fading affects the whole image, and portrait enhancement when a blurry face is the main problem. Neither mode repairs the paper, fills missing corners, removes scratches, or colorizes the scene. If damage crosses a face, a specialist or manual editor may be the better next step. Do not discard the print because a processed copy looks cleaner.',
        'Each restore photo pass should use a duplicate. To restore old photo detail, start from the sharpest full-resolution file you have, not a screenshot of a compressed attachment.'
      ]
    },
    {
      id: 'photo-restoration',
      heading: 'Photo restoration',
      paragraphs: [
        'This section is the photo restoration workflow for one file. Use photo restore as a comparison: upload the working copy, inspect the output, and keep the master either way. A close portrait where the person is still recognizable is a better first test than a wide group with tiny faces. There is no control to pick one face and skip the others.',
        'AI restoration may add plausible details not in the original. A clearer face is not proof of how someone originally looked. The service is not for ID, legal, or immigration use.'
      ],
      links: [
        {href: '/restore-old-family-photos/', label: 'Family and group photo checklist'},
        {href: '/examples/', label: 'See actual model outputs'}
      ]
    },
    {
      id: 'old-photos-restored',
      heading: 'Old photos restored',
      paragraphs: [
        'Read this section when you are comparing old photos restored by the model. They can look clearer and still change fine detail. Look for eyes that point a different way, a familiar smile that shifted, smoothing that makes someone look younger, and halos or uneven texture near the hair. If the sharper result looks less like the person, keep the original.',
        'Do not run the output through the tool again. Repeated processing can compound invented detail. A better scan, or a different source photo, is often more useful.'
      ],
      links: [
        {href: '/restore-blurry-face-photo/', label: 'What to check on a blurry face'}
      ]
    },
    {
      id: 'faded',
      heading: 'Restore faded photos',
      paragraphs: [
        'Use this section to restore faded photos from an evenly lit, full-frame copy. Fading, stains, and low contrast are not the same problem as blur, and extra sharpening cannot put back detail the print no longer shows. Soft facial detail may become easier to see. Heavy fading through a face, or missing areas, may still look wrong.',
        'You can upload black-and-white photographs. There is no colorization feature and no separate color-preservation control. One monochrome result does not describe every file.'
      ]
    },
    {
      id: 'same-job',
      heading: 'What AI restoration can and cannot recover',
      paragraphs: [
        'You may see the same request written as ai restore old photos, restore photo ai, restore old photos with ai, or photo restore ai. Whichever mode you choose, compare the restored working copy with the source. The model may add plausible detail, but it does not uncover a hidden original, and some photographs do not contain enough facial information for a useful result.'
      ]
    },
    {
      id: 'free-online',
      heading: 'Restore old photos free, when eligible',
      paragraphs: [
        'If you are looking for an old photo restore free online, or you want to restore old photos online free, continue only when you are eligible for the free restoration. You may restore old photos free in that case: sign in, choose one working copy, and review the prepared image before processing. Check the FAQ for current eligibility rather than assuming every upload is included. Failed restorations are not charged. Compare plans if you need more photos than that eligible restoration covers.',
        'The homepage is where the tool lives. This guide does not collect a file. It also does not add a page for restoring blurry photos on a phone; use the blurry-face guide after you reduce glare and hold the phone parallel to the print.'
      ],
      links: [
        {href: '/faq/', label: 'Eligibility and processing limits'},
        {href: '/pricing/', label: 'Compare plans'},
        {href: '/', label: 'Open the homepage tool'},
        {href: '/restore-blurry-face-photo/', label: 'Blurry-face guide for a soft or phone-captured portrait'}
      ]
    }
  ],
  faq: [
    {
      question: 'Will restoration recover the original face?',
      answer: 'No. AI can make details look clearer while changing them. Compare with the original before sharing. Do not use the result as evidence of how someone looked.'
    },
    {
      question: 'Can scratches or color be fixed in the same step?',
      answer: 'No. Old photo restoration can help with fading, but it does not add color to a black-and-white photo. Scratch removal, torn-photo reconstruction, and colorization are not offered.'
    },
    {
      question: 'Can I upload a whole album?',
      answer: 'No. The current flow processes one photo at a time. It is not a bulk album-restoration service, and it is not a permanent photo archive.'
    },
    {
      question: 'What should I know before uploading a family photograph?',
      answer: 'Use a photo you have the right to process, and consider the people in it. Photos are sent to third-party processing services. Read Privacy before uploading sensitive material.',
      links: [{href: '/privacy/', label: 'Privacy'}]
    },
    {
      question: 'Which file should I use?',
      answer: 'Use one JPG, PNG, or WebP working copy up to 20 MB from the homepage. Keep the master in your own archive. A larger upload does not recover detail that was never in the file.',
      links: [{href: '/', label: 'Homepage'}]
    }
  ]
} as const;
