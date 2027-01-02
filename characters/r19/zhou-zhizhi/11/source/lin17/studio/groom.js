// Modified for Lin Xu. Based on super-real by David Dalcu. See NOTICE.
// Track the display cadence as well as mean FPS. A 120 Hz screen can
// miss regular presents even while the average is well above 60 FPS.
export function hairBudget(initial = 1) {
  let fraction = initial;
  const intervals = [], costs = [];
  let start, previous, spare = 0;
  let raisedAt = -Infinity, blockedScale = Infinity, retryAt = 0;
  return (now, cost) => {
    if (previous === undefined || now - previous > 500) {
      start = previous = now;
      intervals.length = costs.length = spare = 0;
      raisedAt = -Infinity;
      retryAt = 0;
      return fraction;
    }
    intervals.push(now - previous);
    previous = now;
    costs.push(cost);
    const elapsed = now - start;
    if (elapsed >= 800) {
      // A low percentile rejects both isolated short callbacks and dropped
      // frames. Only change resolution under sustained GPU pressure.
      intervals.sort((a,b) => a-b);
      const period = Math.min(1000/60, Math.max(1000/240, intervals[Math.floor(intervals.length*.2)]));
      const ms = elapsed / intervals.length;
      const late = intervals.filter(dt => dt > period*1.5).length;
      // A single cheap frame is a poor predictor of sustained headroom.
      // Account for the next layer's pixel count before reallocating it.
      costs.sort((a,b) => a-b);
      const light = costs[Math.floor(costs.length*.25)];
      const heavy = costs[Math.floor(costs.length*.75)];
      const next = Math.min(1, fraction + .125);
      const projected = heavy * (next/fraction)**2;
      if ((ms > period*1.11 || late > intervals.length*.07) && light > period*.78) {
        // A failed increase means this size is marginal. Leave lower
        // levels available while it cools down to avoid repeated rebuilds.
        if (now - raisedAt < 1800) {
          blockedScale = fraction;
          retryAt = now + 12000;
        }
        raisedAt = -Infinity;
        fraction = Math.max(.5, fraction - (ms > period*1.56 ? .25 : .125));
        spare = 0;
      } else if (next > fraction && (next < blockedScale || now >= retryAt)
                 && ms < period*1.065 && projected < period*.82) {
        if (++spare >= 2) {
          fraction = next;
          raisedAt = now;
          spare = 0;
        }
      } else spare = 0;
      start = now;
      intervals.length = costs.length = 0;
    }
    // Quantized sizes avoid reallocating the hair buffers on every frame.
    return fraction;
  };
}

import { decodePacket } from './packets.js';
import { bobDynamics } from './hair-dynamics.js';

// Eight bytes per control. The last byte holds a material at the root
// and the motion coordinate at subsequent knots.
const fullSamples = [19, 41], compactSamples = [13, 29];
const BOB6 = 0x36424f42, BOB7 = 0x37424f42;

// Portraits use every point without changing the live view's zoom hysteresis.
export function curveLod(adaptive) {
  let reduced = false;
  return (zoom, plate) => {
    if (plate) return false;
    reduced = adaptive && zoom < (reduced ? 1.65 : 1.5);
    return reduced;
  };
}

// Count completed frames like the FPS display. Two slow windows prevent a
// single long frame from costing a whole level of detail. Never bounce back
// and forth, and keep an explicit selection across WebGPU device recovery.
export function startupDensity(requested) {
  const levels = [30, 50, 75, 100];
  let manual = levels.includes(requested);
  let percent = manual ? requested : 100;
  let scaleLimit = 1;
  let ready, start, frames, slow;
  function reset() {
    ready = start = undefined;
    frames = slow = 0;
  }
  reset();
  return {
    levels, reset,
    get percent() { return percent },
    get scaleLimit() { return scaleLimit },
    get reduced() { return !manual && percent < 100 },
    select(value) {
      if (!levels.includes(value)) return;
      manual = true;
      percent = value;
      scaleLimit = 1;
      reset();
    },
    sample(end, autoScale) {
      const minimum = percent === levels[0];
      if (minimum ? !autoScale || scaleLimit === .3 : manual) return false;
      // Let the opening lights and the first resolution adjustments settle.
      ready ??= end + 1600;
      if (end < ready) return false;
      if (start === undefined) { start = end; return false; }
      frames++;
      const elapsed = end - start;
      if (elapsed < 1200) return false;
      slow = frames * 1000 < 15 * Math.floor(elapsed) ? slow + 1 : 0;
      start = end;
      frames = 0;
      if (slow < 2) return false;
      slow = 0;
      // Only after reaching minimum density may Auto go below half size.
      if (minimum) {
        scaleLimit = scaleLimit === 1 ? .4 : .3;
        return false;
      }
      percent = levels[levels.indexOf(percent)-1];
      return true;
    },
  };
}

