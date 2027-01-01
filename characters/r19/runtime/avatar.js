// Modified for Lin Xu. Direct studio shaders, local-only assets and a silent review rig.
// Copyright (C) 2026 David Dalcu. Part of super-real, AGPL-3.0 with a credit clause, see NOTICE.
// Browser host: feeds the WASM core, uploads what it animates and runs the passes in ENGINE.md.
import { compile } from './compile.js';

const canvas = document.querySelector('canvas');
const button = document.querySelector('#mic');

// Keep native display pixels on iOS, without the full-size 4x HDR and depth targets.
let limitPixels = 2650000;
const mobile = document.documentElement.hasAttribute('data-ios');
const SAMPLES = mobile ? 1 : 4;
const HDR = 'rgba16float';
const FRAME = 0, VERTICES = 1, STATICS = 2, INDICES = 3, DRAWS = 4, STRANDS = 5, INPUT = 6, GUIDE = 7, GROOM = 8, ROOTS = 9; // avatar_buffer kinds
const STRAND_BYTES = 128;
const TEAR = 2;
const MATERIALS = [['skin', 'fs'], ['eye', 'fs'], ['eye', 'fs_tear'], ['mouth', 'fs'], // indexed by types.Material
  ['clothes', 'fs_leather'], ['clothes', 'fs_shirt'], ['clothes', 'fs_metal']];
const LIT = ['background', 'skin', 'eye', 'mouth', 'clothes', 'hair']; // files that also use lighting.wgsl
const SHADERS = ['shadow', ...LIT, 'sss', 'post'];
const withGroom = document.documentElement.hasAttribute('data-groom');
if (withGroom) SHADERS.push('fibres','groom_light','groom','groom_depth','velocity','shutter','lens');
let blur = true;
export const lensSettings = { mode:'poisson', aperture:11.0 };
export function motionBlur(enabled) { blur = enabled; }
const studio = document.documentElement.dataset.portrait === 'linxu';
// The live studio opens once. Wait for the first frame to finish so
// downloads and shader compilation never consume the lighting cue.
let opening = studio && withGroom && document.documentElement.hasAttribute('data-performance')
  && !matchMedia('(prefers-reduced-motion: reduce)').matches;
let lightsAt;
function ramp(t, start, end) {
  const x = Math.max(0, Math.min(1, (t-start)/(end-start)));
  return x*x*(3-2*x);
}

// A broad side light with a soft terminator. Expand .15 + .46*N.L +
// .38*(N.L)^2 in the same nine irradiance coefficients as sh_light.
// This keeps the light attached to the studio as the head moves.
function sideLight(x,y,z,color) {
  const q = .38;
  const basis = [.15+q/3,.46*y,.46*z,.46*x,2*q*x*y,2*q*y*z,
    q*(3*z*z-1)/6,2*q*x*z,q*(x*x-y*y)/2];
  return basis.flatMap(weight=>color.map(channel=>channel*weight));
}
const leftLight = sideLight(-.96,.21,-.185,[.79,1.15,1.76]);
const rightLight = sideLight(.94,.33,-.085,[1.50,.98,.64]);
// R7 room control. The key is on studio left, so bounce from a broad
// reflector at camera right. The preference survives GPU recreation.
let softEnabled = false;
const reflector = sideLight(.72,.16,Math.sqrt(1-.72*.72-.16*.16),[.136,.139,.144]);
function softLights(out, frame) {
  // Work from the current WASM frame, never from a previous light mix.
  // Only RGB in sun_color and sh[0..8] belongs to the lighting rig.
  out.set(frame);
  for (let c=0;c<3;c++) {
    out[40+c] *= .85;
    out[64+c] *= 1.035;
    for (let band=0;band<9;band++) out[64+4*band+c] += reflector[3*band+c];
  }
  return out;
}
function openingLights(out, frame, t) {
  out.set(frame);
  const left = ramp(t,95,315)*(1-ramp(t,780,1210));
  const right = ramp(t,440,630)*(1-ramp(t,870,1370));
  const key = ramp(t,845,1080);
  const fill = .02 + .98*ramp(t,960,1480);
  // Expose the backdrop first, then power up the metered front lamp
  // and the warm room bounce. The original lighting takes over at 1.48s.
  out[100] *= .004 + .236*ramp(t,25,320) + .76*ramp(t,825,1120);
  out[91] *= .002 + .998*key;
  for (let i=0;i<3;i++) out[40+i] *= .015 + .985*key;
  for (let band=0;band<9;band++) {
    // The W slots also drive blinking, gaze and flash distance.
    for (let c=0;c<3;c++) {
      const i = 64 + 4*band + c, j = 3*band + c;
      out[i] = fill*frame[i] + left*leftLight[j] + right*rightLight[j];
    }
  }
  return out;
}

