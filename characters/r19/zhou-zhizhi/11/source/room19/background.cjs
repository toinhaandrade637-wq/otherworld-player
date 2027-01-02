'use strict'

// Change only the in-memory copy for the transparent room. The offline
// portrait, its raw HDR capture mode and all source assets stay independent.
function replaceOnce(text, from, to) {
  const i = text.indexOf(from)
  if (i < 0 || text.indexOf(from, i + from.length) !== -1)
    throw Error('Unexpected LinXu bundle near ' + from.slice(0, 60))
  return text.slice(0, i) + to + text.slice(i + from.length)
}

module.exports = function transparentPortrait(html) {
  const mark = 'globalThis.localBundle='
  const start = html.indexOf(mark) + mark.length
  const end = html.indexOf(';\nglobalThis.notices=', start)
  if (start < mark.length || end < start) throw Error('LinXu localBundle missing')
  const bundle = JSON.parse(html.slice(start, end))
  const shader = (file, edit) => {
    const key = 'shaders/' + file + '.wgsl'
    const original = Buffer.from(bundle[key], 'base64').toString('utf8')
    bundle[key] = Buffer.from(edit(original)).toString('base64')
  }

  // The lens already composites MSAA, skin, and defocused hair over black.
  // Encode straight light once, then premultiply in the canvas colour space.
  shader('lens', source => replaceOnce(source, `  var light = layer.rgb*(alpha/max(.000001,layer.a));
  if (alpha<1.) {
    let ndc = uv*vec2f(2.,-2.)+vec2f(-1.,1.);
    let rows = transpose(frame.view_proj);
    let ray = cross(rows[1].xyz-ndc.y*rows[3].xyz,rows[0].xyz-ndc.x*rows[3].xyz);
    light += studio_wall(p.xy,ray)*(1.-saturate(alpha));
  }
  return display_light(p,light);`,
    '  return room_display(p,layer.rgb/max(.000001,layer.a),saturate(alpha));'))

  // Non-lens fallback. Scene alpha doubles as the skin detail gain, so
  // depth-weighted skin coverage must be considered before compositing.
  shader('background', source => replaceOnce(source, `  if (frame.sh[7].w > .5) { return SceneOut(vec4f(.41,.41,.41,1.),vec4f(0.)); }
  return SceneOut(vec4f(studio_wall(in.clip.xy,in.ray),0.),vec4f(0.));`,
    '  return SceneOut(vec4f(0.),vec4f(0.));'))
  shader('post', source => replaceOnce(source, '  return display_light(p,light);',
    '  return room_post(p,light);') + `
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
`)
  shader('shutter', source => replaceOnce(source, 'return display_light(p,shutter_light(p));',
    'return room_post(p,shutter_light(p));'))

  const js = replaceOnce(html.slice(end), 'alphaMode: "opaque"', 'alphaMode: "premultiplied"')
  return html.slice(0, start) + JSON.stringify(bundle) + js
}
