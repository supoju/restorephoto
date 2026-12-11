import * as React from 'react';
import { restorePhotoGuideMeta } from '@/lib/page-meta';

export function RestorePhotoGuidePage() {
  return (
    <article className="growth-page">
      <header className="growth-hero">
        <nav aria-label="Breadcrumb">
          <a href="/">Home</a>
          <span aria-hidden="true"> / </span>
          <a href="/guides/">Guides</a>
        </nav>
        <p className="photo-eyebrow">Getting started</p>
        <h1>{restorePhotoGuideMeta.h1}</h1>
        <p>Use RestorePhoto to bring a recognizable but softly focused face into clearer view. Start at the homepage tool and check your photo before signing in.</p>
        <a className="growth-cta" data-primary-action="upload" data-analytics-cta="hero" data-analytics-destination="generator" href="/#restore-photo">Open the restoration tool</a>
      </header>

      <section className="growth-copy" aria-labelledby="restorephoto-tool-choice">
        <h2 id="restorephoto-tool-choice">Whole-photo repair or face enhancement?</h2>
        <p><strong>Choose face enhancement</strong> when the main problem is a soft or blurry face in a portrait or family photo. This is what the RestorePhoto homepage tool is designed for.</p>
        <p><strong>Choose whole-photo repair</strong> when the problem spans the frame, such as widespread fading, scratches, or tears across the background and subjects. Use a separate photo editor or a restoration specialist for that work. Whole-photo repair is not a mode in RestorePhoto.</p>
      </section>

      <section className="growth-copy" aria-labelledby="restorephoto-steps">
        <h2 id="restorephoto-steps">Restore and save a photo on RestorePhoto</h2>
        <ol>
          <li><strong>Choose and check a file.</strong> In the homepage tool, use the file picker under <strong>Upload a photo of a face</strong> to select one JPG, PNG, or WebP up to 20 MB. Select <strong>Check photo</strong> if you want to see whether your browser can open it. This check does not upload the file or start a restoration.</li>
          <li><strong>Prepare and sign in if prompted.</strong> Under <strong>Choose restoration type</strong>, select <strong>Free restoration</strong> or <strong>Paid restoration</strong>, then select <strong>Restore this photo</strong>. If prompted, select <strong>Sign in with Google</strong>. Back at the homepage tool, select <strong>Continue to restoration</strong> if that button is shown. If no file is selected, choose it again, then select <strong>Restore this photo</strong>.</li>
          <li><strong>Review and confirm.</strong> If the tool asks to resize the image, review the proposed dimensions and approve resizing only if they work for you. Follow the prompt to prepare the photo again if needed. Review the processing size and cost shown, then confirm to start processing. Preparing the photo does not start the restoration.</li>
          <li><strong>View and save the result.</strong> When you see <strong>Your photo is ready</strong>, review the restored image alongside the original shown in the tool, or use the original on your device if it is not shown. Select <strong>Download result</strong> while the result is still available. If the download does not open, use <strong>Open result</strong> when that link is available.</li>
        </ol>
      </section>
    </article>
  );
}
