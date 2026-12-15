'use strict';
// Loaded after lite/experiment.js in the same classic-script realm. Reuse the
// tested RGB packer, edge replication, output cropping and whole-image timer.
async function reviewedSR(config) {
  const {io} = config;
  ensure(io.layout === 'NCHW' && io.dtype === 'float32' && io.colorOrder === 'RGB' &&
    JSON.stringify(io.normalization) === '[0,1]' && io.scale === geometry.scale &&
    JSON.stringify(io.tile) === '[256,256]' && io.context === geometry.context &&
    io.padding === geometry.padding && io.stitch === 'overlap-crop', 'unsupported reviewed I/O');
  const response = await fetch('/model');
  ensure(response.ok, 'missing verified model');
  const bytes = await response.arrayBuffer();
  const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
  ensure(Array.from(hash, n => n.toString(16).padStart(2,'0')).join('') === config.sha256 &&
    bytes.byteLength === config.bytes, 'browser weight digest mismatch');
  ort.env.wasm.numThreads = 1;
  ort.env.wasm.proxy = false;
  ort.env.wasm.wasmPaths = location.origin + '/';
  const session = await ort.InferenceSession.create(bytes, {executionProviders:['wasm']});
  if (session.inputNames.length !== 1 || session.outputNames.length !== 1 ||
      session.inputNames[0] !== io.input || session.outputNames[0] !== io.output) {
    await session.release();
    throw Error('graph names differ from reviewed contract');
  }
  return {
    contract:{...io, provider:'wasm', threads:1, geometry},
    render:src => tiled(src, async data => {
      const tensor = new ort.Tensor('float32', data, [1,3,256,256]);
      let prediction;
      try {
        prediction = (await session.run({[io.input]:tensor}))[io.output];
        ensure(prediction.type === 'float32' && prediction.dims.join() === '1,3,1024,1024', 'unexpected output tensor');
        return prediction.data.slice();
      } finally {
        tensor.dispose();
        prediction?.dispose();
      }
    }),
    release:() => session.release()
  };
}
candidates.reviewedSR = reviewedSR;