const loading = studio ? document.querySelector('#loading') : null;
// Count the same asset bytes as publish.sh, independent of HTTP headers and cache hits.
const total = Number(document.documentElement.dataset.downloadBytes);
let bytes = 0, lastProgress = -Infinity;
function downloaded(count) {
  bytes += count;
  if (!loading || loading.hidden || bytes > total) return;
  const now = performance.now();
  if (now - lastProgress < 50 && bytes !== total) return;
  lastProgress = now;
  loading.download(bytes);
}
// Start the guide, curves and soundtrack together. The complete performance
// is embedded in avatar.wasm and the first frame waits for the idle curves.
let idleSampler, idleTime=0;
// Bind unused oral material slots without loading another person's data.
const TEXTURES = [[6,'closed-mouth','-srgb'],[8,'closed-mouth','-srgb'],[4,'skin-albedo','-srgb'],[5,'skin-detail',''],[11,'body','-srgb'],[9,'skin-micro',''],[10,'eye','-srgb'],[12,'lips','']];
// Fills a mip level from the one above, or level 0 of a detail map from its four gray images.
const FILL_SHADER = `
@group(0) @binding(0) var a: texture_2d<f32>;
@group(0) @binding(1) var b: texture_2d<f32>;
@group(0) @binding(2) var c: texture_2d<f32>;
@group(0) @binding(3) var d: texture_2d<f32>;
@vertex fn vs(@builtin(vertex_index) i: u32) -> @builtin(position) vec4f {
  return vec4f(f32(i & 1u) * 4.0 - 1.0, f32(i >> 1u) * 4.0 - 1.0, 0.0, 1.0);
}
@fragment fn fs_mip(@builtin(position) p: vec4f) -> @location(0) vec4f {
  let first = vec2i(p.xy) * 2;
  let last = min(first + 1, vec2i(textureDimensions(a)) - 1);
  return 0.25 * (textureLoad(a, first, 0) + textureLoad(a, vec2i(last.x, first.y), 0)
    + textureLoad(a, vec2i(first.x, last.y), 0) + textureLoad(a, last, 0));
}
@fragment fn fs_join(@builtin(position) p: vec4f) -> @location(0) vec4f {
  let at = vec2i(p.xy);
  return vec4f(textureLoad(a, at, 0).r, textureLoad(b, at, 0).r, textureLoad(c, at, 0).r, textureLoad(d, at, 0).r);
}`;

