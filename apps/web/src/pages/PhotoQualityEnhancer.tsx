import * as React from 'react';
import { ToolWorkspace } from '@/components/ToolWorkspace';
import { PRODUCT_FACTS } from '@/lib/product-facts';

export function PhotoQualityEnhancerPage() {
  return (
    <article className="growth-page quality-enhancer">
      <header className="quality-heading">
        <h1>Photo Quality Enhancer</h1>
        <p>Preview your photo, then choose whether to improve the whole picture or bring a recognizable face into clearer focus.</p>
      </header>
      <ToolWorkspace qualityEnhancer />
      <section className="quality-information" aria-labelledby="quality-review-title">
        <div>
          <h2 id="quality-review-title">What to check in the result</h2>
          <p>Compare the background, clothing and faces with your original. Look closely at the eyes and expression, not just the sharpness.</p>
          <p>AI can change colors, textures and facial features. It cannot establish what missing details originally looked like. Severe blur or a very small face may leave too little information for a useful result.</p>
          <p>Keep your original and download the enhanced version as a separate copy. <a href="/examples/">See before-and-after examples</a>.</p>
        </div>
        <div>
          <h2>When is my photo uploaded?</h2>
          <p>Choosing a file and switching tools do not upload your photo. If you sign in through the photo picker, an encrypted copy is saved in this browser for up to 10 minutes to bring your selection back.</p>
          <p>After sign-in, <strong>Upload and review details</strong> sends the photo for preparation. Review the size and allowance before confirming restoration.</p>
          <p>Photo access expires 24 hours after upload. Results may be available for less time, and physical deletion may take longer. Read the <a href="/privacy/">Privacy Policy</a> for details about photo handling and processing providers.</p>
        </div>
      </section>
      <section className="quality-limits" aria-labelledby="quality-limits-title">
        <h2 id="quality-limits-title">Start with a clear working copy</h2>
        <p>{PRODUCT_FACTS.upload}. For the browser preview, use a still image up to 12 megapixels and 8,192 pixels per side.</p>
        <p>{PRODUCT_FACTS.freeSize}</p>
        <p>For a paper print, <a href="/guides/how-to-scan-old-photos/">make a good scan</a> first. For a soft portrait, see <a href="/restore-blurry-face-photo/">what to look for in a blurry face</a>.</p>
      </section>
    </article>
  );
}

export { PhotoQualityEnhancerPage as PhotoQualityEnhancer };
export default PhotoQualityEnhancerPage;
