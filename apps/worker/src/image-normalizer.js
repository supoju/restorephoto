const MAX_NORMALIZER_INPUT_BYTES = 20_000_000;
const MAX_NORMALIZED_BYTES = 20 * 1024 * 1024;
const MAX_SOURCE_PIXELS = 16_777_216;
const MAX_SOURCE_LONG_SIDE = 8192;

export class ImageNormalizationError extends Error { constructor(code, details = {}) { super(code); this.code = code; this.details = details; } }
async function normalizationStage(stage, operation) {
  try { return await operation(); }
  catch (error) {
    if (error instanceof ImageNormalizationError) error.details = { ...error.details, stage };
    throw error;
  }
}
const sha256 = async (bytes) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))].map((b) => b.toString(16).padStart(2, '0')).join('');
const streamBytes = async (stream, limit, overflowCode = 'UPLOAD_REJECTED') => {
  const reader = stream.getReader(); const chunks = []; let total = 0;
  try { while (true) { const { done, value } = await reader.read(); if (done) break; total += value.byteLength; if (total > limit) throw new ImageNormalizationError(overflowCode); chunks.push(value); } }
  finally { reader.releaseLock(); }
  const output = new Uint8Array(total); let at = 0; for (const chunk of chunks) { output.set(chunk, at); at += chunk.byteLength; } return output;
};
function dimensions(info, maxPixels = MAX_SOURCE_PIXELS, maxLongSide = MAX_SOURCE_LONG_SIDE) { const width = Number(info?.width); const height = Number(info?.height); if (!Number.isInteger(width) || !Number.isInteger(height) || width < 1 || height < 1 || width > maxLongSide || height > maxLongSide || width * height > maxPixels) throw new ImageNormalizationError('UPLOAD_REJECTED'); return { width, height }; }
function hasMagic(bytes, mime) {
  if (mime === 'image/png') return bytes.length >= 8 && [137,80,78,71,13,10,26,10].every((value, index) => bytes[index] === value);
  if (mime === 'image/jpeg') return bytes.length >= 2 && bytes[0] === 0xff && bytes[1] === 0xd8;
  if (mime === 'image/webp') return bytes.length >= 12 && new TextDecoder().decode(bytes.subarray(0, 4)) === 'RIFF' && new TextDecoder().decode(bytes.subarray(8, 12)) === 'WEBP';
  return false;
}
function readU32LE(bytes, offset) {
  return (bytes[offset] | (bytes[offset + 1] << 8) | (bytes[offset + 2] << 16) | (bytes[offset + 3] << 24)) >>> 0;
}
// Images.info is intentionally not the only source check.  These bounded
// container checks reject truncated/animated inputs before a binding that
// merely reports plausible metadata can reach the transform call.
function verifyStaticJpeg(bytes) {
  if (bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8 || bytes.at(-2) !== 0xff || bytes.at(-1) !== 0xd9) throw new ImageNormalizationError('UPLOAD_REJECTED');
  let offset = 2; let sawFrame = false; let sawScan = false;
  while (offset < bytes.length - 2) {
    if (bytes[offset] !== 0xff) throw new ImageNormalizationError('UPLOAD_REJECTED');
    while (bytes[offset] === 0xff) offset += 1;
    const marker = bytes[offset++];
    if (marker === 0xd9) break;
    if (marker === 0xda) {
      // SOS has its own length-prefixed header. Merely finding an SOS marker
      // is not enough: a truncated header or an empty entropy stream can
      // otherwise pass a permissive metadata binding and reach transform().
      if (offset + 2 > bytes.length) throw new ImageNormalizationError('UPLOAD_REJECTED');
      const length = (bytes[offset] << 8) | bytes[offset + 1];
      if (length < 2 || offset + length > bytes.length) throw new ImageNormalizationError('UPLOAD_REJECTED');
      const scanStart = offset + length;
      let scanOffset = scanStart; let entropyBytes = 0; let foundMarker = false;
      while (scanOffset < bytes.length - 1) {
        if (bytes[scanOffset] !== 0xff) { entropyBytes += 1; scanOffset += 1; continue; }
        let markerOffset = scanOffset + 1;
        while (markerOffset < bytes.length && bytes[markerOffset] === 0xff) markerOffset += 1;
        if (markerOffset >= bytes.length) throw new ImageNormalizationError('UPLOAD_REJECTED');
        const scanMarker = bytes[markerOffset];
        if (scanMarker === 0x00 || (scanMarker >= 0xd0 && scanMarker <= 0xd7)) {
          entropyBytes += 1; scanOffset = markerOffset + 1; continue;
        }
        // A non-entropy marker ends this scan. It may be EOI for a baseline
        // JPEG or another SOS/segment for a valid progressive static JPEG.
        // Return it to the outer segment parser rather than treating every
        // multi-scan image as animated or malformed.
        foundMarker = true;
        break;
      }
      if (!foundMarker || entropyBytes < 1) throw new ImageNormalizationError('UPLOAD_REJECTED');
      sawScan = true;
      offset = scanOffset;
      continue;
    }
    if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) continue;
    if (offset + 2 > bytes.length) throw new ImageNormalizationError('UPLOAD_REJECTED');
    const length = (bytes[offset] << 8) | bytes[offset + 1];
    if (length < 2 || offset + length > bytes.length) throw new ImageNormalizationError('UPLOAD_REJECTED');
    if (marker >= 0xc0 && marker <= 0xc3) sawFrame = true;
    offset += length;
  }
  if (!sawFrame || !sawScan) throw new ImageNormalizationError('UPLOAD_REJECTED');
}
function verifyStaticWebp(bytes) {
  if (bytes.length < 20 || !hasMagic(bytes, 'image/webp') || readU32LE(bytes, 4) !== bytes.length - 8) throw new ImageNormalizationError('UPLOAD_REJECTED');
  let offset = 12; let hasImage = false; let animated = false;
  while (offset < bytes.length) {
    if (offset + 8 > bytes.length) throw new ImageNormalizationError('UPLOAD_REJECTED');
    const type = new TextDecoder().decode(bytes.subarray(offset, offset + 4));
    const size = readU32LE(bytes, offset + 4); const end = offset + 8 + size + (size & 1);
    if (end > bytes.length) throw new ImageNormalizationError('UPLOAD_REJECTED');
    const payload = bytes.subarray(offset + 8, offset + 8 + size);
    if (type === 'VP8X') { if (size < 10) throw new ImageNormalizationError('UPLOAD_REJECTED'); animated = Boolean(payload[0] & 0x02); hasImage = true; }
    else if (type === 'ANIM' || type === 'ANMF') animated = true;
    else if (type === 'VP8 ' && (size < 10 || payload[3] !== 0x9d || payload[4] !== 0x01 || payload[5] !== 0x2a)) throw new ImageNormalizationError('UPLOAD_REJECTED');
    else if (type === 'VP8L' && (size < 5 || payload[0] !== 0x2f)) throw new ImageNormalizationError('UPLOAD_REJECTED');
    if (type === 'VP8 ' || type === 'VP8L') hasImage = true;
    offset = end;
  }
  if (!hasImage || animated) throw new ImageNormalizationError('UPLOAD_REJECTED');
}
function crc32(bytes) {
  let crc = 0xffffffff;
  for (const byte of bytes) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit += 1) crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1));
  }
  return (crc ^ 0xffffffff) >>> 0;
}
function pngType(bytes, offset) { return new TextDecoder().decode(bytes.subarray(offset, offset + 4)); }
// Images.info is metadata only. The transformed response must also be a
// complete static PNG container before it can become the provider input.
// This deliberately permits only the chunks needed to render a basic PNG and
// rejects APNG control chunks and arbitrary retained source metadata.
function verifyStaticPng(bytes, expected) {
  if (!hasMagic(bytes, 'image/png') || bytes.byteLength < 45) throw new ImageNormalizationError('UPLOAD_REJECTED');
  let offset = 8; let seenHeader = false; let seenData = false; let seenEnd = false;
  while (offset < bytes.byteLength) {
    if (offset + 12 > bytes.byteLength) throw new ImageNormalizationError('UPLOAD_REJECTED');
    const size = new DataView(bytes.buffer, bytes.byteOffset + offset, 4).getUint32(0);
    const end = offset + 12 + size;
    if (end > bytes.byteLength) throw new ImageNormalizationError('UPLOAD_REJECTED');
    const type = pngType(bytes, offset + 4);
    const payload = bytes.subarray(offset + 8, offset + 8 + size);
    const receivedCrc = new DataView(bytes.buffer, bytes.byteOffset + offset + 8 + size, 4).getUint32(0);
    if (receivedCrc !== crc32(bytes.subarray(offset + 4, offset + 8 + size))) throw new ImageNormalizationError('UPLOAD_REJECTED');
    if (!seenHeader) {
      if (type !== 'IHDR' || size !== 13) throw new ImageNormalizationError('UPLOAD_REJECTED');
      const width = new DataView(payload.buffer, payload.byteOffset, 4).getUint32(0);
      const height = new DataView(payload.buffer, payload.byteOffset + 4, 4).getUint32(0);
      if (width !== expected.width || height !== expected.height || payload[8] !== 8 || payload[9] !== 6 || payload[10] !== 0 || payload[11] !== 0 || payload[12] !== 0) throw new ImageNormalizationError('UPLOAD_REJECTED');
      seenHeader = true;
    } else if (type === 'IDAT') {
      if (seenEnd) throw new ImageNormalizationError('UPLOAD_REJECTED');
      seenData = true;
    } else if (type === 'IEND') {
      if (!seenData || size !== 0 || end !== bytes.byteLength) throw new ImageNormalizationError('UPLOAD_REJECTED');
      seenEnd = true;
    } else {
      throw new ImageNormalizationError('UPLOAD_REJECTED');
    }
    offset = end;
  }
  if (!seenHeader || !seenData || !seenEnd) throw new ImageNormalizationError('UPLOAD_REJECTED');
}
function outputMime(bytes) {
  if (hasMagic(bytes, 'image/png')) return 'image/png';
  if (hasMagic(bytes, 'image/jpeg')) return 'image/jpeg';
  if (hasMagic(bytes, 'image/webp')) return 'image/webp';
  return null;
}
async function verifyDecodedPng(bytes, expected) {
  verifyStaticPng(bytes, expected);
  // Container/CRC checks alone accept a compressed payload that does not form
  // pixels. Fully consume bounded DEFLATE output before an R12 success can be
  // settled. RGBA8 scanlines have one filter byte per row.
  const idat = []; let offset = 8;
  while (offset < bytes.byteLength) {
    const size = new DataView(bytes.buffer, bytes.byteOffset + offset, 4).getUint32(0);
    if (pngType(bytes, offset + 4) === 'IDAT') idat.push(bytes.subarray(offset + 8, offset + 8 + size));
    offset += 12 + size;
  }
  const compressed = new Uint8Array(idat.reduce((total, part) => total + part.byteLength, 0));
  let at = 0; for (const part of idat) { compressed.set(part, at); at += part.byteLength; }
  const expectedBytes = expected.height * (1 + expected.width * 4);
  try {
    const decoded = await streamBytes(new Blob([compressed]).stream().pipeThrough(new DecompressionStream('deflate')), expectedBytes, 'UPLOAD_REJECTED');
    if (decoded.byteLength !== expectedBytes) throw new ImageNormalizationError('UPLOAD_REJECTED');
    for (let row = 0; row < expected.height; row += 1) if (decoded[row * (1 + expected.width * 4)] > 4) throw new ImageNormalizationError('UPLOAD_REJECTED');
  } catch (error) {
    if (error instanceof ImageNormalizationError) throw error;
    throw new ImageNormalizationError('UPLOAD_REJECTED');
  }
}