async function load(name) {
  const local=globalThis.localBundle?.[name]
  if(local){
    const bytes=Uint8Array.fromBase64 ? Uint8Array.fromBase64(local) : Uint8Array.from(atob(local),c=>c.charCodeAt(0))
    downloaded(bytes.length)
    return new Blob([bytes],{type:name.endsWith('.avif')?'image/avif':'application/octet-stream'})
  }
  const response = await fetch(name + '?v=19.4');
  if (!response.ok) throw Error(`${name}: HTTP ${response.status}`);
  if (loading && bytes < total && response.body && typeof TransformStream !== 'undefined') {
    const progress = new TransformStream({
      transform(chunk, controller) {
        downloaded(chunk.byteLength);
        controller.enqueue(chunk);
      },
    });
    return new Response(response.body.pipeThrough(progress), { headers: response.headers }).blob();
  }
  const blob = await response.blob();
  downloaded(blob.size);
  return blob;
}
const workers=[];
// Pipeline prewarming is optional. The main GPU device does all compilation
// inside a file:// bundle, avoiding a second context per material.
async function inWorker(job) {
 if(job!=='pipeline') throw Error('Unexpected worker task: '+job)
}
async function decode(name){
 if(name==='textures/closed-mouth.avif') return createImageBitmap(new ImageData(1,1))
 const image=await load(name)
 return createImageBitmap(image,{premultiplyAlpha:'none',colorSpaceConversion:'none'})
}
// Creates everything that lives on the GPU. Returns draw(), which renders one frame at the canvas size.
async function createRenderer(device, readback) {
  const { queue } = device;

  const images = TEXTURES.map(([, name, encoding]) => Promise.all((encoding ? [''] : ['-x', '-y', '-z', '-w'])
    .map(plane => decode(`textures/${name}${plane}.avif`))));
  const booting = core ?? boot();
  const cut = withGroom ? Promise.all([import('./groom.js'), load(mobile ? 'groom-mobile.bin' : 'groom.bin')]) : undefined;
  // Observe early rejections while fetching shaders. The awaits below report
  // errors through start(), which can distinguish a lost device from a bad asset.
  Promise.all([...images, booting, cut]).catch(() => {});
  const text = async name => [name, await (await load(`shaders/${name}.wgsl`)).text()];
  const fetched = Promise.all(['common', 'lighting', ...SHADERS].map(text));

  const { VERTEX, FRAGMENT } = GPUShaderStage;
  const { TEXTURE_BINDING, RENDER_ATTACHMENT, COPY_DST } = GPUTextureUsage;
  const image = (binding, sampleType = 'float') => ({ binding, visibility: FRAGMENT, texture: { sampleType } });
  const sampler = (binding, type) => ({ binding, visibility: FRAGMENT, sampler: { type } });
  const uniform = { binding: 0, visibility: VERTEX | FRAGMENT, buffer: { type: 'uniform' } };
  const shadowLayout = [uniform];
  const sceneLayout = [uniform, sampler(1, 'filtering'), sampler(2, 'comparison'), image(3, 'depth'),
    { binding: 7, visibility: VERTEX, buffer: { type: 'read-only-storage' } }, ...TEXTURES.map(([binding]) => image(binding))];
  // WGSL checks resources before specializing STUDIO. Supply the same
  // layout for the original portrait without loading a second skin map.
  if (!studio) sceneLayout.push(image(11), image(12));
  const pairLayout = [image(0), image(1)];
  const fillLayout = [image(0), image(1), image(2), image(3)];
  const bind = (entries, ...resources) => device.createBindGroup({ layout: device.createBindGroupLayout({ entries }),
    entries: resources.map((resource, binding) => ({ binding, resource })).filter(entry => entry.resource) });

  // Pipelines
  const sources = Object.fromEntries(await fetched);
  if (withGroom) {
    sources.shutter = sources.post + '\n' + sources.shutter;
    sources.lens = sources.lighting + sources.shutter + '\n' + sources.lens;
  }
  const pipeline = ({ file, ...rest }) => {
    const code = file === 'fill' ? FILL_SHADER : sources.common + (LIT.includes(file) ? sources.lighting : '') + sources[file];
    const constants = studio && ['skin', 'eye', 'hair', 'sss', 'post', 'shutter', 'lens'].includes(file) ? { STUDIO: 1 } : undefined;
    const description = { label: `${file} ${rest.entry ?? 'vs'}`, code, constants, ...rest };
    // Each warmup worker requests its own GPU device. Use just the rendering device on iOS.
    if (!mobile) inWorker('pipeline', description).catch(() => {}); // compile() reports the error
    return compile(device, description);
  };
  const attribute = (shaderLocation, offset, format) => ({ shaderLocation, offset, format });
  const vertexStream = { arrayStride: 24, attributes: [attribute(0, 0, 'float32x3'), attribute(1, 12, 'float32x3')] };
  const staticStream = { arrayStride: 16, attributes: [attribute(2, 0, 'float32x2'), attribute(3, 8, 'float32x2')] };
  const depthStencil = { format: 'depth32float', depthWriteEnabled: true, depthCompare: 'less' };
  const scene = { entry: 'fs', layouts: [sceneLayout], targets: [{ format: HDR }, { format: HDR }], depthStencil,
    multisample: { count: SAMPLES } };
  const over = { srcFactor: 'one', dstFactor: 'one-minus-src-alpha' };
  const blended = { format: HDR, blend: { color: over, alpha: over }, writeMask: 7 }; // rgb; alpha keeps what the skin stored there
  // Occlude the scattered skin light *after* diffusion at fine hair edges.
  // Scene alpha is the gain that fs_v applies when recombining the skin.
  const fibre = studio ? { format: HDR, blend: { color: over, alpha: { srcFactor: 'zero', dstFactor: 'one-minus-src-alpha' } } } : blended;
  const tear = { targets: [studio ? fibre : { format: HDR, blend: { color: over, alpha: over } }, blended],
    depthStencil: { ...depthStencil, depthWriteEnabled: false } };
  const canvasFormat = studio ? navigator.gpu.getPreferredCanvasFormat() : 'bgra8unorm';
  const screen = { layouts: [sceneLayout, pairLayout], targets: [{ format: HDR }] };
  const compiled = Promise.all([
    pipeline({ file: 'shadow', layouts: [shadowLayout], buffers: [vertexStream], depthStencil }),
    pipeline({ ...scene, file: 'background', depthStencil: { ...depthStencil, depthWriteEnabled: false, depthCompare: 'always' } }),
    pipeline({ ...scene, file: 'hair', primitive: { topology: 'triangle-strip' }, targets: [fibre, blended],
      depthStencil: { ...depthStencil, depthWriteEnabled: false } }),
    pipeline({ ...screen, file: 'sss', entry: 'fs_h' }),
    pipeline({ ...screen, file: 'sss', entry: 'fs_v' }),
    pipeline({ ...screen, file: 'post', entry: 'fs', targets: [{ format: canvasFormat }] }),
    ...MATERIALS.map(([file, entry], material) => pipeline({ ...scene, file, entry, buffers: [vertexStream, staticStream],
      ...material === TEAR && tear })),
  ]);

  // Textures, with mipmaps averaged on the GPU.
  const fill = (entry, encoding) => pipeline({ file: 'fill', entry, layouts: [fillLayout], targets: [{ format: 'rgba8unorm' + encoding }] });
  const [mipColor, mipDetail, join] = [fill('fs_mip', '-srgb'), fill('fs_mip', ''), fill('fs_join', '')];
  const textures = TEXTURES.map(async ([, name, encoding], i) => {
    const planes = await images[i];
    const size = [planes[0].width, planes[0].height];
    const mipLevelCount = 32 - Math.clz32(Math.max(...size));
    const texture = device.createTexture({ label: name, size, mipLevelCount, format: 'rgba8unorm' + encoding,
      usage: TEXTURE_BINDING | RENDER_ATTACHMENT | COPY_DST });
    const encoder = device.createCommandEncoder();
    const level = baseMipLevel => texture.createView({ baseMipLevel, mipLevelCount: 1 });
    const draw = (pipeline, to, from) => {
      const pass = encoder.beginRenderPass({ colorAttachments: [{ view: level(to), loadOp: 'clear', storeOp: 'store' }] });
      pass.setPipeline(pipeline);
      pass.setBindGroup(0, bind(fillLayout, ...from));
      pass.draw(3);
      pass.end();
    };
    const copy = (source, texture) => {
      queue.copyExternalImageToTexture({ source }, { texture }, size);
      source.close();
    };
    const temporary = [];
    if (encoding) copy(planes[0], texture);
    else {
      const parts = planes.map(plane => {
        const part = device.createTexture({ size, format: 'r8unorm', usage: TEXTURE_BINDING | RENDER_ATTACHMENT | COPY_DST });
        temporary.push(part);
        copy(plane, part);
        return part;
      });
      draw(await join, 0, parts.map(part => part.createView()));
    }
    const mip = await (encoding ? mipColor : mipDetail);
    for (let i = 1; i < mipLevelCount; i++) draw(mip, i, Array(4).fill(level(i - 1)));
    queue.submit([encoder.finish()]);
    for (const part of temporary) part.destroy();
    return texture.createView();
  });

  // Buffers. The core never moves its own, so WASM memory is uploaded as it is.
  const surfaces = Promise.all([Promise.all(textures), compiled]);
  surfaces.catch(() => {}); // awaited alongside groomReady after booting
  core = await booting;
  const { memory, avatar_buffer, avatar_buffer_len } = core;
  const buffer = (kind, usage) => device.createBuffer({ size: avatar_buffer_len(kind), usage: usage | GPUBufferUsage.COPY_DST });
  const frame = buffer(FRAME, GPUBufferUsage.UNIFORM);
  const vertices = buffer(VERTICES, GPUBufferUsage.VERTEX | (withGroom ? GPUBufferUsage.COPY_SRC | GPUBufferUsage.STORAGE : 0));
  const statics = buffer(STATICS, GPUBufferUsage.VERTEX);
  const indices = buffer(INDICES, GPUBufferUsage.INDEX);
  const strands = buffer(STRANDS, GPUBufferUsage.STORAGE);
  const upload = (buffer, kind) => queue.writeBuffer(buffer, 0, memory.buffer, avatar_buffer(kind), avatar_buffer_len(kind));
  upload(statics, STATICS);
  upload(indices, INDICES);
  const strandCount = avatar_buffer_len(STRANDS) / STRAND_BYTES;

  // The GNM deformer already uploads all skin vertices. Use those same
  // vertices for lashes, brows and peach fuzz instead of a second stream.
  let poseFibres;
  if (withGroom && !recovering && new URLSearchParams(location.search).get('fibres') !== 'cpu') {
    try {
      if (avatar_buffer_len(ROOTS) !== strandCount*144) throw Error('Wrong facial hair layout');
      const module = device.createShaderModule({label:'Facial hair anchors',code:sources.fibres});
      const compute = await device.createComputePipelineAsync({
        label:'Pose facial hair',layout:'auto',compute:{module,entryPoint:'pose_fibres'},
      });
      const roots = buffer(ROOTS,GPUBufferUsage.STORAGE);
      upload(roots,ROOTS);
      const group = device.createBindGroup({layout:compute.getBindGroupLayout(0),
        entries:[vertices,roots,strands].map((buffer,binding)=>({binding,resource:{buffer}}))});
      poseFibres = encoder => {
        const pass = encoder.beginComputePass({label:'Pose facial hair'});
        pass.setPipeline(compute);
        pass.setBindGroup(0,group);
        pass.dispatchWorkgroups(Math.ceil(strandCount/64));
        pass.end();
      };
    } catch (error) {
      console.warn('Using CPU facial hair',error);
    }
  }
  core.avatar_gpu_fibres(poseFibres ? 1 : 0);

  const shadowMap = device.createTexture({ size: [2048, 2048], format: 'depth32float',
    usage: RENDER_ATTACHMENT | TEXTURE_BINDING }).createView();
  const anisotropic = device.createSampler({ addressModeU: 'repeat', addressModeV: studio ? 'repeat' : 'clamp-to-edge',
    magFilter: 'linear', minFilter: 'linear',
    mipmapFilter: 'linear', maxAnisotropy: 8 });
  const comparison = device.createSampler({ compare: 'less', magFilter: 'linear', minFilter: 'linear' });
  const groomReady = cut?.then(([{ createGroom }, packet]) =>
    createGroom(device, { packet, pipeline, scene, shadowLayout, bind, vertexStream, pairLayout, mobile, frame, recovering,
      source:sources.common+sources.lighting+sources.groom+sources.groom_light, pose: buffer(GROOM, GPUBufferUsage.UNIFORM) }));
  const [[views, [shadowPipeline, background, hair, blurAcross, blurDown, post, ...materials]], groom] =
    await Promise.all([surfaces, groomReady]);
  loading?.update('Setting up the renderer…');
  const byBinding = [{ buffer: frame }, anisotropic, comparison, shadowMap];
  byBinding[7] = { buffer: strands };
  TEXTURES.forEach(([binding], i) => { byBinding[binding] = views[i]; });
  if (!studio) byBinding[11] = byBinding[4];
  const shadowBindings = bind(shadowLayout, { buffer: frame });
  const sceneBindings = bind(sceneLayout, ...byBinding);
  // Screen-space taps must stop at the edge, including the first pixel
  // of a close-up. The repeating material sampler wraps into the shirt.
  byBinding[1] = device.createSampler({ minFilter: 'linear', magFilter: 'linear', mipmapFilter: 'linear' });
  const screenBindings = bind(sceneLayout, ...byBinding);

  // Passes
  const opaque = [], tears = [];
  const list = new Uint32Array(memory.buffer, avatar_buffer(DRAWS), avatar_buffer_len(DRAWS) / 4);
  for (let i = 0; i < list.length; i += 4) {
    if (!list[i + 2]) continue;
    (list[i] === TEAR ? tears : opaque).push({ pipeline: materials[list[i]], first: list[i + 1], count: list[i + 2] });
  }
  const shadows = opaque.map(part => ({ ...part, pipeline: shadowPipeline }));
  const drawParts = (pass, parts) => {
    for (let i = 0; i < parts.length; i++) {
      pass.setPipeline(parts[i].pipeline);
      pass.drawIndexed(parts[i].count, 1, parts[i].first);
    }
  };
  const drawShadow = pass => {
    pass.setBindGroup(0, shadowBindings);
    pass.setVertexBuffer(0, vertices);
    pass.setIndexBuffer(indices, 'uint32');
    drawParts(pass, shadows);
    groom?.shadow(pass);
  };
  const drawScene = (pass, subjectOnly) => {
    pass.setBindGroup(0, sceneBindings);
    pass.setVertexBuffer(0, vertices);
    pass.setVertexBuffer(1, statics);
    pass.setIndexBuffer(indices, 'uint32');
    // With DOF the clear, transparent samples belong to the matte.
    // The final lens pass evaluates the wall once, behind that matte.
    if (!subjectOnly) {
      pass.setPipeline(background);
      pass.draw(3);
    }
    drawParts(pass, opaque);
    // The studio lid shadow must stay behind the lashes. Blending it
    // over a hair would restore the scattered light under the strand.
    if (studio) drawParts(pass, tears);
    groom?.draw(pass);
    pass.setPipeline(hair);
    pass.draw(14, strandCount);
    if (!studio) drawParts(pass, tears);
  };
  const drawScreen = (pipeline, pair) => pass => {
    pass.setPipeline(pipeline);
    pass.setBindGroup(0, screenBindings);
    pass.setBindGroup(1, pair);
    pass.draw(3);
  };

  const presenter = readback ? (await import('./presenter.js')).createPresenter(device,canvas,canvasFormat) : null;
  const context = presenter || canvas.getContext('webgpu');
  if (!presenter) context.configure({ device, format: canvasFormat, alphaMode: 'premultiplied' });
  const depthAttachment = (view, depthStoreOp) => ({ view, depthStoreOp, depthLoadOp: 'clear', depthClearValue: 1 });
  let targets = [], passes, output, width, height, postInputs, compositeTargets;
  const resize = (size = canvas) => {
    ({ width, height } = size);
    for (const target of targets) target.destroy();
    targets = [];
    const target = (format, usage, sampleCount) => {
      const texture = device.createTexture({ size: [width, height], format, sampleCount, usage: RENDER_ATTACHMENT | usage });
      targets.push(texture);
      return texture.createView();
    };
    // The full-resolution hair pass can load the opaque scene depth. Other
    // multisampled targets need no storage beyond the current pass.
    const multisampled = format => target(format, GPUTextureUsage.TRANSIENT_ATTACHMENT ?? 0, SAMPLES);
    const resolved = () => target(HDR, TEXTURE_BINDING);
    const [color, skin, across] = [resolved(), resolved(), resolved()];
    const store = view => ({ view, loadOp: 'clear', storeOp: 'store' });
    const resolve = resolveTarget => SAMPLES === 1 ? store(resolveTarget)
      : { view: multisampled(HDR), resolveTarget, loadOp: 'clear', storeOp: 'discard' };
    output = store();
    postInputs = bind(pairLayout, color, skin);
    if (groom) compositeTargets = { label: 'Scalp composite', colorAttachments:
      [color, skin].map(view => ({ view, loadOp: 'load', storeOp: 'store' })) };
    motion?.resize(width,height,targets,color,skin);
    const sceneColor = resolve(color);
    const depth = depthAttachment(groom ? target('depth32float',TEXTURE_BINDING,SAMPLES) : multisampled('depth32float'), 'discard');
    groom?.setScene(width,height,sceneColor.view,depth);
    lens?.resize(across,depth.view,color,skin);
    passes = [
      [{ colorAttachments: [], depthStencilAttachment: depthAttachment(shadowMap, 'store') }, drawShadow],
      [{ colorAttachments: [sceneColor, resolve(skin)], depthStencilAttachment: depth }, drawScene],
      [{ colorAttachments: [store(across)] }, drawScreen(blurAcross, bind(pairLayout, color, skin))],
      [{ colorAttachments: [store(skin)] }, drawScreen(blurDown, bind(pairLayout, color, across))],
      [{ colorAttachments: [output] }, drawScreen(post, postInputs)],
    ];
  };

  const commands = [];
  // The spare w before frame.params is sh[8].w in common.wgsl. The
  // studio cut and its indirect shadow switch on and off together.
  const uniforms = new Float32Array(memory.buffer, avatar_buffer(FRAME), avatar_buffer_len(FRAME) / 4);
  const cueFrame = new Float32Array(uniforms.length);
  const skinPose = groom && new Float32Array(memory.buffer, avatar_buffer(VERTICES), avatar_buffer_len(VERTICES) / 4);
  const cutPose = groom && new Float32Array(memory.buffer, avatar_buffer(GROOM), avatar_buffer_len(GROOM) / 4);
  let lens;
  let motion;
  if (groom) {
    try {
      const { createMotion } = await import('./motion.js');
      motion = await createMotion({device, pipeline, bind, buffer, shaderLayout:shadowLayout, screen, canvasFormat, attribute,
        frame, vertices, indices, parts:opaque, input, uniforms, cutPose, vertexKind:VERTICES, enabled:()=>blur});
    } catch (error) {
      console.warn('Motion blur unavailable',error);
    }
    document.documentElement.toggleAttribute('data-motion',!!motion);
    try {
      const { createLens, depthSource } = await import('./lens.js?v=19.4');
      sources.lens = depthSource(SAMPLES) + sources.lens;
      lens = await createLens({device,pipeline,bind,screen,motion,canvasFormat,uniforms,cutPose,input,samples:SAMPLES});
    } catch (error) {
      console.warn('Depth of field unavailable',error);
    }
    document.documentElement.toggleAttribute('data-lens',!!lens);
  }
  for (const worker of workers.splice(0)) worker.terminate();
  let transfer;
  let posed = false;
  const draw = (plate = null, now = performance.now(), hold = false) => {
    const refresh = !hold || !posed;
    if (!plate && (canvas.width !== width || canvas.height !== height)) resize();
    const focus = !!lens && !plate && lensSettings.mode !== 'off' && Math.max(width,height) > 1;
    lens?.prepare(focus ? lensSettings.aperture : 0,now,viewportCrop.scale,skinPose);
    if (groom) uniforms[99] = 1;
    // Keep the original WASM lights intact for playback and stills.
    if (opening && !plate) {
      const elapsed = lightsAt === undefined ? 0 : Math.max(0,now-lightsAt);
      if (elapsed >= 1480 || input[12] > 0) opening = false;
      else queue.writeBuffer(frame,0,openingLights(cueFrame,uniforms,elapsed));
    }
    if (!opening && !plate && softEnabled) queue.writeBuffer(frame,0,softLights(cueFrame,uniforms));
    else if (!opening || plate) upload(frame, FRAME);
    if (refresh) {
      upload(vertices, VERTICES);
      if (!poseFibres) upload(strands, STRANDS);
      posed = true;
    }
    if (groom) {
      cutPose[19] = groom.prepare(width,height,plate,cutPose,focus,uniforms,input[4],!refresh,skinPose);
      upload(groom.pose, GROOM);
    }
    output.view = plate?.view ?? context.getCurrentTexture().createView();
    const encoder = device.createCommandEncoder();
    if (refresh) poseFibres?.(encoder);
    groom?.light(encoder);
    const moving = motion?.prepare(encoder, plate, drawScreen);
    for (let i = 0; i < passes.length; i++) {
      let render = passes[i][1];
      if (i === passes.length - 1) {
        if (focus) {
          // Save the unobstructed face and its depth before the groom
          // can reuse the MSAA depth buffer. Blur both layers separately.
          lens.body(encoder,drawScreen,postInputs,!!moving);
          groom.renderLayer(encoder, sceneBindings, vertices, indices, opaque);
          render = lens.render(encoder,drawScreen,!!moving,groom.lensInputs);
        } else {
          groom?.composite(encoder, compositeTargets, screenBindings);
          if (moving) render = moving;
        }
      }
      const pass = encoder.beginRenderPass(passes[i][0]);
      render(pass,focus);
      pass.end();
      if (!focus && passes[i][1] === drawScene) groom?.renderLayer(encoder, sceneBindings, vertices, indices, opaque);
    }
    if (plate) encoder.copyTextureToBuffer({ texture: plate.texture }, plate.destination, [width, height]);
    if (!plate) presenter?.copy(encoder);
    commands[0] = encoder.finish();
    queue.submit(commands);
    transfer = presenter && !plate ? presenter.present() : null;
  };
  if (groom) draw.hairTiming = groom.timing;
  if (groom) draw.capture = async () => {
    const { expose } = await import('./portrait.js');
    const raw = await pipeline({ ...screen, file: 'post', entry: 'fs' });
    resize({ width: 900, height: 1200 });
    const outputPass = passes.at(-1);
    const display = outputPass[1];
    outputPass[1] = drawScreen(raw, postInputs);
    try {
      return await expose(device, input, plate => { core.avatar_update(0); draw(plate); });
    } finally {
      outputPass[1] = display;
    }
  };
  draw.done = () => transfer || queue.onSubmittedWorkDone();
  return draw;
}

