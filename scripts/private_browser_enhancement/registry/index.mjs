// Private experiment only. No network, package imports or model loading on import.
// The caller supplies the repository's candidates.json, never a URL from a visitor.
const own = (object, key) => Object.prototype.hasOwnProperty.call(object ?? {}, key);
const text = value => typeof value === 'string' && value.trim().length > 0;
const digest = value => typeof value === 'string' && /^[a-f0-9]{64}$/.test(value);
const list = value => Array.isArray(value) && value.length > 0;

// A registry edit alone cannot authorize arbitrary bytes. Add a reviewed SHA-256
// here only together with the evidence, exact artifact and local I/O contract.
const reviewedPins = Object.freeze({});

function reviewedSources(registry, ids) {
  return list(ids) && ids.every(id => {
    if (!text(id) || !own(registry.sources, id)) return false;
    const source = registry.sources[id];
    return source?.reviewed === true && text(source.url) && source.url.startsWith('https://') && text(source.scope);
  });
}

function cleared(registry, id) {
  if (!text(id) || !own(registry.licenses, id)) return false;
  const grant = registry.licenses[id];
  return text(grant?.subject) && text(grant.license) && text(grant.attribution) &&
    grant.commercialUse === 'allowed' && grant.redistribution === 'allowed' &&
    reviewedSources(registry, grant.evidence);
}

export function resolveCandidate(registry, id) {
  const denied = reason => ({enabled: false, reason});
  if (registry?.schemaVersion !== 1 || registry.scope !== 'private-browser-enhancement-only' ||
      !text(id) || !own(registry.candidates, id)) return denied('unknown_candidate');
  const model = registry.candidates[id];
  if (model?.enabled !== true || !Array.isArray(model.blockers) || model.blockers.length) {
    return denied(list(model?.blockers) ? model.blockers.join(' ') : 'disabled');
  }
  if (!own(reviewedPins, id) || !own(registry.allowlist, id)) return denied('not_allowlisted');
  const pin = reviewedPins[id];
  const spec = registry.allowlist[id];
  const artifact = model.artifact;
  if (!digest(pin) || spec?.sha256 !== pin || artifact?.sha256 !== pin ||
      artifact.format !== 'onnx' || !text(artifact.file) || !/^[A-Za-z0-9_-][A-Za-z0-9_.-]*\.onnx$/.test(artifact.file) ||
      spec.file !== artifact.file || !text(artifact.version) || spec.version !== artifact.version ||
      !text(model.original?.file) || !text(model.original.version) ||
      !reviewedSources(registry, [model.original.source, artifact.source])) return denied('unverified_identity');
  const grants = model.licenses;
  if (model.commercialUse !== 'allowed' || model.redistribution !== 'allowed' ||
      model.credit?.complete !== true || !text(model.credit.original) || !text(model.credit.conversion) ||
      !['code', 'original', 'derived'].every(role => cleared(registry, grants?.[role])) ||
      !registry.licenses[grants.derived].evidence.includes(artifact.source)) return denied('uncleared_license');
  if (!list(model.dependencies) || !model.dependencies.includes('ort-web') ||
      !model.dependencies.every(key => {
        if (!text(key) || !own(registry.dependencies, key)) return false;
        const dep = registry.dependencies[key];
        return dep?.reviewed === true && text(dep.version) && list(dep.licenses) &&
          dep.licenses.every(license => cleared(registry, license)) && reviewedSources(registry, dep.sources);
      })) return denied('uncleared_dependency');
  // This loader supports one self-contained whole-image SR graph only. Face
  // pipelines need a separate gate for every component before becoming runnable.
  if (model.purpose !== 'whole-photo-super-resolution' || model.componentCandidates !== undefined ||
      spec.selfContained !== true || spec.io?.verified !== true || !text(spec.io.input) ||
      !text(spec.io.output) || !text(spec.io.layout) || !text(spec.io.dtype) ||
      !text(spec.io.colorOrder) || !text(spec.io.normalization) ||
      !Number.isInteger(spec.io.scale) || spec.io.scale < 1) return denied('unsupported_contract');
  return {enabled: true, id, file: artifact.file, sha256: pin, version: artifact.version, io: {...spec.io}};
}

export function availableCandidates(registry) {
  return Object.keys(registry?.candidates ?? {}).map(id => resolveCandidate(registry, id)).filter(item => item.enabled);
}

// Verify a private local file before passing the returned copy to a runtime.
// Never return a download URL or fall back to a remote provider.
export async function verifyLocalModel(registry, id, bytes) {
  const result = resolveCandidate(registry, id);
  if (!result.enabled) throw new Error(`Model blocked: ${result.reason}`);
  if (!(bytes instanceof Uint8Array) || !bytes.byteLength) throw new TypeError('Expected local model bytes');
  const copy = new Uint8Array(bytes);
  const hash = await globalThis.crypto.subtle.digest('SHA-256', copy);
  const actual = Array.from(new Uint8Array(hash), n => n.toString(16).padStart(2, '0')).join('');
  if (actual !== result.sha256) throw new Error('Model SHA-256 mismatch');
  return {...result, bytes: copy};
}
