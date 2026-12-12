import * as React from 'react';
import { RESTORE_PHOTO_GUIDE_HEADING } from '@/lib/page-meta';
import { PRODUCT_FACTS } from '@/lib/product-facts';

export function RestorePhotoGuide() {
  return (
    <article className="growth-page">
      <header className="growth-hero">
        <p className="photo-eyebrow">RestorePhoto quick start</p>
        <h1>{RESTORE_PHOTO_GUIDE_HEADING}</h1>
        <nav className="growth-jump" aria-label="Restoration tools">
          <a href="/">Old Photo Restoration</a>
          <a href="/restore-blurry-face-photo/#restore-photo">Face Enhancer</a>
        </nav>
        <p>Choose <strong>Old Photo Restoration</strong> when fading or visible damage affects the whole picture. Choose <strong>Face Enhancer</strong> when the photo is otherwise in good shape and you mainly want clearer detail on a recognizable face.</p>
      </header>
      <section className="growth-copy" aria-labelledby="restorephoto-steps">
        <h2 id="restorephoto-steps">From file to result</h2>
        <ol>
          <li><strong>Choose your photo.</strong> Select <strong>Upload an old photo</strong> on the homepage or <strong>Upload a photo</strong> in Face Enhancer. {PRODUCT_FACTS.upload}. Choosing a file does not upload it or start processing.</li>
          <li><strong>Sign in with Google.</strong> You can sign in from the header before choosing a file, or use <strong>Sign in with Google to continue</strong> if the tool prompts you. After signing in, return to the tool you chose and select the photo again if it is no longer selected.</li>
          <li><strong>Review and confirm.</strong> Read the upload-rights notice, then select <strong>Restore this photo</strong> to prepare it. If the tool asks you to approve a resize, review the proposed dimensions before continuing. Check the processing and output sizes and whether the tool shows a free photo or a credit cost. Confirm only when you are ready to start processing.</li>
          <li><strong>View and save the result.</strong> When the tool says <strong>Your photo is ready</strong>, review the preview alongside the original. If the original is no longer visible in this browser session, compare with the file on your device. Select <strong>Download result</strong> while it is still available. If your browser does not open the download, use <strong>Open result</strong> when that link is shown and save the image from there.</li>
        </ol>
        <p>Returning to the tool for a job you already started? Look under <strong>Your restorations</strong> and select <strong>Check restoration status</strong> instead of submitting the photo again.</p>
      </section>
    </article>
  );
}