// The studio normally renders at display resolution. Only a lost iOS device
// triggers the lower pixel budget for the replacement GPU context.
const STEP = 0.85;
const adaptive = !studio;
// The parent selects the lens, then composes the shot across the whole window.
// Offset in clip space so shadows, pupils and perspective stay in model space.
// Reapply after the WASM projection is rebuilt, never to the preceding crop.
const viewportCrop = { scale: 1, x: 0, y: 0 }
function cropProjection() {
  const {scale,x,y} = viewportCrop
  if (scale===1 && x===0 && y===0) return
  const m = new Float32Array(core.memory.buffer,core.avatar_buffer(FRAME),102)
  for (let i=0; i<16; i+=4) {
    m[i] = m[i]*scale + 2*x*m[i+3]
    m[i+1] = m[i+1]*scale - 2*y*m[i+3]
  }
  m[101] *= scale
}

let recovering = false;
let pace = 1000 / 60, interval = pace, scale = 1, gpuTime = Infinity, samples = 0, submitted = 0, measuring = false, frames = 0;
function measured() {
  measuring = false;
  if (!adaptive) return;
  gpuTime = Math.min(gpuTime, performance.now() - submitted); // the minimum ignores main thread hiccups
  if (++samples < 10) return;
  const share = gpuTime / interval;
  if (share > 0.8 && pace > 1.15 * interval && scale > 0.6) scale *= STEP;
  else if (share < 0.6 * STEP * STEP && scale < 1) scale = Math.min(1, scale / STEP);
  samples = 0;
  gpuTime = Infinity;
}

