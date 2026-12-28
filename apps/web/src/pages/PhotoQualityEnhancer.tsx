import * as React from 'react';
import { ToolWorkspace } from '@/components/ToolWorkspace';
import { PRODUCT_FACTS } from '@/lib/product-facts';

export function PhotoQualityEnhancerPage() {
  return <article className="home-archival home-restoration photo-quality-enhancer">
    <div className="home-shell">
      <section className="restoration-hero" aria-labelledby="quality-title">
        <h1 id="quality-title" className="archival-hero-h1">Photo Quality Enhancer</h1>
        <p className="quality-intro">Preview your photo, then choose whether to improve the whole picture or focus on a face.</p>
        <ToolWorkspace qualityEnhancer />
        <p className="quality-formats">{PRODUCT_FACTS.upload}</p>
      </section>
      <section className="archival-section quality-guide" aria-labelledby="quality-guide-title">
        <h2 id="quality-guide-title" className="archival-section-h2">What looks unclear?</h2>
        <div className="quality-guide-grid">
          <section>
            <h3>The whole photo looks faded</h3>
            <p>Look at the background, clothing and shadows. If they all look washed out, try Old Photo Restoration. It can improve fading and some visible damage across the frame.</p>
          </section>
          <section>
            <h3>Only the face looks soft</h3>
            <p>If the surroundings look clear but the eyes or mouth of a recognizable face look soft, try Face Enhancer. It focuses on facial features rather than damage across the picture.</p>
          </section>
        </div>
        <p>If both problems are visible, start with the one that matters most to you. You can switch tools before uploading without choosing the photo again.</p>
      </section>
      <section className="archival-section quality-care" aria-labelledby="quality-care-title">
        <h2 id="quality-care-title" className="archival-section-h2">Before you upload</h2>
        <p>Have both the original photo and a compressed copy from a message? Open them side by side at 100% zoom. If the copy was resized, match the displayed width of both photos before comparing the same areas.</p>
        <p>Look at the eyes and individual strands of hair. Then check small text and background edges for blurred letters, square blocks or speckles. If these appear only in the compressed copy, start with the clearer original. You may not need to enhance it at all.</p>
        <p>If the clearer file still needs work, <a href="#restore-photo">choose it in the photo workspace</a> and select the tool that fits the problem. Neither tool can reliably recover the exact details lost to compression.</p>
        <p>Choosing a photo and switching tools do not upload it. If you sign in through the photo picker, an encrypted copy is saved in this browser for up to 10 minutes to bring your selection back.</p>
        <p>After sign-in, “Upload and review details” sends your photo to prepare the review. Check the tool, dimensions and allowance before confirming restoration. Photo access expires 24 hours after upload, so save your result promptly. Physical deletion may take longer. Read the <a href="/privacy/">Privacy Policy</a>.</p>
        <h2 className="archival-section-h2">Compare before you save</h2>
        <p>Check the same areas in both pictures. Do the eyes and expression still look familiar? Have colors or textures changed? AI can create plausible details but cannot establish what was missing from the original. Keep the original and save the enhanced version separately.</p>
      </section>
    </div>
  </article>;
}

export { PhotoQualityEnhancerPage as PhotoQualityEnhancer };
export default PhotoQualityEnhancerPage;
