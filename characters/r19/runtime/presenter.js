// Lin Xu R19, modified 2027-01-01. Based on super-real by David Dalcu.
// AGPL-3.0 and the additional attribution terms in NOTICE.
// Some software adapters support every render pass but cannot present to the
// browser swap chain. Leave the studio passes intact and read their last target.
export function createPresenter(device, canvas, format) {
  const ctx = canvas.getContext('2d', {alpha: true})
  if (!ctx) throw Error('No compatible drawing surface')
  const bgra = format === 'bgra8unorm'
  let width, height, texture, staging, stride
  function target() {
    if (texture && width === canvas.width && height === canvas.height) return texture
    texture?.destroy()
    staging?.destroy()
    width = canvas.width
    height = canvas.height
    stride = Math.ceil(width * 4 / 256) * 256
    texture = device.createTexture({
      size: [width, height], format,
      usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.COPY_SRC
    })
    staging = device.createBuffer({
      size: stride * height, usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ
    })
    return texture
  }
  function copy(encoder) {
    encoder.copyTextureToBuffer({texture}, {buffer: staging, bytesPerRow: stride}, [width, height])
  }
  async function present() {
    await staging.mapAsync(GPUMapMode.READ)
    try {
      const src = new Uint8Array(staging.getMappedRange())
      const image = ctx.createImageData(width, height)
      const dst = image.data
      const red = bgra ? 2 : 0, blue = bgra ? 0 : 2
      // putImageData needs straight alpha. Ignore the padded end of each row.
      for (let y = 0; y < height; y++) {
        let j = y * width * 4
        for (let i = y * stride, end = i + width * 4; i < end; i += 4, j += 4) {
          const a = src[i+3]
          if (!a) continue
          const f = 255 / a
          dst[j] = src[i+red] * f
          dst[j+1] = src[i+1] * f
          dst[j+2] = src[i+blue] * f
          dst[j+3] = a
        }
      }
      ctx.putImageData(image, 0, 0)
    } finally {
      staging.unmap()
    }
  }
  return {getCurrentTexture: target, copy, present}
}