// The view glides after its goal: closely while dragging, and slower after a throw, whose goal continues the last motion. Left alone,
// it returns to the front unless the viewer has zoomed in to look at something.
const FOLLOW = 20, GLIDE = 5, RETURN = 0.7; // per second
const pointers = new Map(); // that hold the head
const clampPitch = pitch => Math.min(0.6, Math.max(-0.6, pitch));
// Render the requested camera before revealing the canvas.
const requested = new URLSearchParams(location.search);
function preset(name,lo,hi,fallback){
  const x = parseFloat(requested.get(name))
  return x>=lo && x<=hi ? x : fallback
}
export const view = { yaw: preset('yaw',-3.15,3.15,0), pitch: preset('pitch',-.55,.55,-.11),
  zoom: preset('zoom',.17,4,1.152), panY: 0 };
const goal = { ...view };
const speed = { yaw: 0, pitch: 0 }; // radians per second
let released = 0; // when the viewer let go. Infinity: he stays as he is
// Turns him the short way, and keeps him there until the viewer drags.
export function turnTo(yaw, pitch, zoom) {
  const turn = 2 * Math.PI;
  Object.assign(goal, { yaw: yaw - turn * Math.round((yaw - view.yaw) / turn), pitch, zoom });
  released = Infinity;
}
function steer(now, dt) {
  if (studio) {
    Object.assign(view, goal);
    return;
  }
  const held = pointers.size > 0;
  const rate = 1 - Math.exp(-dt * (held ? FOLLOW : GLIDE));
  if (!held && now - released > 2500 && goal.zoom < 1.2) {
    const back = Math.exp(-dt * RETURN);
    goal.yaw *= back;
    goal.pitch *= back;
  }
  const yaw = (goal.yaw - view.yaw) * rate, pitch = (goal.pitch - view.pitch) * rate;
  view.yaw += yaw;
  view.pitch += pitch;
  view.zoom += (goal.zoom - view.zoom) * (1 - Math.exp(-dt * FOLLOW));
  speed.yaw = yaw / dt;
  speed.pitch = pitch / dt;
}

