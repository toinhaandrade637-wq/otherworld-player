// Copyright (C) 2026 David Dalcu. Part of super-real, AGPL-3.0 with a credit clause, see NOTICE.
// Final image: scene + scattered skin light, filmic curve, grain, sRGB encoding.
@group(1) @binding(0) var scene: texture_2d<f32>;
@group(1) @binding(1) var skin: texture_2d<f32>;

@vertex fn vs(@builtin(vertex_index) i: u32) -> @builtin(position) vec4f {
  return vec4f(f32(i & 1u) * 4.0 - 1.0, f32(i & 2u) * 2.0 - 1.0, 0.0, 1.0);
}

// Identity up to KNEE, so colors taken from the photos keep their contrast, then a film-like shoulder per channel that turns
// strong orange light golden. photo_to_scene in lighting.wgsl is the inverse.
const KNEE = 0.35;
fn tonemap(x: vec3f) -> vec3f {
  return min(x, 1.0 - (1.0 - KNEE) * exp((KNEE - max(x, vec3f(KNEE))) / (1.0 - KNEE)));
}

fn srgb(c: vec3f) -> vec3f {
  return select(1.055 * pow(c, vec3f(1.0 / 2.4)) - 0.055, 12.92 * c, c <= vec3f(0.0031308));
}

// Studio 161 with the Studio 168 skin and lens response. The live pass
// evaluates the colour curve once. The plate export resolves HDR first.
fn portrait_film(light: vec3f, uv: vec2f) -> vec3f {
  var c = pow(max(light,vec3f(0.)),vec3f(1./2.2));
  let lo = exp(-pow(c/.174,vec3f(1.78)));
  c = c * (1.-.083*lo) + vec3f(.047,.044,.041)*lo;
  c += vec3f(.006,.006,.009)*saturate(c/.43);
  let warm = saturate((c.r-c.b)*5.);
  let g = (c.g-.43)/.23;
  c += vec3f(.022,.009,0.)*warm*exp(-g*g) - vec3f(.009*(1.-warm),0.,.012*lo.b);
  let skinWeight = warm*saturate((c.r-.30)*3.1);
  c += skinWeight*(vec3f(-.003,-.006,-.006) + saturate((uv.y-.6)*6.)*vec3f(.020,.016,.004));
  let neutral = (1.-warm)*saturate((c.g-.30)*3.)*saturate((.83-c.g)*7.);
  c += neutral * (min(uv.y,.67)*.052-.015 + vec3f(.006,.017,.015) - uv.x*vec3f(.038,.052,.059)
                    - vec3f(0.,0.,.012*saturate(1.-uv.y*3.4)) - .017*saturate((uv.y-.28)/.4));
  let shade = (c.g-.242)/.088;
  c += vec3f(.008,.007,.006)*exp(-shade*shade);
  c += vec3f(.013,.028,.030)*saturate((c.r-.70)/.22)*saturate((c.r-c.b)/.085);
  c = min(c,1.-.14*exp(-max(vec3f(0.),c-.86)/.14));
  return c + vec3f(-.007,.003,.012)*warm;
}

fn hash(p: vec2f) -> f32 {
  let q = fract(p * vec2f(0.1031, 0.1030));
  let r = q + dot(q, q.yx + 33.33);
  return fract((r.x + r.y) * r.x);
}

fn light_at(pixel: vec2i) -> vec4f {
  let at = clamp(pixel, vec2i(0), vec2i(textureDimensions(scene))-1);
  let s = textureLoad(skin, at, 0);
  return vec4f(textureLoad(scene, at, 0).rgb + s.rgb, s.a);
}

fn resolve_light(p: vec4f) -> vec3f {
  let at = vec2i(p.xy);
  // Soften the transition where the depth of the skin jumps.
  let center = light_at(at);
  let a = light_at(at - vec2i(1, 0));
  let b = light_at(at + vec2i(1, 0));
  let d = light_at(at - vec2i(0, 1));
  let e = light_at(at + vec2i(0, 1));
  let jump = max(max(max(a.a, b.a), max(d.a, e.a)), center.a) - min(min(min(a.a, b.a), min(d.a, e.a)), center.a);
  let resolved = (2.0 * center.rgb + a.rgb + b.rgb + d.rgb + e.rgb) / 6.0;
  var light = select(center.rgb, resolved, jump > 15.0);
  if (STUDIO) {
    if (frame.sh[7].w >= 2.) { return light; }
    // At portrait distance the lashes and flash are subpixel features.
    // Reuse the depth-edge taps for a small reconstruction filter, fading
    // it out as the viewer zooms close enough to resolve the strands.
    let scale = frame.params.y;
    // Resolve sub-pixel dental edges in linear light. Include only mouth
    // pixels in this filter, never soften the lip texture or gloss.
    if (textureLoad(scene,at,0).a > 2.45 && center.a < .01) {
      let r = i32(clamp(round(scale*.30),1.,4.));
      let q = vec2i(r,r);
      let blur = light_at(at+q).rgb + light_at(at-q).rgb +
                 light_at(at+vec2i(r,-r)).rgb + light_at(at+vec2i(-r,r)).rgb;
      light = mix(resolved,blur*.25,.31);
    }
    var coverage = 0.;
    for (var i = 0u; i < 2u; i++) {
      let clip = frame.view_proj * vec4f(frame.eye[i].xyz + 10.*frame.gaze[i].xyz, 1.);
      let pixel = (.5 + vec2f(.5,-.5)*clip.xy/clip.w) * frame.viewport.xy;
      let offset = (p.xy-pixel) * vec2f(1.,1.58) / scale;
      coverage = max(coverage, 1.-smoothstep(14.,25.,length(offset)));
    }
    light = mix(light, resolved, .24 * coverage * (1.-smoothstep(3.,8.,scale)));
  }
  return light;
}

@fragment fn fs(@builtin(position) p: vec4f) -> @location(0) vec4f {
  let light = resolve_light(p);
  if (STUDIO && frame.sh[7].w >= 2.) { return vec4f(light,1.); }
  return room_post(p,light);
}

fn display_light(p: vec4f, light: vec3f) -> vec4f {
  var c = srgb(tonemap(light * frame.params.x));
  if (STUDIO && frame.sh[7].w == 1.) { c = portrait_film(light, p.xy * frame.viewport.zw); }
  // Triangular noise, strongest in the midtones; also hides 8 bit banding in the sky.
  let shift = fract(frame.camera.w * 7.13) * 512.0;
  let grain = hash(p.xy + shift) + hash(p.yx + shift + 91.7) - 1.0;
  return vec4f(c + grain * (0.0025 + 0.012 * c * (1.0 - c)), 1.0);
}

fn room_display(p: vec4f, light: vec3f, alpha: f32) -> vec4f {
  if (alpha <= 0.) { return vec4f(0.); }
  return vec4f(saturate(display_light(p,light).rgb)*alpha,alpha);
}
fn room_post(p: vec4f, light: vec3f) -> vec4f {
  let at = vec2i(p.xy);
  let depth = textureLoad(skin,at,0).a;
  let alpha = saturate(max(textureLoad(scene,at,0).a,depth/max(1.,frame.optics.x)));
  return room_display(p,light/max(.000001,alpha),alpha);
}