// Source PNGs do not have to already use our canonical RGBA8 output format.
// Accept the static PNG color models and bit depths from the PNG specification,
// while still validating CRCs, chunk ordering, bounded inflate size and every
// scanline filter before sending bytes to the Images decoder.
async function verifyDecodedSourcePng(bytes, expected) {
  if (!hasMagic(bytes, 'image/png') || bytes.byteLength < 45) throw new ImageNormalizationError('UPLOAD_REJECTED');
  let offset = 8; let width = 0; let height = 0; let bitDepth = 0; let colorType = -1; let interlace = -1;
  let seenHeader = false; let seenPalette = false; let seenData = false; let dataEnded = false; let seenEnd = false;
  const idat = [];
  while (offset < bytes.byteLength) {
    if (offset + 12 > bytes.byteLength) throw new ImageNormalizationError('UPLOAD_REJECTED');
    const size = new DataView(bytes.buffer, bytes.byteOffset + offset, 4).getUint32(0);
    const end = offset + 12 + size;
    if (end > bytes.byteLength) throw new ImageNormalizationError('UPLOAD_REJECTED');
    const type = pngType(bytes, offset + 4);
    const payload = bytes.subarray(offset + 8, offset + 8 + size);
    const receivedCrc = new DataView(bytes.buffer, bytes.byteOffset + offset + 8 + size, 4).getUint32(0);
    if (receivedCrc !== crc32(bytes.subarray(offset + 4, offset + 8 + size))) throw new ImageNormalizationError('UPLOAD_REJECTED');
    if (!seenHeader) {
      if (type !== 'IHDR' || size !== 13) throw new ImageNormalizationError('UPLOAD_REJECTED');
      width = new DataView(payload.buffer, payload.byteOffset, 4).getUint32(0);
      height = new DataView(payload.buffer, payload.byteOffset + 4, 4).getUint32(0);
      bitDepth = payload[8]; colorType = payload[9]; interlace = payload[12];
      const depths = { 0: [1,2,4,8,16], 2: [8,16], 3: [1,2,4,8], 4: [8,16], 6: [8,16] };
      if (width !== expected.width || height !== expected.height || payload[10] !== 0 || payload[11] !== 0 || ![0,1].includes(interlace) || !depths[colorType]?.includes(bitDepth)) throw new ImageNormalizationError('UPLOAD_REJECTED');
      seenHeader = true;
    } else if (type === 'PLTE') {
      if (seenData || seenPalette || size < 3 || size > 768 || size % 3 !== 0) throw new ImageNormalizationError('UPLOAD_REJECTED');
      seenPalette = true;
    } else if (type === 'IDAT') {
      if (dataEnded || (colorType === 3 && !seenPalette)) throw new ImageNormalizationError('UPLOAD_REJECTED');
      seenData = true; idat.push(payload);
    } else if (type === 'IEND') {
      if (!seenData || size !== 0 || end !== bytes.byteLength) throw new ImageNormalizationError('UPLOAD_REJECTED');
      seenEnd = true;
    } else {
      if (seenData) dataEnded = true;
      // Reject APNG and unknown critical chunks; bounded ancillary metadata is
      // safe to ignore because it is stripped by canonical normalization.
      if (['acTL','fcTL','fdAT'].includes(type) || (type.charCodeAt(0) & 0x20) === 0) throw new ImageNormalizationError('UPLOAD_REJECTED');
    }
    offset = end;
  }
  if (!seenHeader || !seenData || !seenEnd) throw new ImageNormalizationError('UPLOAD_REJECTED');
  const channels = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 }[colorType];
  const passSize = (x0, y0, dx, dy) => {
    const passWidth = width <= x0 ? 0 : Math.ceil((width - x0) / dx);
    const passHeight = height <= y0 ? 0 : Math.ceil((height - y0) / dy);
    return passWidth && passHeight ? { bytes: passHeight * (1 + Math.ceil(passWidth * channels * bitDepth / 8)), rows: passHeight, rowBytes: Math.ceil(passWidth * channels * bitDepth / 8) } : { bytes: 0, rows: 0, rowBytes: 0 };
  };
  const passes = interlace === 0 ? [passSize(0,0,1,1)] : [[0,0,8,8],[4,0,8,8],[0,4,4,8],[2,0,4,4],[0,2,2,4],[1,0,2,2],[0,1,1,2]].map((pass) => passSize(...pass));
  const expectedBytes = passes.reduce((total, pass) => total + pass.bytes, 0);
  const compressed = new Uint8Array(idat.reduce((total, part) => total + part.byteLength, 0));
  let at = 0; for (const part of idat) { compressed.set(part, at); at += part.byteLength; }
  try {
    // Validate bounded decompressed scanlines as a stream. A 4096x3072 fal
    // result must not create both chunk storage and a second 48 MiB JS canvas.
    const filters = []; let rowOffset = 0;
    for (const pass of passes) for (let row = 0; row < pass.rows; row += 1) { filters.push(rowOffset); rowOffset += 1 + pass.rowBytes; }
    const reader = new Blob([compressed]).stream().pipeThrough(new DecompressionStream('deflate')).getReader();
    let received = 0; let filter = 0;
    try {
      while (true) {
        const {done,value} = await reader.read(); if (done) break;
        const end = received + value.byteLength;
        if (end > expectedBytes) throw new ImageNormalizationError('UPLOAD_REJECTED');
        while (filter < filters.length && filters[filter] < end) { if (value[filters[filter]-received] > 4) throw new ImageNormalizationError('UPLOAD_REJECTED'); filter += 1; }
        received = end;
      }
      if (received !== expectedBytes || filter !== filters.length) throw new ImageNormalizationError('UPLOAD_REJECTED');
    } finally { try { await reader.cancel(); } finally { reader.releaseLock(); } }
  } catch (error) {
    if (error instanceof ImageNormalizationError) throw error;
    throw new ImageNormalizationError('UPLOAD_REJECTED');
  }
}
export function processingDimensions({ width, height, targetLongSide }) {
  if (![512, 1024, 1536, 2048, 4096].includes(targetLongSide)
    || !Number.isSafeInteger(width) || !Number.isSafeInteger(height)
    || width < 1 || height < 1 || width > (targetLongSide===4096 ? 32768 : MAX_SOURCE_LONG_SIDE) || height > (targetLongSide===4096 ? 32768 : MAX_SOURCE_LONG_SIDE)
    || width * height > (targetLongSide===4096 ? 67108864 : MAX_SOURCE_PIXELS)) throw new ImageNormalizationError('UPLOAD_REJECTED');
  const scale = Math.min(1, targetLongSide / Math.max(width, height));
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) };
}
export function pixelDebit({ mode, width, height }) {
  if (!Number.isSafeInteger(width) || !Number.isSafeInteger(height) || width < 1 || height < 1) throw new ImageNormalizationError('UPLOAD_REJECTED');
  const longest = Math.max(width, height);
  if (longest > 2048) throw new ImageNormalizationError('UPLOAD_REJECTED');
  if (mode === 'free') return 0;
  if (longest <= 1024) return 5;
  if (longest <= 1536) return 10;
  return 20;
}
export async function normalizeImage({ images, source, sourceBytes, sourceMime, targetLongSide, resizeConsent }) {
  if (!images?.info || !images?.input || typeof source?.tee !== 'function') throw new ImageNormalizationError('NORMALIZATION_UNAVAILABLE');
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(sourceMime)) throw new ImageNormalizationError('UPLOAD_REJECTED');
  if (!Number.isSafeInteger(sourceBytes) || sourceBytes < 1) throw new ImageNormalizationError('UPLOAD_REJECTED');
  if (sourceBytes > MAX_NORMALIZER_INPUT_BYTES) throw new ImageNormalizationError('NORMALIZER_INPUT_LIMIT', { max_bytes: MAX_NORMALIZER_INPUT_BYTES });
  // Do not trust Content-Length/file.size or an Images.info preflight. Consume
  // the complete source once, with a hard cap, then provide fresh streams to
  // both the decoder and transform. This also prevents a forged byte count from
  // bypassing the normalizer limit.
  let sourceData;
  try { sourceData = await streamBytes(source, MAX_NORMALIZER_INPUT_BYTES, 'NORMALIZER_INPUT_LIMIT'); }
  catch (error) { if (error instanceof ImageNormalizationError) throw error; throw new ImageNormalizationError('UPLOAD_REJECTED'); }
  if (sourceData.byteLength !== sourceBytes) throw new ImageNormalizationError('UPLOAD_REJECTED');
  if (!hasMagic(sourceData, sourceMime)) throw new ImageNormalizationError('UPLOAD_REJECTED');
  let original; try { original = dimensions(await images.info(new Blob([sourceData]).stream()), targetLongSide===4096 ? 67108864 : MAX_SOURCE_PIXELS, targetLongSide===4096 ? 32768 : MAX_SOURCE_LONG_SIDE); } catch (error) { if (error instanceof ImageNormalizationError) { error.details = { ...error.details, stage: 'source_info' }; throw error; } throw new ImageNormalizationError('UPLOAD_REJECTED', { stage: 'source_info' }); }
  // info() is metadata only. Fully inflate PNG sources before transform so a
  // downgraded/test binding cannot accept malformed payloads or bombs merely
  // because it reports plausible dimensions.
  await normalizationStage('source_container', async () => {
    if (sourceMime === 'image/png') await verifyDecodedSourcePng(sourceData, original);
    else if (sourceMime === 'image/jpeg') verifyStaticJpeg(sourceData);
    else if (sourceMime === 'image/webp') verifyStaticWebp(sourceData);
  });
  const processing = processingDimensions({ ...original, targetLongSide });
  if ((processing.width !== original.width || processing.height !== original.height) && resizeConsent !== true) throw new ImageNormalizationError('NORMALIZATION_CONSENT_REQUIRED', { proposed_processing: processing });
  let response;
  try {
    const output = await images.input(new Blob([sourceData]).stream()).transform({ width: processing.width, height: processing.height, fit: 'scale-down' }).output({ format: 'image/png', anim: false });
    response = await output.response();
  } catch { throw new ImageNormalizationError('UPLOAD_REJECTED', { stage: 'transform' }); }
  if (!response?.ok || !response.body) throw new ImageNormalizationError('UPLOAD_REJECTED', { stage: 'transform_response' });
  const bytes = await normalizationStage('transform_bytes', () => streamBytes(response.body, MAX_NORMALIZED_BYTES));
  await normalizationStage('transform_container', () => verifyDecodedSourcePng(bytes, processing));
  let decoded;
  try { decoded = dimensions(await images.info(new Blob([bytes]).stream())); }
  catch (error) { if (error instanceof ImageNormalizationError) { error.details = { ...error.details, stage: 'transform_info' }; throw error; } throw new ImageNormalizationError('UPLOAD_REJECTED', { stage: 'transform_info' }); }
  if (decoded.width !== processing.width || decoded.height !== processing.height) throw new ImageNormalizationError('UPLOAD_REJECTED', { stage: 'transform_dimensions' });
  return { original, processing, bytes, normalized_sha256: await sha256(bytes), resized: processing.width !== original.width || processing.height !== original.height, expected_output: targetLongSide===4096 ? {width:processing.width*(Math.max(processing.width,processing.height)<=2048?2:1),height:processing.height*(Math.max(processing.width,processing.height)<=2048?2:1)} : { width: processing.width * 2, height: processing.height * 2 } };
}