// Set by talk.js: whether a conversation is open, and whether he looks the user in the eye because it is not his turn to speak.
export const conversation = { active: false, attentive: false };

let draw; // missing while there is no GPU device
let core;
export let input; // buffer kind 6
export let guide; // buffer kind 7: leads his head and face
export const beforeFrame = new Set(); // functions to call before each update with its time, such as one that writes the guide
export const afterFrame = new Set(); // notified when the GPU finishes a submitted frame
// A paused scrub can request a single new sample without restarting either clock.
export const movement = { paused: false, sample: false };
let last = 0;
let capturing = false;
export async function renderPortrait() {
  if (capturing || !draw?.capture || input[12]) throw Error('Stop playback before capturing Portrait F');
  capturing = true;
  try {
    return await draw.capture();
  } finally {
    capturing = false;
  }
}

export function frame(now) {
  if (capturing) return;
  const elapsed = studio && !last ? 1000 / 60 : Math.max(1, now - last);
  last = now;
  if (elapsed < 250) pace += (elapsed - pace) * 0.05; // longer means loading or a hidden tab
  interval = Math.min(interval, pace); // slow frames must not relax the budget
  steer(now, elapsed / 1000);
  const ratio = recovering && mobile
    ? Math.min(devicePixelRatio, Math.sqrt(1000000 / Math.max(1,canvas.clientWidth*canvas.clientHeight)))
    : Math.min(Math.max(1.35,devicePixelRatio) * scale,Math.sqrt(limitPixels / Math.max(1,canvas.clientWidth*canvas.clientHeight)));
  input[0] = Math.max(1, Math.round(canvas.clientWidth * ratio));
  input[1] = Math.max(1, Math.round(canvas.clientHeight * ratio));
  input[2] = view.yaw;
  input[3] = view.pitch;
  input[4] = view.zoom;
  if (studio) input[input.length - 1] = view.panY;
  if (conversation.attentive) {
    input[5] = input[6] = 0;
    input[7] = 1;
  }
  if (canvas.width !== input[0]) canvas.width = input[0];
  if (canvas.height !== input[1]) canvas.height = input[1];
  for (const prepare of beforeFrame) prepare(now);
  const hold = movement.paused && !movement.sample;
  if (hold) {
    core.avatar_reframe();
  } else {
    const dt = movement.paused ? 0 : elapsed / 1000;
    if (idleSampler && input[9] === 3 && input[12] < 1) {
      idleTime += Math.min(dt, .1);
      idleSampler(idleTime, guide, input, !pointers.size);
    }
    core.avatar_update(dt);
    movement.sample = false;
  }
  cropProjection();
  const start = performance.now();
  draw(null,now,hold);
  window.dispatchEvent(new Event("lin-frame"))
  if (!adaptive || measuring || ++frames % 8) return;
  measuring = true;
  submitted = start;
  draw.done().then(measured);
}
// Keep at most one studio frame waiting behind the one being rendered.
// Allowing a burst until the oldest frame ages out leaves gaps in the pose
// timestamps when the queue drains. Sample the latest time on the next tick.
const started = []; // when each unfinished frame was
export let drawing = 0; // milliseconds until a frame is finished, on average
function loop(now) {
  requestAnimationFrame(loop);
  if (capturing || !draw || starting || document.hidden) return;
  if (studio ? started.length >= (mobile ? 1 : 2) : started.length > 2 && performance.now() - started[0] > 90) return;
  const start = performance.now();
  frame(now);
  started.push(start);
  const current = draw;
  current.done().then(() => {
    if (current !== draw) return;
    const end = performance.now();
    const cost = end - started.shift();
    drawing += (cost - drawing) * 0.1;
    current.hairTiming?.(now, cost, end);
    for (const notify of afterFrame) notify(end);
  }, () => {
    // The device loss handler owns recovery. Never change a replacement queue.
    if (current === draw) started.shift();
  });
}

