import * as React from 'react';
import { UploadTool } from '@/components/UploadTool';
import { PRODUCT_FACTS } from '@/lib/product-facts';

export function AiPhotoRestoration() {
  return (
    <article className="home-archival home-restoration ai-photo-restoration">
      <div className="home-shell">
        <section className="restoration-hero" aria-labelledby="ai-restoration-title" data-block="hero">
          <h1 id="ai-restoration-title" className="archival-hero-h1">AI Photo Restoration</h1>
          <p className="ai-restoration-intro">Restore a copy of an old photo, then check whether the person still looks like themselves.</p>
          <div id="restore-photo" className="archival-upload-card" data-block="upload-card">
            <UploadTool restorationType="old_photo" pickerPlacement="hero" />
          </div>
          <p className="ai-restoration-formats">{PRODUCT_FACTS.upload}</p>
        </section>

        <section className="archival-section" aria-labelledby="likeness-title">
          <h2 id="likeness-title" className="archival-section-h2">Does the face still look familiar?</h2>
          <p className="archival-section-body">Compare the original and restored photo at the same size. Look at the whole expression first, then check these three details.</p>
          <ul className="archival-how">
            <li>
              <h3>Eyes and gaze</h3>
              <p>Are the eyes looking in the same direction? Check whether the eyelids still have their familiar shape.</p>
            </li>
            <li>
              <h3>Corners of the mouth</h3>
              <p>Does one corner still lift a little higher than the other? A small change can turn a quiet expression into a smile.</p>
            </li>
            <li>
              <h3>Facial contours</h3>
              <p>Follow the outline from the cheeks to the jaw and chin. Has the face become narrower, rounder or more symmetrical?</p>
            </li>
          </ul>
          <p className="archival-section-body">AI cannot guarantee an accurate reconstruction of missing details. If a crease hid an eye or part of a smile, the repair may look convincing without matching the original.</p>
          <p className="archival-section-body">Keep the original print and untouched scan. If the expression looks different, share the original instead. Save any restored copy under a new filename.</p>
        </section>

        <section className="archival-section" aria-labelledby="ai-photo-privacy">
          <h2 id="ai-photo-privacy" className="archival-section-h2">Saving your photo and privacy</h2>
          <p className="archival-section-body">Photo access expires 24 hours after upload. Results may be available for less than 24 hours; save them promptly. Physical deletion may take longer. See <a href="/privacy/">Privacy</a> for details.</p>
        </section>
      </div>
    </article>
  );
}

export default AiPhotoRestoration;
