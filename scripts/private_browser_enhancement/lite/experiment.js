'use strict';
// Each candidate factory returns an async whole-image renderer and a release hook.
// Only the adapter knows the model's tensor convention.
const geometry = Object.freeze({tile:256, context:16, overlap:32, stride:224, scale:4, cropOutput:64, padding:'replicate'});
const ensure = (ok, why) => { if (!ok) throw new Error(why); };
const clamp = (n, max) => Math.max(0, Math.min(n, max - 1));
function canvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return c.getContext('2d', {willReadFrequently:true});
}
function pack(src, x, y) {
  const {tile:t, context:p} = geometry;
  const data = new Float32Array(3*t*t);
  for (let j=0; j<t; j++) {
    const row = clamp(y+j-p, src.height)*src.width;
    for (let i=0; i<t; i++) {
      const k = (row + clamp(x+i-p, src.width))*4;
      for (let c=0; c<3; c++) data[c*t*t+j*t+i] = src.data[k+c]/255;
    }
  }
  return data;
}
async function tiled(src, predict) {
  const {tile:t, stride:d, scale:s, cropOutput:crop} = geometry;
  const side = t*s, plane = side*side;
  const result = new ImageData(src.width*s, src.height*s);
  let count = 0, written = 0;
  for (let y=0; y<src.height; y+=d) {
    for (let x=0; x<src.width; x+=d) {
      const out = await predict(pack(src,x,y));
      ensure(out instanceof Float32Array && out.length === 3*plane, 'bad prediction length');
      const w = Math.min(d,src.width-x)*s, h = Math.min(d,src.height-y)*s;
      for (let j=0; j<h; j++) {
        let dst = ((y*s+j)*result.width+x*s)*4;
        let from = (j+crop)*side+crop;
        for (let i=0; i<w; i++,dst+=4,from++) {
          ensure(!result.data[dst+3], 'overlapping output cores');
          for (let c=0; c<3; c++) {
            const value = out[from+c*plane];
            ensure(Number.isFinite(value), 'non-finite model output');
            result.data[dst+c] = value*255;
          }
          result.data[dst+3] = 255;
        }
      }
      count++; written += w*h;
    }
  }
  ensure(written === result.width*result.height, 'missing output pixels');
  return {image:result, tiles:count, written};
}
async function lite(config) {
  const bytes = await (await fetch('/model')).arrayBuffer();
  const digest = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)), x=>x.toString(16).padStart(2,'0')).join('');
  ensure(digest === config.sha256 && bytes.byteLength === config.bytes, 'browser weight digest mismatch');
  ort.env.wasm.numThreads = 1;
  ort.env.wasm.proxy = false;
  ort.env.wasm.wasmPaths = location.origin + '/';
  const session = await ort.InferenceSession.create(bytes,{executionProviders:['wasm']});
  ensure(session.inputNames.length === 1 && session.outputNames.length === 1, 'unexpected input/output count');
  const input = session.inputNames[0], output = session.outputNames[0];
  return {
    contract:{input,output,provider:'wasm',threads:1,...config.spec},
    render:src=>tiled(src,async data=>{
      const tensor = new ort.Tensor('float32',data,config.spec.input);
      let prediction;
      try {
        prediction = (await session.run({[input]:tensor}))[output];
        ensure(prediction.type === 'float32' && prediction.dims.join() === config.spec.output.join(), 'unexpected output tensor');
        return prediction.data.slice();
      } finally { tensor.dispose(); prediction?.dispose(); }
    }),
    release:()=>session.release()
  };
}
async function ordinary() {
  return {contract:{method:'Canvas2D drawImage',smoothing:'high'},render:async src=>{
    const original = canvas(src.width,src.height);
    original.putImageData(src,0,0);
    const w=src.width*geometry.scale, h=src.height*geometry.scale, dest=canvas(w,h);
    dest.imageSmoothingEnabled = true;
    dest.imageSmoothingQuality = 'high';
    dest.drawImage(original.canvas,0,0,w,h);
    return {image:dest.getImageData(0,0,w,h),tiles:0,written:w*h};
  },release:()=>{}};
}
const candidates = {lite,ordinary};
let active;
const memory = () => performance.memory?.usedJSHeapSize ?? null;
async function measure({candidate,phase,config}) {
  const before = memory(), start = performance.now();
  if (phase === 'first') active = await candidates[candidate](config);
  ensure(active, 'warm run requires a successful initialization');
  const ready = performance.now();
  const blob = await (await fetch('/input')).blob();
  const decoded = await createImageBitmap(blob);
  const {width:w,height:h} = decoded;
  const reader = canvas(w,h);
  reader.drawImage(decoded,0,0); decoded.close();
  const src = reader.getImageData(0,0,w,h);
  const {image,tiles,written} = await active.render(src);
  ensure(image.width===w*4 && image.height===h*4, 'wrong output dimensions');
  const dest = canvas(image.width,image.height);
  dest.putImageData(image,0,0);
  const png = dest.canvas.toDataURL('image/png');
  const end = performance.now();
  ensure(png.startsWith('data:image/png;base64,'), 'PNG export failed');
  return {png:png.split(',')[1],input:[w,h],output:[image.width,image.height],tiles,written,
    contract:active.contract,geometry:candidate==='lite'?geometry:null,wholeMs:end-start,
    initializationMs:ready-start,decodeRenderEncodeMs:end-ready,jsHeapBytesBefore:before,jsHeapBytesAfter:memory()};
}
// A coordinate fixture exercises production packing and cropping, not a restoration result.
async function checkEdges() {
  const w=229,h=237,src=new ImageData(w,h);
  for(let y=0;y<h;y++) for(let x=0;x<w;x++) src.data.set([x,y,(x+y)%256,255],(y*w+x)*4);
  let calls=0;
  const result=await tiled(src,async data=>{
    const x=(calls%2)*224,y=Math.floor(calls/2)*224;
    calls++;
    for(const i of [0,15,16,239,255]) for(const j of [0,15,16,239,255]) {
      ensure(Math.round(data[j*256+i]*255)===clamp(x+i-16,w),'horizontal padding');
      ensure(Math.round(data[65536+j*256+i]*255)===clamp(y+j-16,h),'vertical padding');
    }
    const out=new Float32Array(3*1024*1024);
    for(let c=0;c<3;c++) for(let j=0;j<1024;j++) for(let i=0;i<1024;i++)
      out[c*1048576+j*1024+i]=data[c*65536+(j>>2)*256+(i>>2)];
    return out;
  });
  ensure(calls===4,'wrong tile count');
  for(let y=0;y<h*4;y++) for(let x=0;x<w*4;x++) for(let c=0;c<4;c++)
    ensure(result.image.data[(y*w*4+x)*4+c]===src.data[((y>>2)*w+(x>>2))*4+c],'misplaced output pixel');
  return true;
}
window.experiment={measure,checkEdges,release:async()=>{await active?.release();active=null;}};
