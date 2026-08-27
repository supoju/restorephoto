export const DOWNLOAD_GRANT_TTL_SECONDS = 900;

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
    const signed = await this.signer.sign({ key, owner, expiresAt, ttl: DOWNLOAD_GRANT_TTL_SECONDS });
    if (!signed || typeof signed.url !== 'string' || signed.ttl && signed.ttl > DOWNLOAD_GRANT_TTL_SECONDS) throw new Error('download signer unavailable');
    const signedExpiresAt = Number(signed.expiresAt);
    const advertisedExpiresAt = Number.isFinite(signedExpiresAt) ? Math.min(expiresAt, signedExpiresAt) : expiresAt;
    return { asset_id: key, url: signed.url, expires_at: advertisedExpiresAt, debit_outcome: 'zero' };
  }
  async deleteObject(key) { return bucketFor(this, key).delete(key); }
  async deleteJob(jobOrId) {
    if (jobOrId && typeof jobOrId === 'object') {
      for (const key of [jobOrId.input_object_key, jobOrId.output_object_key].filter(Boolean)) await this.deleteObject(key);
      return;
    }
    const jobId = jobOrId;
    const keys = [`fpr_input/${jobId}.jpg`, `fpr_input/${jobId}.jpeg`, `fpr_input/${jobId}.png`, `fpr_input/${jobId}.webp`, `fpr_output/result_${jobId}.jpg`, `fpr_output/result_${jobId}.jpeg`, `fpr_output/result_${jobId}.png`, `fpr_output/result_${jobId}.webp`, `fpr_output/thumb_${jobId}.webp`];
    await Promise.all([this.input.delete(keys.filter((key) => key.startsWith('fpr_input/'))), this.output.delete(keys.filter((key) => key.startsWith('fpr_output/')))]);
  }
}
