// Local registry only. Disabled candidates never cause a weight file read.
import {readFile} from 'node:fs/promises';
import {webcrypto} from 'node:crypto';
import {resolveCandidate, verifyLocalModel} from '../registry/index.mjs';

if (!globalThis.crypto) globalThis.crypto = webcrypto;
const registry = JSON.parse(await readFile(new URL('../registry/candidates.json', import.meta.url), 'utf8'));
const [command, id] = process.argv.slice(2);
if (command === 'list') {
  const entries = Object.entries(registry.candidates).map(([key, model]) => {
    const decision = resolveCandidate(registry, key);
    return {id:key, tier:model.tier, ...decision, ...(decision.enabled ? {
      credit:model.credit, licenses:model.licenses, runtime:registry.dependencies['ort-web'].version
    } : {})};
  });
  process.stdout.write(JSON.stringify(entries));
} else if (command === 'verify') {
  const entry = resolveCandidate(registry, id);
  if (!entry.enabled) throw Error(`Model blocked: ${entry.reason}`);
  const root = id === 'light-nomos-purephoto' ? '../lite/.cache/' : './.cache/';
  const data = await readFile(new URL(root + entry.file, import.meta.url));
  const verified = await verifyLocalModel(registry, id, data);
  // The benchmark consumes this exact verified copy, not a reopened file.
  process.stdout.write(verified.bytes);
} else {
  throw Error('Expected list or verify <registered-id>');
}
