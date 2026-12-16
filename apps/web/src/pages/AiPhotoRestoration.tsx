import * as React from 'react';
import { UploadTool } from '@/components/UploadTool';
import { PRODUCT_FACTS } from '@/lib/product-facts';

export function AiPhotoRestoration() {
  return (
    <article className="home-archival home-restoration ai-photo-restoration">
      <div className="home-shell">
        <section className="restoration-hero" aria-labelledby="ai-restoration-title" data-block="hero">
          <h1 id="ai-restoration-title" className="archival-hero-h1">AI Photo Restoration</h1>
          <p className="ai-restoration-intro">Restore a faded or damaged old photo, then check whether the people still look like themselves.</p>
          <div id="restore-photo" className="archival-upload-card" data-block="upload-card">
            <UploadTool restorationType="old_photo" pickerPlacement="hero" />
          </div>
        </section>

        <section className="archival-section ai-likeness-review" aria-labelledby="ai-likeness-title">
          <h2 id="ai-likeness-title" className="archival-section-h2">Does the restored face still look like them?</h2>
          <p className="archival-section-body">Compare the original and restored photo at the same size. Look at the whole expression first, then check these three details.</p>
          <ol className="archival-how">
            <li>
              <h3>Eyes and gaze</h3>
              <p>Are the eyes looking in the same direction? Check whether a familiar squint or the shape of the eyelids has changed.</p>
            </li>
            <li>
              <h3>Corners of the mouth</h3>
              <p>Look at each corner separately. If one side lifted slightly in the original, does the smile still have that tilt?</p>
            </li>
            <li>
              <h3>Facial contours</h3>
              <p>Follow the outline from the temples past the cheeks to the chin. Check for a narrower jaw or a different cheek shape.</p>
            </li>
          </ol>
          <p className="archival-section-body">AI cannot guarantee an accurate reconstruction of missing details. If a scratch covered an eye or a smile, the repair may look convincing without matching the original. If the expression feels unfamiliar, use the original for sharing.</p>
        </section>

        <section className="archival-section ai-restoration-care" aria-labelledby="ai-original-title">
          <h2 id="ai-original-title" className="archival-section-h2">Keep the original</h2>
          <p className="archival-section-body">Keep your print and an untouched scan. Choose a working copy to preview, then review the processing details and cost before confirming. Save the restored photo under a different filename.</p>
          <p className="archival-section-body">{PRODUCT_FACTS.uploadDetails}</p>
          <p className="archival-section-body">Photo access expires 24 hours after upload. Results may be available for less than 24 hours; save them promptly. Physical deletion may take longer. See <a href="/privacy/">Privacy</a> for details.</p>
        </section>
      </div>
    </article>
  );
}

export default AiPhotoRestoration;