const strandChoice = startupDensity(Number(new URLSearchParams(globalThis.location?.search).get('strands')));
globalThis.document?.addEventListener('visibilitychange', strandChoice.reset);

// Build a small CPU lookup for the opaque ribbons. Store each strand's
// maximum segment length (in mm, rounded up) in the spare slot bits so a
// point can be rejected only when its two neighbours also miss the view.
export function ribbonIndex(ribbons, slots, clip, count, samples, pool) {
  const pos = new Int16Array(ribbons);
  const x = new Float32Array(pool), z = new Float32Array(pool);
  let p = clip*6;
  for (let i=1;i<slots.length;i++) {
    const n=samples[+(i>count)];
    let cx=pos[p], cz=pos[p+2], max2=0;
    p+=6;
    for (let k=1;k<n;k++,p+=6) {
      const dx=pos[p]-pos[p-6], dy=2*(pos[p+1]-pos[p-5]), dz=pos[p+2]-pos[p-4];
      max2=Math.max(max2,dx*dx+dy*dy+dz*dz);
      cx+=pos[p];
      cz+=pos[p+2];
    }
    slots[i]=(slots[i]&65535) | (Math.ceil(Math.sqrt(max2)/128)<<16);
    if (i<=pool) {
      x[i-1]=cx/(128*n);
      z[i-1]=cz/(128*n);
    }
  }
  if (!pool) return null;
  // Sorting changes only when the camera crosses a sector or the number
  // of active solids changes. Always sort the same prefix at a given density.
  const bins=new Uint32Array(512), keys=new Uint16Array(pool), ids=new Uint32Array(pool);
  let lastCount=0, angle;
  return (frame,head,active) => {
    const depth = j => frame[3]*head[j]+frame[7]*head[j+1]+frame[11]*head[j+2];
    const theta=Math.atan2(depth(0),depth(8));
    const step=Math.PI/8;
    if (lastCount===active && Math.cos(theta-angle)>Math.cos(.6*step)) return null;
    lastCount=active;
    angle=Math.round(theta/step)*step;
    const dx=Math.sin(angle), dz=Math.cos(angle);
    bins.fill(0);
    for (let i=0;i<active;i++) {
      const key=Math.max(0,Math.min(511, Math.floor(256+dx*x[i]+dz*z[i])));
      keys[i]=key;
      bins[key]++;
    }
    let base=0;
    for (let i=0;i<bins.length;i++) {
      const n=bins[i];
      bins[i]=base;
      base+=n;
    }
    for (let i=0;i<active;i++) ids[bins[keys[i]]++]=i+1;
    return ids.subarray(0,active);
  };
}

// A rest-space sphere covers both neighbouring points, the maximum live
// guide displacement and the wider antialiased edge. Clip plane normals
// convert this margin to homogeneous clip units without a perspective divide.
export function cropBounds(frame,head,lag,scale) {
  const norm = (k,s) => Math.hypot(frame[k]+s*frame[3],frame[k+4]+s*frame[7],frame[k+8]+s*frame[11]);
  // The guide interpolation is bounded by the sum of its two absolute
  // weights (at most two). Bound the widest compensated strand at 30% density.
  head[18]=2000*lag + .75 + .5/Math.max(.001,frame[101]*scale);
  head[22]=Math.max(norm(0,1),norm(0,-1))*1.001;
  head[23]=Math.max(norm(1,1),norm(1,-1))*1.001;
}

