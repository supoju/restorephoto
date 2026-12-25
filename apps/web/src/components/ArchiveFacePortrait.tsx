import * as React from 'react';
import { PhotoComparison } from '@/components/PhotoComparison';
import { UploadTool, type FaceExampleHandle } from '@/components/UploadTool';
import { canvasBlob, clampRect, cropDimensions, imageHeaderDimensions, type Rect } from '@/lib/local-photo-editor';
import { validateUpload } from '@/lib/upload-validation';
import archiveManifest from '../../public/assets/examples/archive-face-portrait/manifest.json';
import { RESTORATION_EXAMPLES, EXAMPLE_NOTES } from '@/lib/restoration-examples';

/** Populated only by the reviewed archive import. No default or remote image. */
export interface ArchiveFacePortraitData {
  id: string;
  title: string;
  attribution: string;
  sourceUrl: string;
  rightsUrl: string;
  rightsLabel: string;
  publicDomain: true;
  editingAndDisplayVerified: true;
  restorationType: 'face';
  sameInputVerified: true;
  observationsVerified: true;
  before: ArchivePortraitAsset;
  after: ArchivePortraitAsset;
  eyes: string;
  mouthCorners: string;
}

export interface ArchivePortraitAsset {
  src: string;
  sha256: string;
  width: number;
  height: number;
  alt: string;
}

const text = (value: unknown): value is string => typeof value === 'string' && value.trim().length > 0;
function sourceLink(value: unknown) {
  if (!text(value)) return false;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password;
  } catch { return false; }
}
function assetValid(asset: ArchivePortraitAsset | undefined): asset is ArchivePortraitAsset {
  return !!asset && text(asset.src) && /^\/assets\/(?:[a-zA-Z0-9_-]+\/)*[a-zA-Z0-9_][a-zA-Z0-9_.-]*\.(?:jpe?g|png|webp)$/i.test(asset.src) &&
    text(asset.sha256) && /^[a-f0-9]{64}$/i.test(asset.sha256) && text(asset.alt) &&
    Number.isSafeInteger(asset.width) && Number.isSafeInteger(asset.height) &&
    asset.width > 0 && asset.height > 0 && asset.width <= 8192 && asset.height <= 8192 && asset.width * asset.height <= 12000000;
}
export function isVerifiedArchivePortrait(data: ArchiveFacePortraitData | null | undefined): data is ArchiveFacePortraitData {
  return !!data && data.publicDomain === true && data.editingAndDisplayVerified === true &&
    data.restorationType === 'face' && data.sameInputVerified === true && data.observationsVerified === true &&
    [data.id, data.title, data.attribution, data.rightsLabel, data.eyes, data.mouthCorners].every(text) &&
    sourceLink(data.sourceUrl) && sourceLink(data.rightsUrl) && assetValid(data.before) && assetValid(data.after) &&
    data.before.src !== data.after.src && data.before.sha256.toLowerCase() !== data.after.sha256.toLowerCase() &&
    data.before.width * data.after.height === data.after.width * data.before.height;
}

// The importer publishes only the safe image pair, credit and catalog URL.
// Public JSON cannot authorize publication or supply editorial observations.
// Keep receipt contents, account identifiers and private provenance out of both bundles.
interface ArchiveRelease {
  portrait: ArchiveFacePortraitData;
  institution: string;
  catalogId: string;
  publicDomainBasis: string;
  editingBasis: string;
  displayBasis: string;
  archiveEvidenceSha256: string;
  faceReceiptSha256: string;
  zeroCostReceiptSha256: string;
  actualFaceRunVerified: true;
  zeroCostVerified: true;
  observations: {
    beforeSha256: string;
    afterSha256: string;
    eyes: string;
    mouthCorners: string;
  };
  approval: {
    path: '/restore-blurry-face-photo/';
    beforeSha256: string;
    afterSha256: string;
    mobile320x568EvidenceSha256: string;
    desktopEvidenceSha256: string;
    publicationAuthorized: true;
  };
}

// Shipsite may pin a reviewed public release record here only after checking the
// importer evidence, both browser reports and explicit publication authorization.
// Neither a manifest update nor a URL/runtime flag can opt the page in.
const reviewedRelease: ArchiveRelease | null = null;
const digestValid = (value: unknown): value is string => text(value) && /^[a-f0-9]{64}$/.test(value) && !/^([a-f0-9])\1{63}$/.test(value);
const reviewedText = (value: unknown): value is string => text(value) && value === value.trim() &&
  !/^(?:unknown|unverified|pending|tbd|todo|none|null|n\/a|placeholder)$/i.test(value);

