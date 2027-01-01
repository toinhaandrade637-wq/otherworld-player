// World distances are millimetres. Clip W is positive distance along the
// optical axis, so the two eyes stay on one focal plane when looking head on.
export function focusTarget(frame, head) {
  function depth(i) {
    return frame[3]*frame[i] + frame[7]*frame[i+1] + frame[11]*frame[i+2] + frame[15];
  }
  function iris(i) {
    const along = frame[3]*frame[i+8] + frame[7]*frame[i+9] + frame[11]*frame[i+10];
    return depth(i) + 10*along; // iris plane in eye.wgsl
  }
  const eye = Math.min(iris(48), iris(52));
  // Once both eyes turn away, follow the back of the bob. Blend past
  // profile to avoid a snap when orbiting through a side view.
  const away = frame[3]*head[8] + frame[7]*head[9] + frame[11]*head[10];
  const rear = frame[3]*head[12] + frame[7]*head[13] + frame[11]*head[14] + frame[15] - 157*away;
  const t = Math.max(0, Math.min(1, (away-.12)/.65));
  return eye + (rear-eye)*t*t*(3-2*t);
}

// Critically damped focus travel in inverse distance. About 130 ms to
// halfway and 300 ms to 90%, independent of the display refresh rate.
export function autofocus() {
  let power, velocity, last;
  return (distance, now) => {
    const dt = now-last;
    last = now;
    const target = 1/distance;
    if (!(dt >= 0 && dt < 500)) {
      power = target;
      velocity = 0;
    } else {
      const rate = 1/78;
      const decay = Math.exp(-dt*rate);
      const error = power-target;
      const v = velocity + rate*error;
      power = target + (error+dt*v)*decay;
      velocity = (velocity-rate*dt*v)*decay;
    }
    return 1/power;
  };
}

// Digital magnification changes the number of pixels per millimetre,
// not the physical lens. Near a wrist the eyes may be over 300 mm
// behind the visible hand in profile. Use the posed finger surfaces.
export function inspectionFocus(m, vertices, face, crop, zoom) {
  if (!vertices || crop<=1 || zoom>.5) return face;
  const aspect = m[44]/m[45];
  let best = Infinity, plane = face, radius = Infinity;
  // The two R19 arms are outside the trousers at these heights. The
  // thin sample avoids a depth readback. Bias toward the nearer hand
  // when the hands overlap in profile. Work in units of screen height.
  for (let k=0;k+5<vertices.length;k+=6*31) {
    const y=vertices[k+1];
    if(y> -681 || y< -903) continue;
    const x=vertices[k], z=vertices[k+2];
    if (Math.abs(x)<178) continue;
    const w=m[3]*x+m[7]*y+m[11]*z+m[15];
    if (w<=0) continue;
    const sx=aspect*(m[0]*x+m[4]*y+m[8]*z+m[12])/(2*w);
    const sy=(m[1]*x+m[5]*y+m[9]*z+m[13])/(2*w);
    if (Math.abs(sx)>.49*aspect || Math.abs(sy)>.48) continue;
    const r2=sx*sx+sy*sy;
    const score=r2+.00015*(w-face);
    if (score<best) {best=score;plane=w;radius=r2;}
  }
  const blend=Math.min(1,Math.max(0,(crop-1)/.82),Math.max(0,(.121-radius)/.096));
  return face+(plane-face)*blend*blend*(3-2*blend);
}

export function optics(frame, distance, aperture, zoom, crop=1) {
  // Remove the off-axis principal point shift from the projection row.
  const shift = frame[1]*frame[3] + frame[5]*frame[7] + frame[9]*frame[11];
  const sy = Math.hypot(frame[1]-shift*frame[3],frame[5]-shift*frame[7],frame[9]-shift*frame[11]);
  // Use a 24 mm vertical sensor. Orbit zoom crops the existing image.
  const focal = 12*sy/crop/Math.max(zoom,Math.min(.75,zoom+Math.max(0, .91-zoom)));
  const pixels = .5*sy*frame[45];
  frame[113] = distance;
  frame[114] = .5*pixels*focal/(aperture*Math.max(1,distance-focal));
  frame[115] = Math.min(32, .025*frame[45]);
}

// Each rung halves the native image. The smallest level only needs to
// support the largest permitted circle, even on a very tall display.
export function lensPyramid(width, height, limit) {
  const w = Math.max(1,width >> 1), h = Math.max(1,height >> 1);
  const levels = Math.min(4, 1+Math.floor(Math.log2(Math.max(w,h))),
    1+Math.ceil(Math.log2(Math.max(1,limit/2))));
  return {w,h,levels};
}

// Read the depth attachment matching the scene. The rest of the lens uses
// the same coverage calculation for one sample and four MSAA samples.
export function depthSource(samples) {
  return samples === 1 ? `
@group(2) @binding(0) var body_z: texture_depth_2d;
fn read_z(p: vec2i) -> vec4f { return vec4f(textureLoad(body_z,p,0)); }
` : `
@group(2) @binding(0) var body_z: texture_depth_multisampled_2d;
fn read_z(p: vec2i) -> vec4f {
  return vec4f(textureLoad(body_z,p,0),textureLoad(body_z,p,1),textureLoad(body_z,p,2),textureLoad(body_z,p,3));
}
`;
}