// A compute pass can amortize the glint calculation across both ribbon edges.
// Its extra memory traffic can cost more than the work it replaces, so keep it
// independently selectable for measurement.
async function lightCache(device, source, constants, frame, pose, data, dynamics) {
  const count = data.size/12 - constants.CLIP;
  const module = device.createShaderModule({label:'Shared ribbon lighting',code:source});
  const pipeline = await device.createComputePipelineAsync({
    label:'Shared ribbon lighting',layout:'auto',compute:{module,entryPoint:'shade_points',constants},
  });
  const result = device.createBuffer({label:'Ribbon lighting',size:count*12,usage:GPUBufferUsage.STORAGE});
  const ranges = device.createBuffer({label:'Active ribbons',size:16,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST});
  const group = (index,buffers)=>device.createBindGroup({layout:pipeline.getBindGroupLayout(index),
    entries:buffers.map((buffer,binding)=>({binding,resource:{buffer}}))});
  const global = group(0,[frame]);
  // The compute specialization always calculates light, so the read-only
  // cache binding is unused. It must not alias the write target.
  const inputs = group(1,[pose,data,dynamics,data,result,ranges]);
  let rows;
  return {
    result,
    update(solid,fine,wisps,pool) {
      device.queue.writeBuffer(ranges,0,new Uint32Array([solid,fine,wisps,pool]));
      rows = Math.ceil(((solid+fine)*constants.SHORT_POINTS+wisps*constants.LONG_POINTS)/65536);
    },
    dispatch(encoder) {
      const pass=encoder.beginComputePass({label:'Shared ribbon lighting'});
      pass.setPipeline(pipeline);
      pass.setBindGroup(0,global);
      pass.setBindGroup(1,inputs);
      pass.dispatchWorkgroups(1024,rows);
      pass.end();
    }
  };
}

// Static groom self-occlusion. Integrate length through a coarse grid once,
// independent of the current draw density. The open fraction of the sphere
// darkens the interior of a lock while leaving the exposed fibres reflective.
export function bakeVolume(source, target, controls) {
  const [,count,wisps,clip] = new Uint32Array(source,0,4);
  const xyz = new Int16Array(source,16+clip*12);
  const dim = 64, plane = dim*dim;
  const density = new Float32Array(plane*dim);
  const open = new Uint8Array(density.length);
  // 8 mm cells. The cut is centred approximately 96 mm behind the face.
  const at = (x,y,z) => (32+(x>>10)) + (32+(y>>10))*dim + (44+(z>>10))*plane;
  for (let i=0,p=0;i<count+wisps;i++) {
    const n=controls[+(i>=count)];
    for (let k=1;k<n;k++,p+=4) {
      const dx=xyz[p+4]-xyz[p],dy=xyz[p+5]-xyz[p+1],dz=xyz[p+6]-xyz[p+2];
      const length = Math.sqrt(dx*dx+4*dy*dy+dz*dz)/128;
      const steps = 1+(length>>2);
      for (let s=0;s<steps;s++) {
        const f=(s+.5)/steps;
        density[at(xyz[p]+dx*f,xyz[p+1]+dy*f,xyz[p+2]+dz*f)] += length/steps;
      }
    }
    p+=4;
  }
  // 26 directions, short rays. Air between groups must remain visible.
  for (let z=4;z<60;z++) for (let y=4;y<60;y++) for (let x=4;x<60;x++) {
    const i=x+y*dim+z*plane;
    let transmission=0;
    for (let a=-1;a<=1;a++) for (let b=-1;b<=1;b++) for (let c=-1;c<=1;c++) {
      const d=a+b*dim+c*plane;
      if (!d) continue;
      const tau=(.4*density[i]+density[i+d]+.74*density[i+2*d]+.42*density[i+3*d])/2200;
      transmission+=1/(1+tau+tau*tau*.5);
    }
    open[i]=Math.round(63*transmission/26);
  }
  // Trilinear lookup avoids visible voxel boundaries. Reserve six bits in
  // the existing bend coordinate. 10 bits remain for guide interpolation.
  const pos=new Int16Array(target), bytes=new Uint8Array(target);
  for(let p=clip*6;p<pos.length;p+=6) {
    const x=pos[p]-512,y=pos[p+1]-512,z=pos[p+2]-512;
    const i=at(x,y,z),u=(x&1023)/1024,v=(y&1023)/1024,w=(z&1023)/1024;
    const a=(1-u)*open[i]+u*open[i+1], b=(1-u)*open[i+dim]+u*open[i+dim+1];
    const c=(1-u)*open[i+plane]+u*open[i+plane+1], d=(1-u)*open[i+plane+dim]+u*open[i+plane+dim+1];
    const ao=Math.floor(.5+((1-v)*a+v*b)*(1-w)+((1-v)*c+v*d)*w);
    const j=2*p, f=Math.floor(.5+(bytes[j+7]+256*bytes[j+11])*(1023/65535));
    bytes[j+7]=(f<<6)|ao;
    bytes[j+11]=f>>2;
  }
}

