// An optional velocity pass and a short, symmetric shutter on moving poses.
// It reuses the already posed buffers and does not advance the animation.
export async function createMotion({device, pipeline, bind, buffer, shaderLayout, screen, canvasFormat, attribute,
    frame, vertices, indices, parts, input, uniforms, cutPose, vertexKind, enabled}) {
  const format = 'rg16float';
  const layout = [...screen.layouts[1], {binding:2,visibility:GPUShaderStage.FRAGMENT,texture:{}},
    {binding:3,visibility:GPUShaderStage.FRAGMENT,buffer:{type:'uniform'}}];
  const [field, shutter] = await Promise.all([
    pipeline({file:'velocity',layouts:[shaderLayout],entry:'fs',targets:[{format}],
      buffers:[0,1].map(i=>({arrayStride:24,attributes:[attribute(i,0,'float32x3')]})),
      depthStencil:{format:'depth24plus',depthWriteEnabled:true,depthCompare:'less'}}),
    pipeline({file:'shutter',layouts:[screen.layouts[0],layout],entry:'fs_motion',targets:[{format:canvasFormat}]}),
  ]);
  const previous = buffer(vertexKind,GPUBufferUsage.VERTEX);
  const params = new Float32Array(8);
  const motion = device.createBuffer({size:32,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST});
  const group = bind(shaderLayout,{buffer:frame});
  let fieldPass, screenInputs, lastTime, lastMode;
  const oldCut = new Float32Array(16);
  function projected(pose,offset) {
    const x=pose[12]+offset*pose[0]-75*pose[8], y=pose[13]+offset*pose[1]-75*pose[9],
          z=pose[14]+offset*pose[2]-75*pose[10];
    const q = k=>x*uniforms[k]+y*uniforms[k+4]+z*uniforms[k+8]+uniforms[k+12];
    return [(1+q(0)/q(3))*.5*input[0],(1-q(1)/q(3))*.5*input[1]];
  }
  return {
    layout, shutter:motion,
    get inputs() { return screenInputs; },
    resize(width,height,targets,color,skin) {
      function attachment(format,usage=0) {
        const tex=device.createTexture({size:[Math.ceil(width/2),Math.ceil(height/2)],format,
          usage:GPUTextureUsage.RENDER_ATTACHMENT|usage});
        targets.push(tex);
        return tex.createView();
      }
      const view=attachment(format,GPUTextureUsage.TEXTURE_BINDING);
      fieldPass = {colorAttachments:[{view,loadOp:'clear',storeOp:'store'}],
        depthStencilAttachment:{view:attachment('depth24plus'),depthLoadOp:'clear',depthClearValue:1,depthStoreOp:'discard'}};
      screenInputs=bind(layout,color,skin,view,{buffer:motion});
      lastTime=undefined;
    },
    prepare(encoder, plate, drawScreen) {
      const mode=input[12] === 1 ? 'take' : input[9];
      // camera.w is the pose clock. CPU encoding time can jitter even
      // when the motion samples are evenly spaced.
      const time=uniforms[35];
      const dt=time-lastTime;
      const active=enabled() && !plate && mode!==1 && mode!==2;
      const valid=active && lastMode===mode && dt>.001 && dt<.074;
      const changed = lastMode!==mode || time!==lastTime;
      lastMode=mode;
      lastTime=active ? time : undefined;
      if (!active) return;
      if (valid) {
        const [x,y]=projected(cutPose,0), [xx,yy]=projected(cutPose,80);
        const [u,v]=projected(oldCut,0), [uu,vv]=projected(oldCut,80);
        const a=xx-x, b=yy-y, c=a-uu+u, d=b-vv+v;
        const length=Math.max(a*a+b*b,1);
        // Approximate a 144-degree shutter at 24 fps. Suppress unstable
        // projected roll when looking along the head's local X axis.
        const gain=Math.min(1,length/(.045*input[1])**2)/length;
        params.set([x,y,x-u,y-v,(a*c+b*d)*gain,(a*d-b*c)*gain,Math.min(3,1/(60*dt)),Math.min(18,.011*input[1])]);
        device.queue.writeBuffer(motion,0,params);
        const pass=encoder.beginRenderPass(fieldPass);
        pass.setBindGroup(0,group);
        pass.setPipeline(field);
        pass.setIndexBuffer(indices,'uint32');
        pass.setVertexBuffer(0,vertices);
        pass.setVertexBuffer(1,previous);
        for(const part of parts)pass.drawIndexed(part.count,1,part.first);
        pass.end();
      }
      if (changed) {
        oldCut.set(cutPose.subarray(0,16));
        encoder.copyBufferToBuffer(vertices,0,previous,0,vertices.size);
      }
      if (valid) return drawScreen(shutter,screenInputs);
    },
  };
}