export async function createLens({device,pipeline,bind,screen,motion,canvasFormat,uniforms,cutPose,input,samples}) {
  const frag = GPUShaderStage.FRAGMENT;
  const depth = [{binding:0,visibility:frag,texture:{sampleType:'depth',multisampled:samples > 1}}];
  const texture = binding => ({binding,visibility:frag,texture:{}});
  const cut = [texture(0),{binding:1,visibility:frag,buffer:{type:'uniform'}}];
  const guide = [texture(0)];
  const result = [texture(0),texture(1),texture(2),texture(3)];
  const [global,pair] = screen.layouts;
  const shutter = motion && [...pair,{binding:3,visibility:frag,buffer:{type:'uniform'}}];
  const hdr = screen.targets[0], layers = [hdr,hdr];
  const bodyTargets = [hdr,{format:'rg16float'}];
  const lens = (entry,layout,targets,inputs=pair) =>
    pipeline({file:'lens',entry,layouts:[global,inputs,layout],targets});
  const [still,moving,hair,hairMoving,down,disk,resolve] = await Promise.all([
    lens('fs_focus',depth,bodyTargets),
    motion && lens('fs_focus_motion',depth,bodyTargets,motion.layout),
    lens('fs_cut',cut,layers),
    motion && lens('fs_cut_motion',cut,layers,shutter),
    lens('fs_down',guide,[hdr,hdr,hdr]),
    lens('fs_poisson',guide,[hdr,hdr,hdr]),
    lens('fs_lens',result,[{format:canvasFormat}]),
  ]);

  const target = (label,...views) => ({
    label,colorAttachments:views.map(view=>({view,loadOp:'clear',storeOp:'store'})),
  });
  let bodyDepth,face,scalp,field,follow,chain,inputs,cutGroup,stillCut,movingCut;
  function makeChain() {
    const size = [uniforms[44],uniforms[45]];
    const {w,h,levels} = lensPyramid(...size,uniforms[115]);
    const owned = [];
    function surface(label,mipLevelCount=1,dimensions=[w,h],format=hdr.format) {
      const t = device.createTexture({label,size:dimensions,mipLevelCount,format,
        usage:GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING});
      owned.push(t);
      return t;
    }
    const bodyField = surface('Body lens guide',1,size,'rg16float').createView();
    const pyramid = ['Body','Groom','Lens guide'].map(name=>surface(name+' pyramid',levels));
    const steps = [];
    let source = [face,scalp,field];
    for (let i=0;i<levels;i++) {
      const views = pyramid.map(t=>t.createView({baseMipLevel:i,mipLevelCount:1}));
      steps.push([target('Lens down '+i,...views),down,bind(pair,source[0],source[1]),bind(guide,source[2])]);
      source = views;
    }
    const softBody = surface('Soft body').createView(), softHair = surface('Soft groom').createView();
    const radii = surface('Extended lens radii').createView();
    const [a,b,g] = pyramid.map(t=>t.createView());
    steps.push([target('Lens Poisson disk',softBody,softHair,radii),disk,bind(pair,a,b),bind(guide,g)]);
    return {
      bodyField,steps,
      body:target('Lens radiance',face,bodyField),
      hair:target('Lens groom',scalp,field),
      sharp:bind(pair,face,scalp),
      result:bind(result,field,softBody,softHair,radii),
      destroy() { for (const t of owned) t.destroy(); },
    };
  }
  function release() {
    chain?.destroy();
    chain = inputs = cutGroup = stillCut = movingCut = null;
  }
  function run(encoder,drawScreen,desc,shader,textures,extra) {
    const p = encoder.beginRenderPass(desc);
    p.setBindGroup(2,extra);
    drawScreen(shader,textures)(p);
    p.end();
  }
  return {
    resize(across,z,color,skin) {
      release();
      // Reuse horizontal diffusion for the face. The original lighting
      // targets are free for hair and its guide after the face pass.
      face = across;
      scalp = color;
      field = skin;
      bodyDepth = bind(depth,z);
    },
    prepare(aperture,now,crop=1,vertices=null) {
      if (!aperture) {
        if (chain) release();
        follow = null;
        return;
      }
      follow ??= autofocus();
      const face=focusTarget(uniforms,cutPose);
      const distance=inspectionFocus(uniforms,vertices,face,crop,input[4]);
      optics(uniforms,distance,aperture,input[4],crop);
    },
    body(encoder,drawScreen,postInputs,hasMotion) {
      chain ??= makeChain();
      run(encoder,drawScreen,chain.body,hasMotion ? moving : still,hasMotion ? motion.inputs : postInputs,bodyDepth);
    },
    render(encoder,drawScreen,hasMotion,groom) {
      if (inputs !== groom) {
        inputs = groom;
        cutGroup = bind(cut,chain.bodyField,{buffer:groom.pose});
        stillCut = bind(pair,groom.color,groom.radius);
        if (motion) movingCut = bind(shutter,groom.color,groom.radius,null,{buffer:motion.shutter});
      }
      run(encoder,drawScreen,chain.hair,hasMotion ? hairMoving : hair,hasMotion ? movingCut : stillCut,cutGroup);
      for (const step of chain.steps) run(encoder,drawScreen,...step);
      return pass => {
        pass.setBindGroup(2,chain.result);
        drawScreen(resolve,chain.sharp)(pass);
      };
    },
  };
}
