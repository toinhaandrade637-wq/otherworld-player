// Lossless transport for Claudia. The original packets remain the ABI of the
// sampler and the rig. The header stays outside gzip to avoid HTTP decoding.
export const MAGIC = 0x31504c43; // CLP1
export const BOB6 = 0x36424f42, BOB7 = 0x37424f42, IDLE6 = 6;

// Positions along a strand are smooth. Store the error of linear extrapolation
// as separate low/high byte planes, with two more planes for width and bend.
export function hairPacket(input, decode) {
  const [magic, count, wisps, clip] = new Uint32Array(input, 0, 4);
  const [n, m] = magic === BOB6 ? [19,41] : [13,29];
  const header = 16 + clip*12, stride = count*n + wisps*m;
  if ((magic !== BOB6 && magic !== BOB7) || input.byteLength !== header + stride*8)
    throw Error('Invalid hair packet');
  const output = new ArrayBuffer(input.byteLength);
  new Uint8Array(output,0,header).set(new Uint8Array(input,0,header));
  const raw = decode ? output : input;
  const planes = new Uint8Array(decode ? input : output,header);
  const bytes = new Uint8Array(raw,header), xyz = new Int16Array(raw,header);
  let j = 0;
  for (let i=0; i<count+wisps; i++) {
    const points = i<count ? n : m;
    for (let l=0; l<points; l++,j++) {
      for (let p=0; p<3; p++) {
        const u=4*j+p, h=j+2*p*stride;
        const prev = l>0 ? xyz[u-4] : 0;
        const estimate = l>1 ? 2*prev-xyz[u-8] : prev;
        if (decode) xyz[u] = estimate + (planes[h] | (planes[h+stride]<<8));
        else {
          const v = xyz[u]-estimate;
          planes[h] = v;
          planes[h+stride] = v>>8;
        }
      }
      for (let p=6; p<8; p++) {
        const h=j+stride*p, off=8*j+p;
        const prev = l>1 ? bytes[off-8] : 0;
        if (decode) bytes[off] = planes[h]+prev;
        else planes[h] = bytes[off]-prev;
      }
    }
  }
  return output;
}

// Recreate the v6 coefficients once, before the first frame. Preserve the
// exact float32 operation order of pack_expressions.py, including the wrap.
export function idlePacket(input, decode) {
  const size = new DataView(input).getUint32(0,true);
  const {version,clips} = JSON.parse(new TextDecoder().decode(new Uint8Array(input,4,size-4)));
  const {count,width,index} = clips[0];
  const length = count*width;
  if (version!==6 || clips.length!==1 || index!==0 || width!==136 || !count ||
      size+length*(decode?4:16)!==input.byteLength) throw Error('Invalid tracked motion packet');
  const output = new ArrayBuffer(size+length*(decode?16:4));
  new Uint8Array(output,0,size).set(new Uint8Array(input,0,size));
  const a = new Float32Array(decode ? input : output,size);
  const curves = new Float32Array(decode ? output : input,size);
  if (!decode) {
    for (let j=0;j<length;j++) a[j] = curves[4*j];
    return output;
  }
  const f = Math.fround;
  for (let j=0;j<length;j++) {
    const k=j%width;
    const x=a[j], y=a[(j+width)%length], z=a[(j+length-width)%length];
    const u=f(x-z), v=f(y-x);
    curves[4*j]=x;
    curves[4*j+1]=k>=86 && k<122 ? f(y-z)*.5 : f(u*v)>0 ? f(2*u*v)/f(u+v) : 0;
  }
  for (let j=0;j<length;j++) {
    const h=(j+width)%length;
    const d=f(a[h]-a[j]), m=curves[4*j+1], p=curves[4*h+1];
    curves[4*j+2]=f(f(3*d)-2*m)-p;
    curves[4*j+3]=f(m+p)-2*d;
  }
  return output;
}

export async function decodePacket(blob) {
  const [magic,kind,size] = new Uint32Array(await blob.slice(0,12).arrayBuffer());
  if (magic!==MAGIC) return blob.arrayBuffer(); // Unpacked local builds and legacy clips.
  if (![BOB6,BOB7,IDLE6].includes(kind) || size>32*1024*1024) throw Error('Unknown studio packet');
  const decoded = blob.slice(12).stream().pipeThrough(new DecompressionStream('gzip'));
  const bytes = await new Response(decoded).arrayBuffer();
  if (bytes.byteLength!==size) throw Error('Incomplete studio download');
  return kind===IDLE6 ? idlePacket(bytes,true) : hairPacket(bytes,true);
}