// A provider status is not a usable R12 result. Validate real output bytes,
// then force the configured decoder to report exactly the committed 2x size.
// Cloudflare Images is the target decoder; local tests inject Pillow-backed
// adapters and must not be described as binding parity.
export async function validateProviderOutput({ images, bytes, expectedOutput, declaredMime = null, maxLongSide = 8192, maxPixels = 67108864 }) {
  let output = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes || []);
  if (output.byteLength < 1 || output.byteLength > MAX_NORMALIZED_BYTES) throw new ImageNormalizationError('UPLOAD_REJECTED');
  let mime = outputMime(output);
  if (!mime || (declaredMime && declaredMime !== mime)) throw new ImageNormalizationError('UPLOAD_REJECTED');
  const expected = dimensions(expectedOutput);
  if (!images?.info) throw new ImageNormalizationError('NORMALIZATION_UNAVAILABLE');
  let decoded;
  try { decoded = dimensions(await images.info(new Blob([output]).stream()),maxPixels,maxLongSide); }
  catch (error) { if (error instanceof ImageNormalizationError) throw error; throw new ImageNormalizationError('UPLOAD_REJECTED'); }
  if (decoded.width > maxLongSide || decoded.height > maxLongSide || decoded.width * decoded.height > maxPixels) throw new ImageNormalizationError('UPLOAD_REJECTED');
  if (mime === 'image/png') await verifyDecodedSourcePng(output, decoded);
  // Images.info is metadata only and may be backed by a permissive test
  // adapter. Validate every accepted output container before trusting its
  // reported dimensions; otherwise a two-byte JPEG (or malformed WebP) with
  // plausible metadata could reach moderation/settlement as a usable result.
  else if (mime === 'image/jpeg') verifyStaticJpeg(output);
  else if (mime === 'image/webp') verifyStaticWebp(output);

  if (decoded.width !== expected.width || decoded.height !== expected.height) {
    // CodeFormer may return a proportionally larger canvas than its advertised
    // upscale factor (for example 1366x1024 for a 512x384 input). Accept only a
    // complete, at-least-target result with the same aspect ratio to within one
    // source pixel, then canonicalize it to the product's committed exact 2x PNG.
    const ratioError = Math.abs(decoded.width * expected.height - decoded.height * expected.width);
    if (decoded.width < expected.width || decoded.height < expected.height || ratioError > Math.max(decoded.width, decoded.height) || !images?.input) throw new ImageNormalizationError('UPLOAD_REJECTED');
    let response;
    try {
      const transformed = await images.input(new Blob([output]).stream()).transform({ width: expected.width, height: expected.height, fit: 'squeeze' }).output({ format: 'image/png', anim: false });
      response = await transformed.response();
    } catch { throw new ImageNormalizationError('UPLOAD_REJECTED'); }
    if (!response?.ok || !response.body) throw new ImageNormalizationError('UPLOAD_REJECTED');
    output = await streamBytes(response.body, MAX_NORMALIZED_BYTES);
    await verifyDecodedSourcePng(output, expected);
    let canonical;
    try { canonical = dimensions(await images.info(new Blob([output]).stream())); }
    catch { throw new ImageNormalizationError('UPLOAD_REJECTED'); }
    if (canonical.width !== expected.width || canonical.height !== expected.height) throw new ImageNormalizationError('UPLOAD_REJECTED');
    mime = 'image/png'; decoded = canonical;
  }
  return { bytes: output, mime, decoded };
}