export function matchesArchiveManifest(manifest: unknown, portrait: ArchiveFacePortraitData): boolean {
  if (!manifest || typeof manifest !== 'object' || Array.isArray(manifest) || !isVerifiedArchivePortrait(portrait)) return false;
  const m = manifest as Record<string, unknown>;
  const keys = ['schemaVersion', 'available', 'width', 'height', 'sourceUrl', 'attribution', 'before', 'beforeSha256', 'after', 'afterSha256'];
  if (Object.keys(m).length !== keys.length || !keys.every(key => Object.prototype.hasOwnProperty.call(m, key)) ||
      m.schemaVersion !== 1 || m.available !== true || m.sourceUrl !== portrait.sourceUrl || m.attribution !== portrait.attribution ||
      m.width !== portrait.before.width || m.height !== portrait.before.height || portrait.before.width < 32 || portrait.before.height < 32) return false;
  const scale = portrait.after.width / portrait.before.width;
  if ((scale !== 1 && scale !== 2) || portrait.after.height !== portrait.before.height * scale) return false;
  return (['before', 'after'] as const).every(side => {
    const asset = portrait[side];
    return digestValid(asset.sha256) && m[`${side}Sha256`] === asset.sha256 && m[side] === asset.src &&
      asset.src === `/assets/examples/archive-face-portrait/${side}-${asset.sha256}.png`;
  });
}

function resolveRelease(manifest: unknown, release: ArchiveRelease | null): ArchiveFacePortraitData | null {
  if (!release || !matchesArchiveManifest(manifest, release.portrait)) return null;
  const { portrait, observations, approval } = release;
  if (!observations || !approval || release.actualFaceRunVerified !== true || release.zeroCostVerified !== true ||
      approval.publicationAuthorized !== true || approval.path !== '/restore-blurry-face-photo/' ||
      ![release.institution, release.catalogId, release.publicDomainBasis, release.editingBasis, release.displayBasis,
        portrait.title, portrait.attribution, portrait.rightsLabel, portrait.before.alt, portrait.after.alt,
        observations.eyes, observations.mouthCorners].every(reviewedText)) return null;
  const evidence = [release.archiveEvidenceSha256, release.faceReceiptSha256, release.zeroCostReceiptSha256,
    approval.mobile320x568EvidenceSha256, approval.desktopEvidenceSha256];
  if (!evidence.every(digestValid) || new Set(evidence).size !== evidence.length ||
      observations.beforeSha256 !== portrait.before.sha256 || observations.afterSha256 !== portrait.after.sha256 ||
      approval.beforeSha256 !== portrait.before.sha256 || approval.afterSha256 !== portrait.after.sha256 ||
      observations.eyes !== portrait.eyes || observations.mouthCorners !== portrait.mouthCorners ||
      observations.eyes === observations.mouthCorners) return null;
  return portrait;
}

export function releasedArchivePortrait(): ArchiveFacePortraitData | null {
  return resolveRelease(archiveManifest, reviewedRelease);
}

async function readAsset(asset: ArchivePortraitAsset, signal: AbortSignal): Promise<File> {
  const response = await fetch(asset.src, { method: 'GET', mode: 'same-origin', credentials: 'omit', redirect: 'error', signal });
  if (!response.ok || response.redirected) throw new Error('Asset unavailable');
  const blob = await response.blob();
  const file = new File([blob], asset.src.slice(asset.src.lastIndexOf('/') + 1), { type: blob.type });
  if (!validateUpload(file).ok) throw new Error('Invalid image');
  const bytes = await file.arrayBuffer();
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
  const hash = Array.from(digest, byte => byte.toString(16).padStart(2, '0')).join('');
  if (signal.aborted || hash !== asset.sha256.toLowerCase()) throw new Error('Asset mismatch');
  await imageHeaderDimensions(file);
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    if (signal.aborted || image.naturalWidth !== asset.width || image.naturalHeight !== asset.height) throw new Error('Image dimensions changed');
  } finally { URL.revokeObjectURL(url); }
  return file;
}

type Pair = { original: File; before: string; after: string };

/** This workspace owns exactly one ordinary inline face uploader. */
export function ArchiveFacePortrait({ data }: { data?: ArchiveFacePortraitData | null }) {
  if (!isVerifiedArchivePortrait(data)) return null;
  return <VerifiedPortrait key={`${data.id}:${data.before.sha256}:${data.after.sha256}:${data.before.src}:${data.after.src}:${data.before.width}:${data.before.height}:${data.after.width}:${data.after.height}`} data={data} />;
}

