import * as React from 'react';

/** Shared by the scanning guide and local tool; does not change editor limits. */
export function ScanWorkingCopyGuidance({localTool=false}:{localTool?:boolean}){return <div data-scan-working-copy>
 <p>Before opening a copy in the local crop/rotate tool, check all three input limits: JPG, PNG, or WebP, up to 20 MB, 12 megapixels (width × height), and 8,192 pixels per side. These limits apply before cropping, not just to the exported crop. A smaller file in MB can still exceed the pixel limits. These browser-editing limits are separate from AI processing limits.</p>
 <p>For example, a 6 × 4 inch print scanned at 1,200 dpi produces 7,200 × 4,800 pixels (34.56 megapixels), too large for this local tool even if the file is under 20 MB. Keep the high-resolution master unchanged. In your scanner software or another local image editor, export a separate, proportionally resized JPG or PNG working copy at 3,600 × 2,400 pixels (8.64 megapixels), and check the exported file size is no more than 20 MB. Then open that copy in the local crop/rotate tool. This tool does not resize an oversized input to make it fit; lowering JPEG quality alone does not reduce pixel dimensions.</p>
 {!localTool&&<p>Keep your original scan unedited and work on a separate copy. If the whole photo has faded, choose Old Photo Restoration. If only a face is blurry and you can still recognize it, choose Face Enhancer. See the <a href="/guides/restorephoto/">RestorePhoto quick-start guide</a> for step-by-step instructions.</p>}
</div>;}
