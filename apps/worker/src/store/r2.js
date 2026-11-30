export const DOWNLOAD_GRANT_TTL_SECONDS = 900;

// Local-only durable bucket used by the private acceptance probes. It mirrors
// the small R2 binding surface consumed by the worker while keeping bytes and
// metadata on disk, so a closed/reopened process observes the same objects.
// Production Cloudflare runtimes continue to use the native R2 binding.
export class FileObjectBucket {
  constructor(root) {
    if (typeof root !== 'string' || !root) throw new TypeError('object bucket root is required');
    this.root = root;
  }
  pathFor(key) {
    if (typeof key !== 'string' || !key || key.startsWith('/') || key.split('/').some((part) => !part || part === '.' || part === '..')) throw new TypeError('invalid object key');
    return `${this.root}/${key}`;
  }
  async put(key, body, options = {}) {
    const { mkdir, writeFile } = await import('node:fs/promises');
    const path = this.pathFor(key); const metadataPath = `${path}.metadata`;
    await mkdir(path.slice(0, path.lastIndexOf('/')), { recursive: true });
    const bytes = body instanceof Uint8Array ? body : new Uint8Array(body instanceof ArrayBuffer ? body : body || []);
    await writeFile(path, bytes);
    await writeFile(metadataPath, JSON.stringify({ httpMetadata: options.httpMetadata || {}, customMetadata: options.customMetadata || {} }));
  }
  async get(key) {
    const { readFile } = await import('node:fs/promises');
    try {
      const bytes = await readFile(this.pathFor(key)); let metadata = {};
      try { metadata = JSON.parse(await readFile(`${this.pathFor(key)}.metadata`, 'utf8')); } catch { /* metadata is optional */ }
      return { async arrayBuffer() { return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength); }, ...metadata };
    } catch (error) { if (error.code === 'ENOENT') return null; throw error; }
  }
  async head(key) {
    const object = await this.get(key); return object ? { ...object, size: (await object.arrayBuffer()).byteLength } : null;
  }
  async delete(keys) {
    const { unlink } = await import('node:fs/promises');
    for (const key of (Array.isArray(keys) ? keys : [keys])) {
      try { await unlink(this.pathFor(key)); } catch (error) { if (error.code !== 'ENOENT') throw error; }
      try { await unlink(`${this.pathFor(key)}.metadata`); } catch (error) { if (error.code !== 'ENOENT') throw error; }
    }
  }
}

function bucketFor(store, key) { return key.startsWith('fpr_output/') || key.startsWith('result/') ? store.output : store.input; }
function keyFor(kind, jobId, ext = 'bin') { return kind === 'input' ? `fpr_input/${jobId}.${ext}` : `fpr_output/result_${jobId}.${ext}`; }

export class R2PrivateStore {
  constructor({ input, output, signer, now = () => Date.now() } = {}) {
    if (!input || !output) throw new TypeError('private R2 input and output bindings are required');
    this.input = input; this.output = output; this.signer = signer; this.now = now;
  }
  async putInput(jobId, owner, body, contentType, ext = contentType.split('/')[1] || 'bin') {
    const key = keyFor('input', jobId, ext);
    await this.input.put(key, body, { httpMetadata: { contentType }, customMetadata: { owner, kind: 'input', job_id: jobId } });
    return key;
  }
  async putNormalized(quoteId, owner, body) {
    const key = `normalized/${quoteId}.png`;
    await this.input.put(key, body, { httpMetadata: { contentType: 'image/png' }, customMetadata: { owner, kind: 'normalized_input', quote_id: quoteId } });
    return key;
  }
  async putResult(jobId, owner, body, contentType, ext = contentType.split('/')[1] || 'bin') {
    const key = keyFor('result', jobId, ext);
    await this.output.put(key, body, { httpMetadata: { contentType }, customMetadata: { owner, kind: 'result', job_id: jobId } });
    return key;
  }
  async headOwned(key, owner) {
    const object = await bucketFor(this, key).head(key);
    if (!object) return null;
    const metadata = object.customMetadata || object.options?.customMetadata || object.httpMetadata?.customMetadata || {};
    if (metadata.owner !== owner) throw new Error('ownership check failed');
    return object;
  }
  async createDownloadGrant(keyOrJobId, owner) {
    const key = keyOrJobId.includes('/') ? keyOrJobId : `fpr_output/result_${keyOrJobId}.png`;
    const object = await this.headOwned(key, owner);
    if (!object) throw new Error('asset not found');
    if (!this.signer || typeof this.signer.sign !== 'function') return { asset_id: key, url: null, expires_at: this.now() + DOWNLOAD_GRANT_TTL_SECONDS * 1000, debit_outcome: 'zero', error_code: 'DOWNLOAD_SIGNER_UNAVAILABLE' };
    const expiresAt = this.now() + DOWNLOAD_GRANT_TTL_SECONDS * 1000;
    const signed = await this.signer.sign({ key, owner, purpose: 'browser-output', ttl: DOWNLOAD_GRANT_TTL_SECONDS });
    if (!signed || typeof signed.url !== 'string' || signed.ttl && signed.ttl > DOWNLOAD_GRANT_TTL_SECONDS) throw new Error('download signer unavailable');
    const signedExpiresAt = Number(signed.expiresAt);
    const advertisedExpiresAt = Number.isFinite(signedExpiresAt) ? Math.min(expiresAt, signedExpiresAt) : expiresAt;
    return { asset_id: key, url: signed.url, expires_at: advertisedExpiresAt, debit_outcome: 'zero' };
  }
  async deleteObject(key) { return bucketFor(this, key).delete(key); }
  async deleteJob(jobOrId) {
    if (jobOrId && typeof jobOrId === 'object') {
      // A deletion tombstone can race with output upload: D1 clears the output
      // pointer to prevent grants, while a worker may still finish an already
      // started R2 write. R12 result keys are deterministic, so remove every
      // permitted result extension even when the pointer was never persisted.
      const keys = new Set([jobOrId.input_object_key, jobOrId.output_object_key, jobOrId.retention_input_object_key, jobOrId.retention_output_object_key].filter(Boolean));
      if (jobOrId.catalog_version === 'r12_20260911' && jobOrId.spec_version === 'r12_pixels_v1' && typeof jobOrId.job_id === 'string') {
        for (const ext of ['jpg', 'jpeg', 'png', 'webp']) keys.add(`fpr_output/result_${jobOrId.job_id}.${ext}`);
      }
      for (const key of keys) await this.deleteObject(key);
      return;
    }
    const jobId = jobOrId;
    const keys = [`fpr_input/${jobId}.jpg`, `fpr_input/${jobId}.jpeg`, `fpr_input/${jobId}.png`, `fpr_input/${jobId}.webp`, `fpr_output/result_${jobId}.jpg`, `fpr_output/result_${jobId}.jpeg`, `fpr_output/result_${jobId}.png`, `fpr_output/result_${jobId}.webp`, `fpr_output/thumb_${jobId}.webp`];
    await Promise.all([this.input.delete(keys.filter((key) => key.startsWith('fpr_input/'))), this.output.delete(keys.filter((key) => key.startsWith('fpr_output/')))]);
  }
}