function VerifiedPortrait({ data }: { data: ArchiveFacePortraitData }) {
  const tool = React.useRef<FaceExampleHandle>(null);
  const [pair, setPair] = React.useState<Pair | null>(null);
  const [unavailable, setUnavailable] = React.useState(false);
  const [notice, setNotice] = React.useState('');
  const titleId = React.useId();
  const detailsId = React.useId();
  const { before, after } = data;
  React.useEffect(() => {
    const controller = new AbortController();
    const urls: string[] = [];
    let active = true;
    const timer = window.setTimeout(() => {
      controller.abort();
      if (active) setUnavailable(true);
    }, 20000);
    void (async () => {
      try {
        const [original, result] = await Promise.all([readAsset(before, controller.signal), readAsset(after, controller.signal)]);
        if (controller.signal.aborted) return;
        urls.push(URL.createObjectURL(original));
        urls.push(URL.createObjectURL(result));
        setPair({ original, before: urls[0], after: urls[1] });
      } catch {
        controller.abort();
        // Keep the current upload mounted even if a published asset is missing or stale.
        if (active) setUnavailable(true);
      } finally { window.clearTimeout(timer); }
    })();
    return () => {
      active = false;
      controller.abort();
      window.clearTimeout(timer);
      urls.forEach(url => URL.revokeObjectURL(url));
    };
  }, [before.src, before.sha256, before.width, before.height, after.src, after.sha256, after.width, after.height]);

  const load = () => {
    if (!pair) return;
    const result = tool.current?.loadOriginal(pair.original);
    if (result === 'loaded' || result === 'selected') {
      setNotice('');
      return;
    }
    setNotice('Your current photo or restoration has not been changed. Clear the selection or finish the current step before loading this portrait.');
  };

  return <div className="archive-face-portrait" style={{ minWidth: 0, maxWidth: '100%', overflowWrap: 'anywhere' }}>
    <section id="restore-photo" className="tool-workspace-input" tabIndex={-1} aria-label="Face photo restorer" style={{ scrollMarginTop: 110, minWidth: 0 }}>
      <UploadTool restorationType="face" faceExampleRef={tool} renderFaceEditor={(file, apply, disabled) =>
        <PortraitEditor key={`${file.name}:${file.lastModified}:${file.size}`} file={file} apply={apply} disabled={disabled} />
      } />
      <p className="tool-workspace-footnote">Choosing a photo does not start processing. Review the details before confirming.</p>
    </section>
    {unavailable && <aside className="tool-workspace-demo" aria-label="Face enhancement example">
      <p className="photo-eyebrow">FACE ENHANCEMENT · BEFORE &amp; AFTER</p>
      <PhotoComparison example={{ ...RESTORATION_EXAMPLES[0], caption: 'Synthetic portrait; actual corresponding face-enhancement output. Not a customer photo.', note: EXAMPLE_NOTES[RESTORATION_EXAMPLES[0].id] }} />
      <p className="tool-workspace-footnote">Your result may differ.</p>
    </aside>}
    {pair && !unavailable && <>
      <section className="growth-copy" aria-labelledby={titleId} style={{ minWidth: 0, maxWidth: '100%' }}>
        <h2 id={titleId}>A portrait, seen more clearly</h2>
        <button className="growth-cta" type="button" onClick={load} aria-controls="restore-photo">Load the original portrait</button>
        <p>Crop or rotate a copy in the tool above. Loading the portrait does not use your allowance.</p>
        <p role="status" aria-live="polite">{notice}</p>
        <div style={{ width: '100%', maxWidth: 640, minWidth: 0, marginInline: 'auto' }}>
          <PhotoComparison staticPair={{ beforeAlt: before.alt, afterAlt: after.alt }} example={{
            id: data.id, title: data.title, base: '', before: pair.before, after: pair.after,
            width: before.width, height: before.height,
            caption: 'Before shows the original portrait. After shows face enhancement applied to that same photograph.'
          }} />
        </div>
        <p className="archive-portrait-credit">Source: <a href={data.sourceUrl} rel="noopener noreferrer">{data.attribution}</a> · <a href={data.rightsUrl} rel="noopener noreferrer">{data.rightsLabel}</a></p>
      </section>
      <section className="growth-copy" aria-labelledby={detailsId}>
        <h2 id={detailsId}>What changed around the eyes and mouth?</h2>
        <p><strong>Eyes:</strong> {data.eyes}</p>
        <p><strong>Mouth corners:</strong> {data.mouthCorners}</p>
        <p>Clearer detail is not proof of the original expression. <a href="#restore-photo">Try the face photo restorer with a blurry photo where you can still recognize the face.</a></p>
      </section>
    </>}
  </div>;
}

