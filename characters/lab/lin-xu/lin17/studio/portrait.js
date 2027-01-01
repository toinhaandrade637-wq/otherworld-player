// Studio plate for resolve175. The fourth channel is transmittance.
// The SSS pass needs both alpha channels for skin shading and depth.
// Rendering each fixed pose over black and white recovers fractional
// coverage on fine strands without thresholding depth or keying colours.
export async function expose(device, input, draw) {
  const width = 900, height = 1200, samples = 15;
  const bytesPerRow = Math.ceil(width * 8 / 256) * 256;
  const size = height * bytesPerRow;
  const texture = device.createTexture({
    size: [width, height], format: 'rgba16float',
    usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.COPY_SRC,
  });
  const view = texture.createView();
  const buffer = device.createBuffer({ size: size * 2, usage: GPUBufferUsage.MAP_READ | GPUBufferUsage.COPY_DST });
  const result = new Float32Array(width * height * 4);
  const saved = input.slice(0,16);
  try {
    for (let j = 1; j <= samples; j++) {
      for (let matte = 0; matte <= 1; matte++) {
        input.set([width,height,0,0,1,0,0,0,0,1,0,0,0,0,j,matte]);
        draw({ texture, view, destination: { buffer, bytesPerRow, offset: size * matte } });
      }
      await buffer.mapAsync(GPUMapMode.READ);
      const linear = new Float16Array(buffer.getMappedRange());
      for (let y = 0; y < height; y++) {
        let b = y * bytesPerRow / 2, w = b + size / 2;
        for (let i = y * width * 4, end = i + width * 4; i < end; i += 4, b += 4, w += 4) {
          result[i] += linear[b];
          result[i+1] += linear[b+1];
          result[i+2] += linear[b+2];
          result[i+3] += ((linear[w]-linear[b]) + (linear[w+1]-linear[b+1]) + (linear[w+2]-linear[b+2])) / 3;
        }
      }
      buffer.unmap();
    }
    for (let i = 0; i < result.length; i++) result[i] /= samples;
    return result;
  } finally {
    input.set(saved);
    buffer.destroy();
    texture.destroy();
  }
}