// For each group of four edges drop only its most nearly collinear interior
// point. Keep the final six segments intact. Each mask consumes one word.
export function curveMasks(target,clip,count) {
  const pos=new Int16Array(target), masks=new Uint32Array(count);
  for(let i=0;i<count;i++) {
    let mask=0;
    for(let b=0;b<12;b++) {
      let best=Infinity,skip=0;
      for(let k=1;k<=3;k++) {
        const j=6*(clip+i*55+b*4+k);
        const x=pos[j]-pos[j-6],y=pos[j+1]-pos[j-5],z=pos[j+2]-pos[j-4];
        const a=pos[j+6]-pos[j-6],c=pos[j+7]-pos[j-5],d=pos[j+8]-pos[j-4];
        const dot=x*a+y*c+z*d;
        const err=x*x+y*y+z*z-dot*dot/Math.max(1,a*a+c*c+d*d);
        if(err<best){best=err;skip=k}
      }
      mask|=skip<<(2*b);
    }
    masks[i]=mask;
  }
  return masks;
}

export async function createGroom(device, { packet, pipeline, scene, shadowLayout, bind, pose, vertexStream, pairLayout, mobile, frame, source, recovering }) {
  const blob = await decodePacket(packet);
  const [magic, count, wisps, clip] = new Uint32Array(blob, 0, 4);
  const controls = mobile ? compactSamples : fullSamples;
  const [n,m] = controls;
  if (magic !== (mobile ? BOB7 : BOB6) || !count || !wisps || clip !== 0 ||
      blob.byteLength !== 16 + clip*12 + (count*n + wisps*m)*8) throw Error('Invalid studio cut');
  const hair = bobDynamics(blob, n, m);
  // Sample once at load. Only draw ranges change when selecting a density.
  const samples = mobile ? [15, 23] : [55, 81];
  const [shortPoints,longPoints] = samples;
  const data = device.createBuffer({ label: 'Lin Xu, short side part',
    size: (clip + count*shortPoints + wisps*longPoints)*12,
    usage: GPUBufferUsage.STORAGE, mappedAtCreation: true });
  const ribbons = data.getMappedRange();
  sampleGroom(blob, ribbons, controls, samples, hair.slots);

  const options = new URLSearchParams(location.search);
  // More front-to-back depth writers reject hidden fragments. Keep the
  // outer veil and all wisps on the continuous-coverage path.
  const solidPool = Math.ceil(count * (mobile ? .68 : .76));
  const adaptive = shortPoints===55 && !recovering && options.get('geometry')!=='full';
  const proxy = options.get('proxy')!=='off';
  const directional = !recovering && options.get('direction')==='exact';
  const guideFormat = directional ? 'rgba16float' : 'r16float';
  const masks = adaptive ? curveMasks(ribbons,clip,count) : null;
  bakeVolume(blob,ribbons,controls);
  const sorted = options.get('order');
  const sorting = !recovering && (sorted === 'front' || (!mobile && sorted !== 'original'));
  const culling = !recovering && options.get('crop') !== 'off';
  const order = sorting || culling ? ribbonIndex(ribbons,hair.slots,clip,count,samples,sorting ? solidPool : 0) : null;
  data.unmap();
  const maskOffset = hair.values.byteLength + hair.slots.byteLength;
  const orderOffset = maskOffset + (masks?.byteLength ?? 0);
  const dynamics = device.createBuffer({label: 'Short cut guides and strand slots',
    size: orderOffset + (sorting ? 4*solidPool : 0), usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST});
  device.queue.writeBuffer(dynamics,hair.values.byteLength,hair.slots);
  if (masks) device.queue.writeBuffer(dynamics,maskOffset,masks);
  const constants = {
    DIRECTIONAL: +directional, PROXY: +proxy, MASK_OFFSET: hair.slots.length,
    SHORT: count, CLIP: clip, SHORT_POINTS: shortPoints, LONG_POINTS: longPoints,
  };
  let cache;
  if (!recovering && options.get('lighting') === 'shared') {
    try {
      cache = await lightCache(device,source,constants,frame,pose,data,dynamics);
    } catch (error) {
      console.warn('Using per-vertex lighting',error);
    }
  }
  const layout = ['uniform', 'read-only-storage', 'read-only-storage', 'read-only-storage'].map((type, binding) =>
    ({ binding, visibility: GPUShaderStage.VERTEX, buffer: { type } }));
  const group = bind(layout, { buffer: pose }, { buffer: data }, { buffer: dynamics }, { buffer: cache?.result ?? data });
  const shader = { file: 'groom', constants: { ...constants, REUSE: cache ? 1 : 0 } };
  const full = { ...scene, ...shader, layouts: [...scene.layouts, layout] };
  const strips = { primitive: { topology: 'triangle-strip' } };
  const over = { srcFactor: 'one', dstFactor: 'one-minus-src-alpha' };
  const targets = scene.targets.map(({ format }) => ({ format, blend: { color: over, alpha: over }, writeMask: 7 }));
  const format = scene.targets[0].format;
  const layer = { ...full, entry: 'fs_layer', targets: [{format}] };
  const lensLayer = { ...layer, entry:'fs_layer_lens', targets:[{format},{format:guideFormat}] };
  function cut(descriptor, fine) {
    return Promise.all([
      pipeline(descriptor),
      pipeline({ ...descriptor, ...strips }),
      pipeline({ ...descriptor, ...strips, targets: fine, depthStencil: { ...scene.depthStencil, depthWriteEnabled: false },
        constants: { ...shader.constants, FINE: 1 } }),
    ]);
  }
  // Auto resolution redraws opaque depth in the scalp pass. Its
  // pipeline must match every colour target even with writes disabled.
  const occluder = targets => pipeline({ ...scene, file:'groom_depth', buffers:[vertexStream],
    targets:targets.map(t=>({...t,writeMask:0})) });
  const strengths = [0, .56, .94];
  const [native, scaled, focused, shadow, occlude, occludeLens, composites] = await Promise.all([
    cut(full, targets),
    cut(layer, [{format, blend: {color: over, alpha: over}}]),
    cut(lensLayer, lensLayer.targets.map(t => ({...t, blend:{color:over,alpha:over}}))),
    pipeline({ ...shader, ...strips, layouts: [shadowLayout, layout],
      constants: { ...shader.constants, SHADOW: 1 }, depthStencil: scene.depthStencil }),
    occluder(layer.targets), occluder(lensLayer.targets),
    Promise.all(strengths.map(strength => pipeline({
      file: 'sss', entry: 'fs_groom', layouts: [...scene.layouts, pairLayout],
      constants: { STUDIO: 1, GROOM_FILTER: strength },
      targets: [{ format, blend: { color: over, alpha: over } },
        { format, blend: { color: over, alpha: { ...over, srcFactor: 'zero' } } }] }))),
  ]);

  const section = document.createElement('section');
  section.id = 'groom';
  section.innerHTML = '<h2>Hair resolution</h2><div class="line"></div><small></small>';
  const buttons = section.querySelector('div'), info = section.querySelector('small');
  const initial = mobile ? .5 : 1;
  let budget = hairBudget(initial), scale = Math.min(initial, strandChoice.scaleLimit);
  for (const label of ['Auto','Native']) {
    const button = document.createElement('button');
    button.textContent = label;
    button.setAttribute('aria-pressed', label === 'Auto');
    button.onclick = () => {
      budget = label === 'Auto' ? hairBudget(initial) : null;
      strandChoice.reset();
      scale = budget ? Math.min(initial, strandChoice.scaleLimit) : 1;
      for (const b of buttons.children) b.setAttribute('aria-pressed', b === button);
    };
    buttons.append(button);
  }
  document.querySelector('#groom')?.remove();
  document.querySelector('#panel').append(section);

  let filter = 1;
  const smoothing = document.createElement('section');
  smoothing.id = 'groom-filter';
  smoothing.innerHTML = '<h2>Hair anti-aliasing</h2><div class="line" role="group" aria-label="Hair anti-aliasing"></div>';
  const choices = smoothing.lastElementChild;
  for (const [level, label] of ['Off', 'Low', 'High'].entries()) {
    const button = document.createElement('button');
    button.textContent = label;
    button.setAttribute('aria-pressed', level === filter);
    button.onclick = () => {
      filter = level;
      for (const b of choices.children) b.setAttribute('aria-pressed', b === button);
    };
    choices.append(button);
  }
  document.querySelector('#groom-filter')?.remove();
  section.after(smoothing);

  // The source is spatially shuffled within each class. Draw nested prefixes
  // so switching detail does not move retained strands or reassign guides.
  const {levels} = strandChoice;
  const density = document.createElement('section');
  density.id = 'groom-strands';
  density.innerHTML = '<h2>Hair strands</h2><div class="line" role="group" aria-label="Hair strands"></div><small aria-live="polite"></small>';
  const row = density.querySelector('div');
  let solidCount, fineCount, wispCount, widthScale;
  function syncStrands() {
    const { percent } = strandChoice;
    const fraction = percent / 100;
    const total = Math.round((count + wisps) * fraction);
    solidCount = Math.round(solidPool * fraction);
    wispCount = Math.round(wisps * fraction);
    fineCount = total - solidCount - wispCount;
    // Keep fine flyaways thin. At full density every ribbon has its native width.
    widthScale = fraction ** -.82;
    cache?.update(solidCount,fineCount,wispCount,solidPool);
    density.querySelector('small').textContent = total.toLocaleString('en-US') + ' strands' +
      (strandChoice.reduced ? ' · Reduced below 15 FPS' : '');
    for (const b of row.children) b.setAttribute('aria-pressed', Number(b.value) === percent);
  }
  for (const percent of levels) {
    const b = document.createElement('button');
    b.textContent = percent + '%';
    b.value = percent;
    b.type = 'button';
    b.onclick = () => { strandChoice.select(percent); syncStrands() };
    row.append(b);
  }
  strandChoice.reset();
  syncStrands();
  document.querySelector('#groom-strands')?.remove();
  section.after(density);

  function stripsFor(pass, points, count, first) {
    // Bound the vertex workload of individual draws on the phone.
    const batch = mobile ? 2048 : count;
    for (let i=0; i<count; i+=batch) pass.draw(2*points, Math.min(batch,count-i), 0, first+i);
  }
  const reduceCurves = curveLod(adaptive);
  let reduced = false;
  function strands(pass, [accessory, core, veil]) {
    pass.setPipeline(accessory);
    pass.setBindGroup(1, group);
    if (clip) pass.draw(clip);
    pass.setPipeline(core);
    stripsFor(pass, reduced ? 43 : shortPoints, solidCount, 1);
    pass.setPipeline(veil);
    stripsFor(pass, reduced ? 43 : shortPoints, fineCount, 1 + solidPool);
    stripsFor(pass, longPoints, wispCount, 1 + count);
  }

  // Only allocate a separate layer for resampling or filtering. At native
  // resolution with the filter off, strands go straight into the scene.
  const surfaces = [];
  let width, height, desc, inputs, sceneTargets, lensLayerActive, lensInputs;
  function resize(w,h,forLens) {
    if (w === width && h === height && forLens === lensLayerActive) return;
    lensLayerActive = forLens;
    width = w;
    height = h;
    for (const surface of surfaces) surface.destroy();
    surfaces.length = 0;
    desc = inputs = lensInputs = null;
    // After scene resolve the colour attachment can be cleared and reused.
    // Only opaque surfaces wrote scene depth, matching the occlusion pass.
    const shared = w === sceneTargets.width && h === sceneTargets.height;
    sceneTargets.depth.depthStoreOp = shared || forLens ? 'store' : 'discard';
    if (!w) return;
    function target(format, sampleCount, usage = 0) {
      const tex = device.createTexture({label:'Full groom',size:[w,h],sampleCount,format,
        usage:GPUTextureUsage.RENDER_ATTACHMENT | usage});
      surfaces.push(tex);
      return tex.createView();
    }
    const aa = scene.multisample.count;
    const scratch = format => target(format, aa, GPUTextureUsage.TRANSIENT_ATTACHMENT ?? 0);
    const attachment = (format, resolved, sharedView) => aa === 1
      ? { view:resolved, loadOp:'clear', storeOp:'store' }
      : { view:sharedView ?? scratch(format), resolveTarget:resolved, loadOp:'clear', storeOp:'discard' };
    const depth = shared ? sceneTargets.depth.view : scratch(scene.depthStencil.format);
    const resolved = target(format, 1, GPUTextureUsage.TEXTURE_BINDING);
    desc = {label:'Scalp hair',colorAttachments:[attachment(format, resolved, shared ? sceneTargets.color : null)],
      depthStencilAttachment:{view:depth,
        depthClearValue:1,depthLoadOp:shared ? 'load' : 'clear',depthStoreOp:'discard'}};
    if (forLens) {
      const radius = target(guideFormat,1,GPUTextureUsage.TEXTURE_BINDING);
      desc.colorAttachments.push(attachment(guideFormat, radius));
      lensInputs = {color:resolved,radius,pose};
    } else inputs = bind(pairLayout,resolved,resolved);
  }
  let lag = 0;
  return {
    pose,
    setScene(w,h,color,depth) {
      sceneTargets = { width:w, height:h, color, depth };
      // A new canvas can reuse the same pixel size as the previous hair layer.
      width = undefined;
    },
    get lensInputs() { return lensInputs; },
    prepare(w,h,plate,head,forLens,uniforms,zoom,hold,skin) {
      if (!hold) {
        lag = hair.advance(head,skin);
        device.queue.writeBuffer(dynamics,0,hair.values);
      }
      head[17]=0;
      if (sorting && !plate) {
        const ids=order(uniforms,head,solidCount);
        if (ids) device.queue.writeBuffer(dynamics,orderOffset,ids);
        head[17]=(orderOffset-hair.values.byteLength)/4-1;
      }
      const factor = plate ? 1 : scale;
      const x = Math.ceil(w*factor), y = Math.ceil(h*factor);
      // Even at native resolution DOF needs the fine strands' opacity.
      const separate = !plate && (forLens || factor < 1 || filter !== 0);
      head[20] = plate ? 0 : Math.min(.98,strengths[filter]*(1.+.19*hair.speed));
      // Hysteresis keeps a scroll near the boundary from toggling detail.
      reduced = reduceCurves(zoom*factor, plate);
      head[21] = reduced ? -widthScale : widthScale;
      head[18] = 0;
      if (culling && !plate && zoom>=1.35) cropBounds(uniforms,head,lag,y/h);
      resize(separate ? x : 0, separate ? y : 0, forLens);
      if (!plate) {
        const text = x+' × '+y+' px · '+Math.round(100*scale)+'% render scale';
        if (info.textContent !== text) info.textContent = text;
      }
      return y/h;
    },
    timing(now, cost, end) {
      if (document.hidden) return;
      if (strandChoice.sample(end, !!budget)) syncStrands();
      if (budget) scale = Math.min(strandChoice.scaleLimit, budget(now,cost));
    },
    light(encoder) { cache?.dispatch(encoder); },
    shadow(pass) {
      pass.setPipeline(shadow);
      pass.setBindGroup(1, group);
      // A coarser nested subset casts a soft shadow. Keep both endpoints.
      stripsFor(pass, proxy ? (shortPoints+1)/2 : shortPoints,
        Math.ceil((solidCount + fineCount) / (proxy ? 8 : 5)), 1);
      stripsFor(pass, proxy ? (longPoints+1)/2 : longPoints, Math.ceil(wispCount / 5), 1 + count);
    },
    renderLayer(encoder, sceneBindings, vertices, indices, opaque) {
      if (!desc) return;
      const pass = encoder.beginRenderPass(desc);
      pass.setBindGroup(0, sceneBindings);
      if (desc.depthStencilAttachment.depthLoadOp === 'clear') {
        pass.setPipeline(lensInputs ? occludeLens : occlude);
        pass.setVertexBuffer(0,vertices);
        pass.setIndexBuffer(indices,'uint32');
        for (const part of opaque) pass.drawIndexed(part.count,1,part.first);
      }
      strands(pass,lensInputs ? focused : scaled);
      pass.end();
    },
    draw(pass) {
      if (!desc) strands(pass, native);
    },
    composite(encoder, resolvedTargets, sceneBindings) {
      if (!desc) return;
      const pass = encoder.beginRenderPass(resolvedTargets);
      pass.setPipeline(composites[filter]);
      pass.setBindGroup(0, sceneBindings);
      pass.setBindGroup(1, inputs);
      pass.draw(3);
      pass.end();
    },
  };
}