// Right-drag reframes Claudia vertically. Left-drag orbits and pinch zooms.
if (studio) canvas.addEventListener('contextmenu', event => event.preventDefault());
const spread = () => {
  const [a, b] = pointers.values();
  return Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
};
const zoomBy = factor => { goal.panY=0;goal.zoom = Math.min(4, Math.max(studio ? .176 : .7, goal.zoom * factor)); };
canvas.onpointerdown = event => {
  canvas.setPointerCapture(event.pointerId);
  pointers.set(event.pointerId, event);
  if (studio) { if (input) input[7] = 0; return; }
  view.yaw %= 2 * Math.PI; // so that the way back is never longer than a turn
  goal.yaw = view.yaw; // catches a gliding head
  goal.pitch = view.pitch;
};
canvas.onpointermove = event => {
  if (!input) return;
  input[5] = event.clientX / canvas.clientWidth * 2 - 1;
  input[6] = 1 - event.clientY / canvas.clientHeight * 2;
  input[7] = Number(!studio || (event.pointerType === 'mouse' && !event.buttons));
  const previous = pointers.get(event.pointerId);
  if (!previous) return;
  const before = pointers.size > 1 && spread();
  pointers.set(event.pointerId, event);
  if (before) return zoomBy(spread() / before);
  if (studio && (event.buttons & 2)) {
    const dy = (event.clientY - previous.clientY) / (canvas.clientHeight * goal.zoom);
    goal.panY = Math.max(-.45, Math.min(.45, goal.panY + dy));
    return;
  }
  goal.yaw += (event.clientX - previous.clientX) * 0.005;
  goal.pitch = clampPitch(goal.pitch + (event.clientY - previous.clientY) * 0.005);
};
canvas.onpointerup = canvas.onpointercancel = canvas.onlostpointercapture = event => {
  if (!pointers.has(event.pointerId)) return;
  pointers.delete(event.pointerId);
  if (!studio) {
    released = last;
    goal.yaw = view.yaw + speed.yaw / GLIDE;
    goal.pitch = clampPitch(view.pitch + speed.pitch / GLIDE);
  }
  if (input && event.pointerType !== 'mouse') input[7] = 0;
};
canvas.onpointerleave = () => { if (input) input[7] = 0; };
canvas.addEventListener('wheel', event => {
  event.preventDefault();
  zoomBy(Math.exp(-event.deltaY * (event.ctrlKey ? 0.01 : 0.002))); // ctrl: trackpad pinch in Chrome
}, { passive: false });
let pinched = 1; // trackpad pinch in Safari; touch pinches arrive as pointers
addEventListener('gesturestart', event => { event.preventDefault(); pinched = 1; }, { passive: false });
addEventListener('gesturechange', event => {
  event.preventDefault();
  if (!pointers.size) zoomBy(event.scale / pinched);
  pinched = event.scale;
}, { passive: false });

