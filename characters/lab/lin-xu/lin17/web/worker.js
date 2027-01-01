// Copyright (C) 2026 David Dalcu. Part of super-real, AGPL-3.0 with a credit clause, see NOTICE.
// Loading work for avatar.js, one job per worker: Safari decodes images and compiles shaders one at a time per thread, and the core
// takes a while to build its geometry. The page itself stays free to draw.
import { compile } from './compile.js';

const jobs = {
  async image(blob) {
    const bitmap = await createImageBitmap(blob, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
    postMessage({ result: bitmap }, [bitmap]);
  },
  // All state of the core is in its memory, so a copy of that is a started core.
  async core(module) {
    const { memory, avatar_init } = (await WebAssembly.instantiate(module)).exports;
    avatar_init();
    postMessage({ result: memory.buffer });
  },
  // Compiles a pipeline and draws nothing visible with it, which Safari needs to finish compiling. The page then finds everything in
  // the browser's shader cache.
  async pipeline(description) {
    const adapter = await navigator.gpu?.requestAdapter();
    if (!adapter) return;
    const device = await adapter.requestDevice();
    const pipeline = await compile(device, description);
    const { layouts, buffers = [], targets = [], depthStencil, multisample } = description;
    const buffer = device.createBuffer({ size: 4096, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.STORAGE | GPUBufferUsage.VERTEX });
    const view = (format, sampleCount) => device.createTexture({ size: [1, 1], format, sampleCount,
      usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING }).createView();
    const resource = ({ buffer: isBuffer, sampler, texture }) => isBuffer ? { buffer }
      : sampler ? device.createSampler({ compare: sampler.type === 'comparison' ? 'less' : undefined })
        : view(texture.sampleType === 'depth' ? 'depth32float' : 'rgba8unorm', texture.multisampled ? 4 : 1);
    const encoder = device.createCommandEncoder();
    const pass = encoder.beginRenderPass({
      colorAttachments: targets.map(({ format }) => ({ view: view(format, multisample?.count), loadOp: 'clear', storeOp: 'discard' })),
      depthStencilAttachment: depthStencil && { view: view(depthStencil.format, multisample?.count), depthLoadOp: 'clear',
        depthClearValue: 1, depthStoreOp: 'discard' },
    });
    pass.setPipeline(pipeline);
    layouts.forEach((entries, group) => pass.setBindGroup(group, device.createBindGroup({ layout: pipeline.getBindGroupLayout(group),
      entries: entries.map(entry => ({ binding: entry.binding, resource: resource(entry) })) })));
    buffers.forEach((_, slot) => pass.setVertexBuffer(slot, buffer));
    pass.draw(3);
    pass.end();
    device.queue.submit([encoder.finish()]);
  },
};

onmessage = async ({ data: { job, input } }) => {
  try {
    await jobs[job](input);
  } catch (error) {
    postMessage({ error: error.message });
  }
};
