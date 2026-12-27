import * as React from 'react';
import { RESTORE_PHOTO_GUIDE_HEADING } from '@/lib/page-meta';
import { PRODUCT_FACTS } from '@/lib/product-facts';

export function OldPhotoRestorationGuide() {
  return (
    <>
      <section className="growth-copy" aria-labelledby="old-photo-answer">
        <h2 id="old-photo-answer">Quick answer</h2>
        <p>Here’s how to scan and restore old photos without risking the original:</p>
        <ol>
          <li><strong>Keep the original.</strong> Put the print back in safe storage after scanning or photographing it, and keep an untouched digital master.</li>
          <li><strong>Check the copy.</strong> Look for glare, blur, or clipped edges before uploading a separate working copy.</li>
          <li><strong>Restore and compare.</strong> Choose a repair that matches the problem, then compare the result with the untouched copy before deciding whether to save it.</li>
        </ol>
      </section>
      <section className="growth-copy" aria-labelledby="old-photo-prepare">
        <h2 id="old-photo-prepare">1. Protect and digitize the original</h2>
        <p>The safest way to restore old photos is to work on a digital copy, not the paper. Use a flatbed scanner for a loose, stable print. If a photo is stuck in an album, don’t peel it off or press the binding flat. If the page can be supported safely, photograph it from directly above in even, indirect light without flash. Keep the entire print in frame and put the original back in safe storage. See the <a href="/guides/how-to-scan-old-photos/">guide to scanning old photos</a> for more preparation tips.</p>
        <p>Before uploading, open the digital copy and check for glare from lights or windows. Zoom in to make sure faces and fine details look sharp, then check all four edges for accidental cropping. If glare hides details, the copy is blurry, or part of the print is cut off, scan or photograph it again.</p>
        <p>Suppose a bright spot hides the pattern on someone’s shirt. Keep the camera and the paper print fixed in place, turn off the flash, and take the first photo. Change only the direction of the indirect light and take a second photo of the same print. Compare the same part of the shirt in both shots.</p>
        <p>If the bright spot moves or the pattern reappears, glare is likely. Adjust the lighting and retake the photo before trying to repair it. A spot that stays in place doesn’t necessarily mean the print is damaged. Choose a sharp copy with no glare obscuring the details before opening the restoration tool below. Restoration can’t guarantee recovery of details hidden by glare.</p>
        <p>If the new copy still looks soft, see <a href="/how-to-unblur-a-photo">how to unblur a photo</a> to tell a scanning problem from motion blur, missed focus or compression before you sharpen it.</p>
      </section>
      <section className="growth-copy" aria-labelledby="old-photo-copy">
        <h2 id="old-photo-copy">2. Make a separate working copy</h2>
        <p>Save the best scan or capture as an untouched master and back it up. Make a separate working copy in JPG, PNG, or WebP. If the working copy is larger than 20 MB, save a smaller copy for upload without changing the master. If you need to crop a scanner border or rotate the image, edit only the working copy. Keep the master at its original resolution so you can compare the result or start over later.</p>
      </section>
      <section className="growth-copy" aria-labelledby="old-photo-modes">
        <h2 id="old-photo-modes">3. Choose a repair that matches the problem</h2>
        <p>Not sure whether the whole photo needs attention or just a face? Open the <a href="/photo-quality-enhancer">Photo Quality Enhancer</a> to preview your working copy and choose between the two tools.</p>
        <ul>
          <li><strong>Face Enhancer:</strong> Try this when a recognizable face is soft or blurry but the rest of the picture is in good shape. Use the <a href="/restore-blurry-face-photo/">blurry-face guide</a> to see what to check in the result.</li>
          <li><strong>Old Photo Restoration:</strong> Choose this when the whole photo has faded or when scratches or creases affect more than just the face. For a group portrait, the <a href="/restore-old-family-photos/">family photo guide</a> explains how to review each person separately.</li>
        </ul>
        <p>AI can make an old photo look clearer, but it cannot recover authentic details that are already lost. A sharper eye, a fabric pattern, or a filled-in patch may be generated and may differ from what was actually there.</p>
      </section>
      <section className="growth-copy" aria-labelledby="old-photo-review">
        <h2 id="old-photo-review">4. Restore one photo, compare it, and save it separately</h2>
        <p>Open the tool, choose your repair mode, and select your working copy. Selecting a file does not start processing. Follow the prompts and confirm when you’re ready, then open the result when it’s ready.</p>
        <p><a className="growth-cta" data-primary-action="upload" data-analytics-cta="hero" data-analytics-destination="generator" href="/#restore-photo">Open the upload tool and restore one photo</a></p>
        <p>Compare the result with your untouched digital master at the same zoom. Look at facial features such as the eyes and mouth, then check clothing patterns and background edges for changes. Decide whether to keep the result only after making that comparison. If it looks right to you, select <strong>Download result</strong> and save it under a new filename. Either way, keep the untouched master.</p>
      </section>
    </>
  );
}

export function RestorePhotoGuide() {
  return (
    <article className="growth-page">
      <header className="growth-hero">
        <p className="photo-eyebrow">RestorePhoto quick start</p>
        <h1>{RESTORE_PHOTO_GUIDE_HEADING}</h1>
        <nav className="growth-jump" aria-label="Restoration tools">
          <a href="/">Old Photo Restoration</a>
          <a href="/restore-blurry-face-photo/#restore-photo">Face Enhancer</a>
          <a href="/photo-quality-enhancer">Photo Quality Enhancer</a>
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
