import * as React from 'react';

export function HowToUnblurPhoto() {
  return (
    <article className="growth-page how-to-unblur-photo">
      <header className="growth-hero">
        <nav aria-label="Breadcrumb">
          <a href="/">Home</a><span aria-hidden="true"> / </span><a href="/guides/">Guides</a>
        </nav>
        <p className="photo-eyebrow">RestorePhoto · Practical photo guide</p>
        <h1>How to Unblur a Photo</h1>
        <p>Keep the original untouched. Choose the sharpest full-resolution file or scan you have and make a working copy. Look closely at the edges to find the cause of the blur. Fix the source problem first, then try a little sharpening on the copy. Compare it with the original at 100% zoom before saving.</p>
        <p>Sharpening increases contrast along existing edges. It can make an outline easier to see, but it cannot bring back detail the camera never captured.</p>
        <nav className="growth-jump" aria-label="Choose the closest visual clue">
          <a href="#motion-blur">Trailing edges</a>
          <a href="#missed-focus">Soft outlines</a>
          <a href="#compression">Blocky patches</a>
          <a href="#scan-quality">Blurry scan</a>
        </nav>
      </header>

      <section className="growth-copy" id="motion-blur" aria-labelledby="motion-heading">
        <h2 id="motion-heading">Trailing or doubled edges: motion blur</h2>
        <p>Look at a bright point or a straight edge. A short streak or a second outline in the same direction across the frame suggests camera shake. If only a moving hand or face has a trail while the background stays sharp, the subject likely moved.</p>
        <ol>
          <li><strong>Find a steadier frame.</strong> Check nearby shots or the rest of a burst. If you can retake the photo, brace the camera. For a moving subject, use more light and a faster shutter speed.</li>
          <li><strong>Try a small adjustment.</strong> If your editor has a motion blur correction control, match its direction to the streak and start with a short distance. Toggle the correction off and on while watching one edge.</li>
          <li><strong>Stop if the trail splits into distinct outlines.</strong> Stronger sharpening can emphasize both edges. Where movement has smeared several features together, it may be impossible to tell their original shapes apart.</li>
        </ol>
      </section>

      <section className="growth-copy" id="missed-focus" aria-labelledby="focus-heading">
        <h2 id="focus-heading">Soft outlines without streaks: missed focus</h2>
        <p>Compare the subject with objects in front of and behind it. If the background is crisp but the subject looks evenly soft in every direction, the camera may have focused at the wrong distance.</p>
        <ol>
          <li><strong>Check another shot first.</strong> Look for one where the subject is in focus. If you can retake it, tap the subject on your screen to set focus and check the result before moving on.</li>
          <li><strong>Sharpen only what needs it.</strong> In a photo editor, select the soft area if possible. Start with a small sharpening radius and raise the amount slowly while watching an outline you can already see.</li>
          <li><strong>Stop when edges look hard but fine detail is still missing.</strong> A stronger setting may outline a patch of hair without revealing individual strands that were never in focus.</li>
        </ol>
        <p>If the face is still recognizable and the rest of the portrait looks clear, you can <a href="/restore-blurry-face-photo/">try Face Enhancer for a blurry portrait</a>. Compare the eyes, mouth and expression with the original. Newly generated features may differ from the person’s actual appearance.</p>
      </section>

      <section className="growth-copy" id="compression" aria-labelledby="compression-heading">
        <h2 id="compression-heading">Square blocks and speckled edges: compression</h2>
        <p>Look for small squares in smooth areas such as sky or skin, scattered dots around lettering, or patches where fine texture has turned flat. These clues are common in photos saved repeatedly or shared through messaging apps.</p>
        <ol>
          <li><strong>Get the original file.</strong> Check the camera roll or a backup, or ask the sender for the full-resolution file rather than a screenshot or chat preview.</li>
          <li><strong>Reduce the blocks before sharpening.</strong> If this is the only copy, try a low JPEG artifact reduction setting in your editor. Check the texture, then sharpen remaining edges lightly only if they still look soft.</li>
          <li><strong>Stop if skin looks waxy or the grid becomes clearer.</strong> Smoothing can erase surviving texture, and sharpening can make block boundaries stand out. Enlarging the file will not restore discarded detail.</li>
        </ol>
      </section>

      <section className="growth-copy" id="scan-quality" aria-labelledby="scan-heading">
        <h2 id="scan-heading">A clear print but a blurry copy: scanning problems</h2>
        <p>Compare a small detail on the paper print with the same spot in the digital copy. A soft corner, a hazy strip or a reflection that appears only in the copy points to a capture problem.</p>
        <ol>
          <li><strong>Make a better copy first.</strong> For a small, intact loose print, clean the scanner glass as directed by the manufacturer and try a flatbed scan at 600 dpi. Never force a fragile print flat. For a phone copy, keep the camera parallel to the print and use even, indirect light without flash.</li>
          <li><strong>Check the center and all four corners.</strong> Save the clearest capture as an untouched master. If the copy still looks slightly flat, adjust contrast gently on a duplicate before deciding whether to sharpen it.</li>
          <li><strong>Stop if the same detail is missing on paper.</strong> A higher scan resolution can record more of what is on the print, but it cannot correct blur in the original photograph.</li>
        </ol>
        <p>For fragile albums and other print sizes, see <a href="/guides/how-to-scan-old-photos/">how to scan old photos safely</a>.</p>
      </section>

      <section className="growth-copy" aria-labelledby="unblur-compare-heading">
        <h2 id="unblur-compare-heading">Compare at the original size before saving</h2>
        <ol>
          <li><strong>Match the scale.</strong> Keep the original pixel dimensions while editing. Open both versions at 100% zoom and compare the same area. If the edited file was resized, match its displayed width to the original before judging sharpness.</li>
          <li><strong>Look for oversharpening.</strong> Check a dark edge against a light background for bright or dark halos. Look for exaggerated grain, jagged lines and doubled contours. Reduce the sharpening amount if these appear.</li>
          <li><strong>Check for distorted details.</strong> Switch between versions and inspect lettering, fabric patterns and facial features. If shapes have changed or details appear only in the edit, don’t assume they were present in the original.</li>
          <li><strong>View the whole photo.</strong> If it looks clearer at the size you plan to use without distracting artifacts, save the edited copy under a new filename. Otherwise, keep the original and start again from a fresh copy.</li>
        </ol>
      </section>
    </article>
  );
}

export default HowToUnblurPhoto;
