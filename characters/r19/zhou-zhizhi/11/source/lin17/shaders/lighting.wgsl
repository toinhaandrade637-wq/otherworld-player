// @claudia shadow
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

// @claudia reflectance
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