// Evaluate a uniform cubic B-spline in rest space once when loading. Emit
// directly into the mapped GPU buffer. Keep the compact file and its guide
// anchors untouched so the original bob dynamics run without extra work.
// In this bounded, quantized stream floor(x + .5) also avoids V8 signed-zero handling.
export function sampleGroom(source, target, controls, samples, slots) {
  const [, count, wisps, clip] = new Uint32Array(source, 0, 4);
  const start = 16 + clip*12;
  const bytes = new Uint8Array(source, start), coords = new Int16Array(source, start);
  const out = new Uint8Array(target), pos = new Int16Array(target), axis = new Int8Array(target);
  out.set(new Uint8Array(source, 16, clip*12));

  let src = 0, dest = clip;
  for (let group = 0; group < 2; group++) {
    const n = controls[group], intervals = samples[group]-1;
    const strands = group ? wisps : count;
    const maxK = group ? 149 : 38;
    const vectors = Array.from({length:5}, () => new Float64Array(n+2));
    const [X,Y,Z,K,W] = vectors;
    const density = new Float64Array(n);
    for (let strand = 0; strand < strands; strand++, src += n) {
      // The material and seed are constant along each strand. Store them once
      // beside its guide ID, freeing a byte for a 16-bit motion coordinate.
      slots[1 + (group ? count : 0) + strand] |= bytes[8*src+7] << 8;
      for (let j = 0; j < n; j++) {
        const p = 4*(src+j);
        X[j+1] = coords[p];
        Y[j+1] = coords[p+1];
        Z[j+1] = coords[p+2];
        K[j+1] = j === 0 ? 0 : bytes[2*p+7] * (65535/maxK);
        W[j+1] = bytes[2*p+6];
      }
      // Linear extension makes the curve interpolate the root and tip.
      for (const v of vectors) {
        v[0] = 2*v[1]-v[2];
        v[n+1] = 2*v[n]-v[n-1];
      }

      // Allocate more samples where the tangent turns. The constant term
      // preserves glints and taper on straight spans. Dampen sub-mm turns
      // on fine flyaways so quantization cannot consume their whole budget.
      let area = 0;
      for (let i = 1; i <= n; i++) {
        const x=X[i+1]-X[i-1], y=Y[i+1]-Y[i-1], z=Z[i+1]-Z[i-1];
        const ax=X[i+1]+X[i-1]-2*X[i], ay=Y[i+1]+Y[i-1]-2*Y[i], az=Z[i+1]+Z[i-1]-2*Z[i];
        const speed2 = x*x+y*y+z*z;
        const dot = x*ax+y*ay+z*az;
        const normal2 = Math.max(0, ax*ax+ay*ay+az*az-dot*dot/Math.max(1,speed2));
        const turn = 2*Math.sqrt(normal2/(speed2+256*256));
        density[i-1] = .095 + Math.min(.95, turn) + .000018*Math.sqrt(speed2);
        if (i > 1) area += (density[i-2]+density[i-1])*.5;
      }

      let j = 0, base = 0;
      for (let sample = 0; sample <= intervals; sample++,dest++) {
        const distance = sample * (area/intervals);
        while (j < n-2 && distance > base+.5*(density[j]+density[j+1])) {
          base += .5*(density[j]+density[j+1]);
          j++;
        }
        // Invert the integral of a linearly varying density within this span.
        const h = distance-base, q0 = density[j], q1 = density[j+1];
        const t = sample === intervals ? 1 : 2*h/(q0+Math.sqrt(q0*q0+2*(q1-q0)*h));
        const u = 1-t;
        const a=u*u*u/6, d=t*t*t/6, b=u-2*a+d, c=t+a-2*d;
        const j1=j+1, j2=j+2, j3=j+3;
        const p=6*dest;
        pos[p]   = Math.floor(.5+(a*X[j]+b*X[j1]+c*X[j2]+d*X[j3]));
        pos[p+1] = Math.floor(.5+(a*Y[j]+b*Y[j1]+c*Y[j2]+d*Y[j3]));
        pos[p+2] = Math.floor(.5+(a*Z[j]+b*Z[j1]+c*Z[j2]+d*Z[j3]));
        out[p*2+6] = Math.max(1,Math.floor(.5+(a*W[j]+b*W[j1]+c*W[j2]+d*W[j3])));
        const f = Math.floor(.5+(a*K[j]+b*K[j1]+c*K[j2]+d*K[j3]));
        out[p*2+7] = f & 255;
        out[p*2+11] = f >> 8;

        // Use the analytic derivative for the highlight and ribbon direction.
        const da=-u*u/2, dd=t*t/2, db=-1-2*da+dd, dc=1+da-2*dd;
        const dx=da*X[j]+db*X[j1]+dc*X[j2]+dd*X[j3];
        const dy=da*Y[j]+db*Y[j1]+dc*Y[j2]+dd*Y[j3];
        const dz=da*Z[j]+db*Z[j1]+dc*Z[j2]+dd*Z[j3];
        const q=127/Math.sqrt(Math.max(1e-8, dx*dx+dy*dy+dz*dz));
        axis[p*2+8]  = Math.floor(.5+(dx*q));
        axis[p*2+9]  = Math.floor(.5+(dy*q));
        axis[p*2+10] = Math.floor(.5+(dz*q));
      }
    }
  }
  if (dest*12 !== target.byteLength) throw Error('Incorrect tessellated hair size');
}
