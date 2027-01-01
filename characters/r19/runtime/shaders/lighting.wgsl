// Copyright (C) 2026 David Dalcu. Part of super-real, AGPL-3.0 with a credit clause, see NOTICE.
// Lighting helpers for every scene material; hosts prepend this file after common.wgsl.
// Units: sun_color and ambient() have 1/pi folded in, ggx() has NdotL and pi folded in. A lit surface is therefore
//   albedo * (sun_color * max(dot(n, l), 0) * sun_shadow + ambient(n) * ao) + sun_color * sun_shadow * ggx(n, v, l, ...)

const SHADOW_TEXEL = 1.0 / 2048.0;

// Lit fraction, 0..1. n is the geometric normal; it pushes the lookup off the surface to avoid self shadowing.
// 5x5 tent from 9 bilinear comparisons (Castano, "Shadow Mapping Summary").
fn sun_shadow(pos: vec3f, n: vec3f) -> f32 {
  let slope = 1.0 - saturate(dot(n, frame.sun_dir.xyz));
  let clip = frame.sun_view_proj * vec4f(pos + n * (0.35 + 0.9 * slope), 1.0);
  let st = (clip.xy * vec2f(0.5, -0.5) + 0.5) * 2048.0;
  let base = floor(st + 0.5);
  let f = st + 0.5 - base;
  let o = (base - 0.5) * SHADOW_TEXEL;
  let w0 = 4.0 - 3.0 * f;
  let w2 = 1.0 + 3.0 * f;
  let p0 = ((3.0 - 2.0 * f) / w0 - 2.0) * SHADOW_TEXEL;
  let p1 = ((3.0 + f) / 7.0) * SHADOW_TEXEL;
  let p2 = (f / w2 + 2.0) * SHADOW_TEXEL;
  let z = clip.z;
  let row0 = w0.x * tap(o + vec2f(p0.x, p0.y), z) + 7.0 * tap(o + vec2f(p1.x, p0.y), z) + w2.x * tap(o + vec2f(p2.x, p0.y), z);
  let row1 = w0.x * tap(o + vec2f(p0.x, p1.y), z) + 7.0 * tap(o + vec2f(p1.x, p1.y), z) + w2.x * tap(o + vec2f(p2.x, p1.y), z);
  let row2 = w0.x * tap(o + vec2f(p0.x, p2.y), z) + 7.0 * tap(o + vec2f(p1.x, p2.y), z) + w2.x * tap(o + vec2f(p2.x, p2.y), z);
  return (w0.y * row0 + 7.0 * row1 + w2.y * row2) / 144.0;
}
fn tap(uv: vec2f, z: f32) -> f32 {
  return textureSampleCompareLevel(shadow_map, shadow_samp, uv, z);
}

// A small disk around the receiver approximates a broader penumbra on
// diffuse materials. Project along its tangent plane to avoid self-shadow
// on steeply curved arms. Keep the original PCF footprint at contacts.
fn diffuse_shadow(pos: vec3f, n: vec3f, radius: f32) -> f32 {
  let center = sun_shadow(pos,n);
  if(radius<.33){ return center; }
  let axis = select(vec3f(0.,1.,0.),vec3f(1.,0.,0.),abs(n.y)>.84);
  let t = normalize(cross(n,axis));
  let b = cross(n,t);
  let start = frame.sun_view_proj*vec4f(pos+n*1.18,1.);
  let tx = frame.sun_view_proj*vec4f(t*radius,0.);
  let ty = frame.sun_view_proj*vec4f(b*radius,0.);
  var disk = vec2f(.957,.29);
  var lit = 0.;
  for(var i=0; i<24; i++){
    let step = sqrt((f32(i)+.5)/24.);
    let c = start+step*(disk.x*tx+disk.y*ty);
    lit += tap(c.xy*vec2f(.5,-.5)+.5,c.z);
    disk = vec2f(-.737369*disk.x-.675490*disk.y,.675490*disk.x-.737369*disk.y);
  }
  return mix(center,lit/24.,.86*smoothstep(.33,2.4,radius));
}

// Sky and ground light. frame.sh is irradiance already convolved with the cosine lobe, divided by pi, with the basis
// constants folded in, in the order 1, y, z, x, xy, yz, 3zz-1, xz, xx-yy.
fn sh_light(n: vec3f, linear: f32, quadratic: f32) -> vec3f {
  let a = frame.sh[1].rgb * n.y + frame.sh[2].rgb * n.z + frame.sh[3].rgb * n.x;
  let b = frame.sh[4].rgb * (n.x * n.y) + frame.sh[5].rgb * (n.y * n.z) + frame.sh[6].rgb * (3.0 * n.z * n.z - 1.0)
    + frame.sh[7].rgb * (n.x * n.z) + frame.sh[8].rgb * (n.x * n.x - n.y * n.y);
  return max(frame.sh[0].rgb + a * linear + b * quadratic, vec3f(0.0));
}
// Light arriving around the normal, for diffuse.
fn ambient(n: vec3f) -> vec3f {
  return sh_light(n, 1.0, 1.0);
}
// Light arriving around a reflection vector, for specular: undoes part of the cosine blur. Multiply by env_brdf().
fn ambient_specular(r: vec3f, roughness: f32) -> vec3f {
  return sh_light(r, mix(1.5, 1.0, roughness), mix(3.0, 1.0, roughness));
}