async function boot() {
  const {instance:{exports}}=await WebAssembly.instantiate(await (await load('avatar.wasm')).arrayBuffer())
  exports.avatar_init()
  const {memory,avatar_buffer,avatar_buffer_len}=exports
  input=new Float32Array(memory.buffer,avatar_buffer(INPUT),avatar_buffer_len(INPUT)/4)
  input[9]=1
  guide=new Float32Array(memory.buffer,avatar_buffer(GUIDE),avatar_buffer_len(GUIDE)/4)
  return exports
}
// Only arm recovery once the first frame settles. Never run two initializers
// at once or restart indefinitely if a replacement device is also lost.
let starting = false;
function stopped(error) {
  draw = undefined;
  for (const worker of workers.splice(0)) worker.terminate();
  canvas.classList.remove('ready');
  if (loading) loading.fail(error);
  else {
    const notice = document.querySelector('p[role=alert]');
    notice.hidden = false;
    notice.textContent = `三维加载失败。请在支持 WebGPU 且已开启硬件加速的浏览器里打开。\n${error.message}`;
    window.dispatchEvent(new Event("lin-error"))
  }
  console.error(error);
}
async function recover(info) {
  draw = undefined;
  started.length = 0;
  for (const worker of workers.splice(0)) worker.terminate();
  if (recovering) {
    stopped(Error('The graphics device stopped twice. Close other tabs and retry.'));
    return;
  }
  recovering = true;
  console.warn('Restoring the graphics device',info.message);
  canvas.getContext('webgpu')?.unconfigure();
  if (document.hidden) await new Promise(resolve => document.addEventListener('visibilitychange',resolve,{once:true}));
  await start();
}
async function start() {
  starting = true;
  draw = undefined;
  const notice = document.querySelector('p[role=alert]');
  let device, loss;
  try {
    loading?.update(core ? 'Reconnecting to the GPU…' : 'Starting WebGPU…');
    if (!isSecureContext) throw Error('WebGPU needs a secure page. Open this one over https or from localhost');
    if (!navigator.gpu) throw Error('WebGPU is unavailable. Try a current browser with hardware acceleration enabled.');
    const adapter = await navigator.gpu.requestAdapter({ powerPreference: 'high-performance' });
    if (!adapter) throw Error('WebGPU could not access the GPU. Check browser hardware acceleration and retry.');
    const appGpu = adapter.info || {}
    if (mobile) limitPixels=1080000
    const software = appGpu.isFallbackAdapter || /swiftshader|llvmpipe/i.test([appGpu.architecture,appGpu.description].join(' '));
    if (software) limitPixels=window.manualReview ? 2200000 : 1050000;
    device = await adapter.requestDevice();
    device.lost.then(info => { loss = info; });
    device.addEventListener('uncapturederror',e=>console.error(e.error.message))
    const renderer = await createRenderer(device, software);
    draw = renderer;
    loading?.update('Rendering the first frame…');
    frame(performance.now());
    await draw.done();
    if (loss) return recover(loss);
    device.lost.then(info => { if (draw === renderer) return recover(info); });
    if (opening) lightsAt ??= performance.now();
    canvas.classList.add('ready');
    loading?.update(null);
  } catch (error) {
    if (loss) return recover(loss);
    device?.destroy();
    stopped(error);
  }
  starting = false;
  notice.hidden = !!draw || !!loading;
  if (button) button.parentElement.hidden = !draw || !navigator.mediaDevices;
}

// Keep the studio at rest until the camera or the pose changes. Present
// exactly one submitted frame at a time, even on a software adapter.
let dirty=true, running=false, lastPose=0, speedTimer=0
const pause=()=>{running=false;movement.paused=true}
const wake=()=>{dirty=true}
const animate=now=>{
 requestAnimationFrame(animate)
 if(document.hidden||window.stageHidden||window.manualReview||!draw||starting||presenting)return
 if(!dirty&&!running)return
 if(running&&now-lastPose<1000/30&&!dirty)return
 dirty=false;lastPose=now
 present(now).catch(stopped)
}
let presenting=null, presetId=0
async function present(now=performance.now()){
 if(!draw)return
 if(presenting)await presenting
 const detail={presetId,...viewportCrop}
 frame(now)
 presenting=draw.done()
 await presenting
 presenting=null
 window.dispatchEvent(new CustomEvent('lin-painted',{detail}))
}
const select=(yaw,pitch=0,zoom=1)=>{
 turnTo(yaw,pitch,zoom)
 goal.panY=0
 wake()
 return ++presetId
}
async function shot(yaw,pitch,zoom){
 select(yaw,pitch,zoom)
 if (view.yaw!==goal.yaw||view.pitch!==goal.pitch||view.zoom!==goal.zoom||movement.sample)await present()
 await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
 const geometry=core.avatar_buffer_len(VERTICES)/24
 return {width:input[0],height:input[1],yaw:input[2],pitch:input[3],zoom:input[4],geometry,triangles:core.avatar_buffer_len(INDICES)/12,facial:core.avatar_buffer_len(STRANDS)/128}
}
if(window.enterStudio) await window.enterStudio
await start()
if(draw){
 motionBlur(false)
 pause()
 window.lin={shot,select,view,goal,input,guide,movement,present,wake,
   softLight(enabled) {
     softEnabled=!!enabled
     wake()
   },
   crop(scale,x,y) {
     if (![scale,x,y].every(Number.isFinite)) return
     Object.assign(viewportCrop,{scale,x,y})
     wake()
   },
   play(active){
     running=active;movement.paused=!active;input[9]=active?0:1
     movement.sample=true
     wake()
   },
   expression(blink,smile=0){
     pause();input[9]=2;input[28]=input[29]=blink
     input[48]=input[49]=smile;movement.sample=true;wake()
   }
 }
 for(const event of ['pointermove','pointerup','wheel','gesturechange'])canvas.addEventListener(event,e=>{if(event!=='pointermove'||e.buttons||pointers.size)wake()})
 window.addEventListener('resize',wake)
 document.addEventListener('visibilitychange',wake)
 window.dispatchEvent(new Event('lin-ready'))
 requestAnimationFrame(animate)
}
