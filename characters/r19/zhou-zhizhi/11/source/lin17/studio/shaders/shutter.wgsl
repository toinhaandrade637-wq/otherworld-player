// Appended to the post pass only when motion blur is available.
struct Shutter {
  center: vec2f,
  travel: vec2f,
  scaleRoll: vec2f,
  exposure: f32,
  limit: f32,
}
@group(1) @binding(2) var vectors: texture_2d<f32>;
@group(1) @binding(3) var<uniform> shutter: Shutter;

fn shutter_flow(p: vec4f) -> vec2f {
  let at = vec2i(p.xy);
  let rgba = textureLoad(scene,at,0);
  let depth = textureLoad(skin,at,0).w;
  // The cut lives on the GPU. Use its projected pose rather than
  // drawing five million extra hair points into the velocity pass.
  var flow = textureLoad(vectors,at/2,0).xy;
  if (depth <= 1.01 && rgba.w <= 1.01) {
    let d = p.xy-shutter.center;
    flow = (shutter.travel + d*shutter.scaleRoll.x + vec2f(-d.y,d.x)*shutter.scaleRoll.y)
           * saturate(max(depth,rgba.w));
  }
  return flow * shutter.exposure;
}

fn shutter_light(p: vec4f) -> vec3f {
  var light = resolve_light(p);
  let at = vec2i(p.xy);
  let flow = shutter_flow(p);
  let span = length(flow);
  if (span > .62) {
    let delta = flow * min(1.,shutter.limit/span);
    let extent = vec2i(frame.viewport.xy)-1;
    var sum = light;
    // A centred exposure avoids audio/visual lag. No colour history,
    // so a blink or jump in time cannot leave a previous frame behind.
    let pairs = select(2,4,span>5.);
    for(var i=1;i<=pairs;i++) {
      let tap = vec2i(round(delta*(f32(i)/f32(2*pairs))));
      sum += light_at(clamp(at+tap,vec2i(0),extent)).rgb + light_at(clamp(at-tap,vec2i(0),extent)).rgb;
    }
    light = mix(light,sum/f32(1+2*pairs),smoothstep(.62,2.4,span));
  }
  return light;
}

@fragment fn fs_motion(@builtin(position) p: vec4f) -> @location(0) vec4f {
  return display_light(p,shutter_light(p));
}