// Specular reflection of a light from l: GGX with the height-correlated visibility approximation and Schlick Fresnel.
fn ggx(n: vec3f, v: vec3f, l: vec3f, roughness: f32, f0: vec3f) -> vec3f {
  let h = normalize(v + l);
  let nl = saturate(dot(n, l));
  let nv = max(dot(n, v), 0.02);
  let nh = saturate(dot(n, h));
  let a = roughness * roughness;
  let d = a / (nh * nh * (a * a - 1.0) + 1.0);
  let vis = 0.5 / mix(2.0 * nl * nv, nl + nv, a);
  let f = f0 + (1.0 - f0) * pow(1.0 - saturate(dot(v, h)), 5.0);
  return f * (d * d * vis * nl);
}

// Share of uniform surrounding light reflected toward the viewer (Karis, "Physically Based Shading on Mobile").
fn env_brdf(nv: f32, roughness: f32, f0: vec3f) -> vec3f {
  let r = vec4f(1.0, 0.0425, 1.04, -0.04) - roughness * vec4f(1.0, 0.0275, 0.572, -0.022);
  let k = min(r.x * r.x, exp2(-9.28 * nv)) * r.x + r.y;
  return f0 * (k * -1.04 + r.z) + (k * 1.04 + r.w);
}

// Scene radiance that post.wgsl turns back into this (linear) photo color at exposure 1.
fn photo_to_scene(c: vec3f) -> vec3f {
  return select(c, 0.35 - 0.65 * log(max(1.0 - c, vec3f(0.002)) / 0.65), c > vec3f(0.35));
}

// Where background_tex shows the unit direction d, pointing away from the camera or the reflecting point.
// Straight behind him (-z) is u = 0.5, +x is right, the sky is up. Texels are densest around the horizon and behind him,
// where the camera looks.
fn background_uv(d: vec3f) -> vec2f {
  let side = d.x / max(length(d.xz), 1e-5);
  return vec2f(0.5 + (atan2(d.x, -d.z) + 0.5 * side) * 0.15915494, 0.5 - 0.625 * d.y / (abs(d.y) + 0.25));
}

// Shared by the studio background pass and the unfiltered backdrop in
// the DOF composite. Both evaluate the same flash shadow at this pixel.
// Light occluded by the instep and heel in the studio floor plane.
// Units throughout this shader are local millimeters.
fn sole_contact(d:vec2f) -> f32 {
  let v = vec2f(d.x, d.y-clamp(d.y,-57.,133.));
  let ellipse = vec2f(54.+6.*smoothstep(0.,90.,d.y),53.);
  let edge = max(0.,length(v/ellipse)-.84);
  return .49*exp(-edge*edge*7.2)+.21*exp(-edge*edge*.49);
}

fn studio_wall(pixel: vec2f, direction: vec3f) -> vec3f {
  let ray = normalize(direction);
  let vignette = dot(pixel * frame.viewport.zw - .5, pixel * frame.viewport.zw - .5);
  var wall = vec3f(.784, .778, .769) * (1.0 - .14 * vignette);
  let wide=smoothstep(680.,1350.,frame.viewport.y/max(frame.params.y,.1));
  if (wide>0. && ray.y < -.0001 && frame.camera.y > -1589.38) {
    let floorPoint=frame.camera.xyz+ray*((-1589.38-frame.camera.y)/ray.y);
    let r=floorPoint.xz-vec2f(6.8,-95.);
    let diffuse=exp(-dot(r,r)/1150000.);
    let clip=frame.sun_view_proj*vec4f(floorPoint,1.);
    var shade=0.;
    if(max(abs(clip.x),abs(clip.y))<.97 && clip.z<1.) {
      let border=1.-smoothstep(.69,.97,max(abs(clip.x),abs(clip.y)));
      let area=1.-smoothstep(.79,1.,clip.z);
      shade=(1.-sun_shadow(floorPoint,vec3f(0.,1.,0.)))*border*area*(1.-smoothstep(70.,370.,length(r)));
    }
    let contact=sole_contact(r-vec2f(-99.5,-22.5))+sole_contact(r-vec2f(99.5,22.5));
    wall*=1.-wide*(diffuse*.095+shade*.068+.82*contact);
  }
  if (wide<1. && ray.z < -.1 && frame.camera.z > -439.) {
    let pos = frame.camera.xyz + ray * ((-439. - frame.camera.z) / ray.z);
    let uv = (frame.sun_view_proj * vec4f(pos, 1.)).xy * vec2f(.5, -.5) + .5;
    let edge = max(abs(uv.x - .5), abs(uv.y - .5));
    var shadow = 0.;
    if (edge < .53) {
      // Soft-edged rectangular flash. A value of 1 in the cleared map means air.
      let rotation = 6.283 * fract(52.982 * fract(dot(pixel,vec2f(.06711056,.00583715))));
      for (var k = 0u; k < 24u; k++) {
        let a = 2.399963 * f32(k) + rotation;
        let sample_uv = uv + vec2f(cos(a),sin(a)) * sqrt(f32(k) + .5) * vec2f(.008,.0055);
        shadow += 1. - textureSampleCompareLevel(shadow_map, shadow_samp, sample_uv, .99999);
      }
    }
    wall *= 1. - (1.-wide)*shadow * (.32/24.) * smoothstep(.53,.45,edge) * vec3f(.96,1.,1.07);
  }
  return wall;
}
