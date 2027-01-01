// The same edge-local transform as core/hair.zig. One invocation carries
// an entire fibre so the seven points share the same orthonormal basis.
struct Rooted {
  look: vec4f,
  points: array<vec4f,7>,
  edge: vec4u,
}
@group(0) @binding(0) var<storage, read> mesh: array<f32>;
@group(0) @binding(1) var<storage, read> roots: array<Rooted>;
@group(0) @binding(2) var<storage, read_write> posed: array<vec4f>;
fn load3(k:u32) -> vec3f {
  return vec3f(mesh[k],mesh[k+1],mesh[k+2]);
}

@compute @workgroup_size(64)
fn pose_fibres(@builtin(global_invocation_id) id: vec3u) {
  let i = id.x;
  if (i>=arrayLength(&roots)) { return; }
  let edge = roots[i].edge;
  let origin = load3(6u*edge.x);
  let along = load3(6u*edge.y)-origin;
  let n = load3(6u*edge.z+3u);
  let x = normalize(along*dot(n,n)-n*dot(along,n));
  let z = normalize(n);
  let y = cross(z,x);
  posed[8u*i] = roots[i].look;
  for (var k=0u; k<7u; k++) {
    let point = roots[i].points[k];
    posed[8u*i+1u+k] = vec4f(origin+x*point.x+y*point.y+z*point.z,point.w);
  }
}
