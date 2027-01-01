// Optional experiment. Evaluate the lighting lobes once for the centre of
// each ribbon, then share that result between the two edge vertices.
@group(1) @binding(4) var<storage,read_write> outputLight: array<LightSample>;
@group(1) @binding(5) var<uniform> ranges: vec4u; // solid, fine, wisps, full solid pool
@compute @workgroup_size(64)
fn shade_points(@builtin(global_invocation_id) id: vec3u) {
  let index = id.x+id.y*65536u;
  let main = (ranges.x+ranges.y)*SHORT_POINTS;
  if (index>=main+ranges.z*LONG_POINTS) { return; }
  var strand = index/SHORT_POINTS;
  var point = index%SHORT_POINTS;
  var targetIndex = index;
  if (index>=main) {
    strand = SHORT+(index-main)/LONG_POINTS;
    point = (index-main)%LONG_POINTS;
    targetIndex = SHORT*SHORT_POINTS+(index-main);
  } else if (strand>=ranges.x) {
    strand += ranges.w-ranges.x;
    targetIndex += (ranges.w-ranges.x)*SHORT_POINTS;
  }
  let c = ribbon(point*2u, strand+1u).lit;
  outputLight[targetIndex]=LightSample(c.r,c.g,c.b);
}