/** Edit a working copy only. The comparison and its original File stay intact. */
function PortraitEditor({ file, apply, disabled }: { file: File; apply: (copy: File) => boolean; disabled: boolean }) {
  const [source, setSource] = React.useState<{ image: HTMLImageElement; width: number; height: number } | null>(null);
  const [rect, setRect] = React.useState<Rect>({ x: 0, y: 0, width: 1, height: 1 });
  const [rotation, setRotation] = React.useState(0);
  const [error, setError] = React.useState('');
  const [busy, setBusy] = React.useState(false);
  const canvas = React.useRef<HTMLCanvasElement>(null);
  const revision = React.useRef(0);
  const exporting = React.useRef(false);
  React.useEffect(() => {
    const current = ++revision.current;
    const image = new Image();
    const url = URL.createObjectURL(file);
    image.src = url;
    setSource(null);
    setError('');
    setBusy(false);
    exporting.current = false;
    void image.decode().then(() => {
      if (revision.current !== current) return;
      const size = { width: image.naturalWidth, height: image.naturalHeight };
      setSource({ image, ...size });
      setRect({ x: 0, y: 0, ...size });
      setRotation(0);
    }).catch(() => { if (revision.current === current) setError('The portrait could not be opened. Clear it and try again.'); });
    return () => { ++revision.current; image.removeAttribute('src'); URL.revokeObjectURL(url); };
  }, [file]);

  const draw = React.useCallback((target: HTMLCanvasElement, preview: boolean) => {
    if (!source) throw new Error('No image');
    const output = cropDimensions(rect, rotation);
    const scale = preview ? Math.min(1, 640 / Math.max(output.width, output.height)) : 1;
    target.width = Math.max(1, Math.round(output.width * scale));
    target.height = Math.max(1, Math.round(output.height * scale));
    const context = target.getContext('2d');
    if (!context) throw new Error('Canvas unavailable');
    context.translate(target.width / 2, target.height / 2);
    context.scale(scale, scale);
    context.rotate(rotation * Math.PI / 180);
    context.drawImage(source.image, rect.x, rect.y, rect.width, rect.height, -rect.width / 2, -rect.height / 2, rect.width, rect.height);
  }, [source, rect, rotation]);
  React.useEffect(() => {
    if (!canvas.current || !source) return;
    try { draw(canvas.current, true); }
    catch { setError('The preview could not be drawn. Your original is unchanged.'); }
  }, [source, draw]);
  const save = async () => {
    if (!source || disabled || exporting.current) return;
    exporting.current = true;
    setBusy(true);
    setError('');
    const current = revision.current;
    const output = document.createElement('canvas');
    try {
      draw(output, false);
      const blob = await canvasBlob(output, 'image/png');
      if (current !== revision.current) return;
      const copy = new File([blob], 'portrait-crop.png', { type: 'image/png' });
      if (!validateUpload(copy).ok || !apply(copy)) setError('The copy could not be selected. Try a smaller crop or clear the photo.');
    } catch {
      if (current === revision.current) setError('The edit could not be saved. Your selected photo is unchanged.');
    } finally {
      output.width = output.height = 1;
      if (current === revision.current) { exporting.current = false; setBusy(false); }
    }
  };
  return <div className="archive-portrait-editor" data-clarity-mask="true" style={{ minWidth: 0, maxWidth: '100%' }}>
    <p role="status">Portrait selected. No enhancement has started. This example can only use an available free restoration after you confirm.</p>
    <canvas ref={canvas} hidden={!source} aria-label="Preview of the portrait working copy" style={{ maxWidth: '100%', maxHeight: 300, height: 'auto', objectFit: 'contain' }} />
    {source && <details>
      <summary style={{ minHeight: 44, cursor: 'pointer' }}>Crop or rotate a copy</summary>
      <fieldset disabled={disabled || busy} style={{ display: 'flex', flexWrap: 'wrap', gap: 8, minWidth: 0, margin: 0, padding: 8 }}>
        <legend>Crop in pixels</legend>
        {(['x', 'y', 'width', 'height'] as const).map(field => <label key={field} style={{ flex: '1 1 90px', minWidth: 0 }}>
          {field === 'x' ? 'Left' : field === 'y' ? 'Top' : field === 'width' ? 'Width' : 'Height'}
          <input type="number" min={field === 'x' || field === 'y' ? 0 : 1} step={1} value={rect[field]} style={{ display: 'block', width: '100%', minHeight: 44 }} onChange={event => setRect(clampRect({ ...rect, [field]: event.currentTarget.valueAsNumber }, source))} />
        </label>)}
        <button type="button" onClick={() => setRotation(value => (value + 90) % 360)}>Rotate 90° clockwise</button>
        <button type="button" onClick={() => { setRect({ x: 0, y: 0, width: source.width, height: source.height }); setRotation(0); setError(''); }}>Reset edits</button>
        <button type="button" onClick={() => void save()}>{busy ? 'Saving copy…' : 'Use edited copy'}</button>
      </fieldset>
    </details>}
    {error && <p role="alert">{error}</p>}
  </div>;
}
