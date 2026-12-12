import * as React from 'react';
import { PRODUCT_FACTS } from '@/lib/product-facts';

// The guide route supplies the page heading; this component supplies the body.
export function HowToRestoreOldPhotosGuide() {
  return (
    <>
      <section className="growth-copy" aria-labelledby="restore-photo-steps">
        <h2 id="restore-photo-steps">How to restore a photo in six steps</h2>
        <ol>
          <li><strong>Protect the original.</strong> Don’t peel a print off an album page or force a curled or brittle photo flat. Leave it in place if moving it could cause damage.</li>
          <li><strong>Make a clean digital copy.</strong> Use a flatbed scanner for a stable, loose print. If you use a phone, hold it parallel to the print in even, indirect light, turn off the flash, and check for glare. Capture the whole print and save an untouched master. See <a href="/guides/how-to-scan-old-photos/">how to scan old photos and save a master copy</a>.</li>
          <li><strong>Identify the damage.</strong> Check whether the problem is fading, a color cast, scratches, or blur. If glare or uneven focus appears only in the digital copy, capture it again before editing.</li>
          <li><strong>Make the smallest correction that helps.</strong> Edit a duplicate. Start with a modest brightness or contrast adjustment for fading, or spot-heal a few dust marks. Change one thing at a time so you can see what helped.</li>
          <li><strong>Compare with the untouched source.</strong> Look at both versions at the same size, then zoom in. If faces, lettering, or important textures look less faithful, dial back the edit or start again from the master.</li>
          <li><strong>Export a separate copy.</strong> Keep the master and export the edit under a new name, such as <code>family-1978-restored.jpg</code>. Label AI-assisted versions so they aren’t mistaken for the original, and back up both files.</li>
        </ol>
      </section>

      <section className="growth-copy" aria-labelledby="faded-photo-restoration">
        <h2 id="faded-photo-restoration">Old photo restoration: how to restore faded photos</h2>
        <p>If a print looks washed out, start with Levels or a contrast control. Move the black and white points inward a little at a time, stopping before shadow detail disappears or bright areas lose texture. Adjust the midtones next if faces still look too dark or too pale.</p>
        <p>If a color print has a cast, try a small white-balance adjustment. Use a gray or white area as a reference only if you know it was neutral. Keep deliberate sepia or black-and-white tones if they’re part of the original. Color correction can make surviving colors easier to see, but it can’t tell you the exact shade of a dress that has faded away.</p>
      </section>

      <section className="growth-copy" aria-labelledby="manual-or-ai-restoration">
        <h2 id="manual-or-ai-restoration">Photo restoration: when to edit by hand and when to use AI</h2>
        <p>Edit by hand when the fix is specific: straighten a tilted scan, correct a color cast, or remove an isolated scratch from a plain background. A small local edit leaves the rest of the image alone. Near eyes, handwriting, and patterned fabric, leave a mark visible if removing it would mean guessing what’s underneath.</p>
        <p>If you want to restore old photos with AI, use a working copy and choose the tool for the problem. See the <a href="/restore-old-family-photos/">whole-photo restoration advice for family pictures</a> if fading or damage affects much of the frame. If the rest of the picture looks good but a recognizable face is soft, see <a href="/restore-blurry-face-photo/">what face enhancement can do for a blurry portrait</a>.</p>
        <p>AI can make a photo look clearer by filling in plausible details. It can’t verify missing features, unreadable text, or what was behind a tear. For a fragile or irreplaceable print, consult a photo conservator before trying to repair the physical original.</p>
      </section>

      <section className="growth-copy" aria-labelledby="free-online-restoration">
        <h2 id="free-online-restoration">Can you restore old photos online for free?</h2>
        <p>Before uploading, check whether the free option includes a downloadable result or just a preview. Look for watermarks, output size limits, and sign-in or payment requirements. Read how the service stores, uses, and deletes uploads. If you don’t have permission to share the photo or aren’t comfortable with the policy, edit it locally instead.</p>
        <p>On the <a href="/">RestorePhoto homepage for whole-photo restoration</a>: {PRODUCT_FACTS.freeLogin} {PRODUCT_FACTS.freeCycle}</p>
      </section>

      <section className="growth-copy" aria-labelledby="review-restored-photos">
        <h2 id="review-restored-photos">How to review old photos you’ve restored</h2>
        <p>Compare the full frame first: does the lighting still look natural, and can you see texture in both dark clothing and bright areas? Then zoom in on each face in a group photo. Check the direction of the eyes, the shape of the mouth, and the expression. Look for altered lettering, doubled edges, or repeating patterns where a scratch used to be.</p>
        <p>Choose the version that looks most like the source, not necessarily the sharpest one. A faint scratch is often worth keeping if removing it changes a familiar face. If the result looks less faithful, try a gentler edit from the master rather than running the restored image through AI again.</p>
      </section>
    </>
  );
}
