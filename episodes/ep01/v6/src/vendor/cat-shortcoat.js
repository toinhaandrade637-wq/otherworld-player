// Reversible bind-space short-coat morphology for the existing CC0 Maine
// Coon native mesh. This never creates a replacement display mesh or
// collision proxy. Every weight/joint/UV/index and all 55 bones remain.
// Drop the single import/call to restore the original asset exactly.
export async function applyShortcoatMorph(gltf, fetcher=fetch) {
  let mesh=null;gltf.scene.traverse(o=>{if(o.isSkinnedMesh&&!mesh)mesh=o;});
  if(!mesh)throw Error('short coat: native skinned mesh missing');
  const g=mesh.geometry,p=g.attributes.position,n=g.attributes.normal;
  if(p.count!==288364||g.index?.count!==900000||mesh.skeleton.bones.length!==55||!n||!g.attributes.skinIndex||!g.attributes.skinWeight)
    throw Error('short coat: unexpected native topology (not its original CC0 mesh)');
  // Deterministically gzipped, <740 KB pieces keep repository object
  // payloads modest. Decompression preserves each original Float32.
  const base='assets/models/',expected='d17449c03ec628adcaf50fd9b687a5189ad4521a4ca1c9035cc2661e49b0f26a',expectedCombined='8abe117233b3d1735c62ada0a107f1f48799580b61120b4668fc712a3cac4461',expectedNormalPatch='a61c8f32615e3a1b18c2aaeaeb3ecc8c1e33970cd1300c2e16f34dc3533543a9';
  const manifestResponse=await fetcher(base+'cat-shortcoat-delta-manifest.json',{cache:'no-cache'});
  if(!manifestResponse.ok)throw Error('short coat manifest '+manifestResponse.status);
  const manifest=await manifestResponse.json();
  if(manifest.version!==2||manifest.format!=='CSD2+CSN1+gzip'||manifest.bytes!==4309584||manifest.sha256!==expectedCombined||manifest.positionBytes!==3391808||manifest.positionSha256!==expected||manifest.normalPatchBytes!==917776||manifest.normalPatchSha256!==expectedNormalPatch||
     !Array.isArray(manifest.parts)||manifest.parts.length!==4||!Number.isFinite(manifest.compressedBytes))
    throw Error('short coat manifest mismatch');
  const sha=async a=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',a)),v=>v.toString(16).padStart(2,'0')).join('');
  const parts=await Promise.all(manifest.parts.map(async (part,i)=>{
    if(part.file!=='cat-shortcoat-delta.gz.part'+String(i).padStart(2,'0')||part.bytes>740000||part.bytes<=0)throw Error('short coat manifest part mismatch');
    const r=await fetcher(base+part.file,{cache:'no-cache'});if(!r.ok)throw Error('short coat delta part '+r.status);const a=await r.arrayBuffer();
    if(a.byteLength!==part.bytes||await sha(a)!==part.sha256)throw Error('short coat delta part corrupted');return a;
  }));
  const compressed=new Uint8Array(manifest.compressedBytes);let offset=0;
  for(const a of parts){compressed.set(new Uint8Array(a),offset);offset+=a.byteLength;}
  if(offset!==compressed.length||await sha(compressed)!==manifest.compressedSha256)throw Error('short coat gzip corrupted');
  if(typeof DecompressionStream!=='function')throw Error('short coat requires standard gzip decompression');
  const payload=await new Response(new Blob([compressed]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  if(payload.byteLength!==manifest.bytes||await sha(payload)!==expectedCombined)throw Error('short coat exact Float32 payload corrupted');
  const b=payload.slice(0,manifest.positionBytes),nb=payload.slice(manifest.positionBytes);
  if(await sha(b)!==expected||await sha(nb)!==expectedNormalPatch)throw Error('short coat position/normal patch corrupted');
  const d=new DataView(b);
  if(b.byteLength<16||d.getUint32(0,true)!==0x32445343||d.getUint32(4,true)!==p.count||d.getUint32(12,true)!==16)
    throw Error('short coat invalid delta header');
  const count=d.getUint32(8,true);if(b.byteLength!==16+count*16||count!==211987)throw Error('short coat delta size mismatch');
  const oldNormals=new Float32Array(n.count*3),changed=new Uint8Array(p.count),magnitudes=new Float32Array(p.count);
  for(let i=0;i<n.count;i++){oldNormals[i*3]=n.getX(i);oldNormals[i*3+1]=n.getY(i);oldNormals[i*3+2]=n.getZ(i);}
  let prev=-1,max=0;
  const ix=g.attributes.skinIndex,sw=g.attributes.skinWeight;
  // Strict geometry guard: original paw/lower-leg and entire face/ear/jaw
  // region never receives a displacement, independently of the offline
  // proof. This also protects the exact native skin-driven contact checks.
  const pawBones=new Set([5,6,10,11,20,21,26,27]),pawAny=new Set([4,5,6,9,10,11,19,20,21,25,26,27]),faceBones=new Set([29,...Array.from({length:12},(_,i)=>36+i)]);
  const pawSeed=new Uint8Array(p.count),pawAdjacent=new Uint8Array(p.count),legCoreIndices=[];
  const protectedV2bIndices=[],expectedProtectedPosition='98d8116ed2dd300448b829e85f4315ec45a914bae83382d7f8b34a4b14310cf4',expectedProtectedNormal='1adaacc9768a3ef4303d2dcb8050cb732107fe9fbd39155097ddb224d524d240';
  const expectedLegV1='660743b40fe02999ebc871dc89976e0bbadbc033a270b4901be2ccf8cb6a1987';
  for(let i=0;i<p.count;i++){
    if(p.getY(i)<.30&&Math.abs(p.getX(i))>.045&&p.getZ(i)<.335)legCoreIndices.push(i);
    const j=[ix.getX(i),ix.getY(i),ix.getZ(i),ix.getW(i)],w=[sw.getX(i),sw.getY(i),sw.getZ(i),sw.getW(i)];
    if(j.reduce((sum,v,k)=>sum+(pawBones.has(v)?w[k]:0),0)>.5)pawSeed[i]=1;
  }
  for(let j=0;j<g.index.count;j+=3){const a=g.index.getX(j),b=g.index.getX(j+1),c=g.index.getX(j+2);if(pawSeed[a]||pawSeed[b]||pawSeed[c])pawAdjacent[a]=pawAdjacent[b]=pawAdjacent[c]=1;}
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i),j=[ix.getX(i),ix.getY(i),ix.getZ(i),ix.getW(i)],w=[sw.getX(i),sw.getY(i),sw.getZ(i),sw.getW(i)],
      sumFor=ids=>j.reduce((sum,v,k)=>sum+(ids.has(v)?w[k]:0),0),
      face=(sumFor(faceBones)>1e-7&&y>.43&&z>.399&&y<.635&&Math.abs(x)<.087)||(z>.430&&y>.43&&y<.635)||(z>.445&&y>.42&&y<.635),
      core=y<.30&&Math.abs(x)>.045&&z<.335;
    if(pawAdjacent[i]||sumFor(pawAny)>1e-7||y<.14||face||core||y>.60)protectedV2bIndices.push(i);
  }
  const protectedValues=a=>{const out=new Float32Array(protectedV2bIndices.length*3);for(let k=0;k<protectedV2bIndices.length;k++){const i=protectedV2bIndices[k];out[k*3]=a.getX(i);out[k*3+1]=a.getY(i);out[k*3+2]=a.getZ(i);}return out;};
  for(let j=0;j<count;j++){
    const k=16+j*16,i=d.getUint32(k,true),dx=d.getFloat32(k+4,true),dy=d.getFloat32(k+8,true),dz=d.getFloat32(k+12,true),mag=Math.hypot(dx,dy,dz);
    if(i<=prev||i>=p.count||!Number.isFinite(mag)||mag>.092)throw Error('short coat delta record invalid');
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i),joints=[ix.getX(i),ix.getY(i),ix.getZ(i),ix.getW(i)],weights=[sw.getX(i),sw.getY(i),sw.getZ(i),sw.getW(i)],
      sumFor=ids=>joints.reduce((sum,v,k)=>sum+(ids.has(v)?weights[k]:0),0);
    const actualFace=(sumFor(faceBones)>1e-7&&y>.43&&z>.399&&y<.635&&Math.abs(x)<.087)||(z>.430&&y>.43&&y<.635)||(z>.445&&y>.42&&y<.635),
      legCore=y<.30&&Math.abs(x)>.045&&z<.335;
    if(pawAdjacent[i]||sumFor(pawAny)>1e-7||y<.14||actualFace)
      throw Error('short coat protected native paw triangle/central face');
    p.setXYZ(i,p.getX(i)+dx,p.getY(i)+dy,p.getZ(i)+dz);changed[i]=1;magnitudes[i]=mag;max=Math.max(max,mag);prev=i;
  }
  // v2b legCore must remain the exact prior safely-shaped v1 mesh,
  // including prior nonzero deltas. Never undo those deltas via a hard
  // original-position mask (the rejected v2 boundary defect).
  const legPos=new Float32Array(legCoreIndices.length*3);
  for(let k=0;k<legCoreIndices.length;k++){const i=legCoreIndices[k];legPos[k*3]=p.getX(i);legPos[k*3+1]=p.getY(i);legPos[k*3+2]=p.getZ(i);}
  if(legCoreIndices.length!==53970||manifest.legCoreV1PositionSHA256!==expectedLegV1||await sha(legPos)!==expectedLegV1)
    throw Error('short coat legCore changed from verified v1');
  if(protectedV2bIndices.length!==102509||manifest.protectedV2bPositionSHA256!==expectedProtectedPosition||await sha(protectedValues(p))!==expectedProtectedPosition)throw Error('short coat v2b protected positions changed');
  p.needsUpdate=true;
  // Recompute actual geometric normals and keep untouched vertices'
  // original shading byte-for-byte. Modest body deltas blend smoothly
  // into the original sculpt normals, tail uses the modified geometry.
  g.computeVertexNormals();const m=g.attributes.normal;
  for(let i=0;i<m.count;i++){
    if(!changed[i]){m.setXYZ(i,oldNormals[i*3],oldNormals[i*3+1],oldNormals[i*3+2]);continue;}
    const a=Math.min(1,magnitudes[i]/.009),x=oldNormals[i*3]*(1-a)+m.getX(i)*a,y=oldNormals[i*3+1]*(1-a)+m.getY(i)*a,z=oldNormals[i*3+2]*(1-a)+m.getZ(i)*a,L=Math.hypot(x,y,z)||1;
    m.setXYZ(i,x/L,y/L,z/L);
  }
  // Preserve exact protected V2b normals and apply localized 3D geometric
  // neighborhood-averaged ruff shading on the existing native mesh.
  const nd=new DataView(nb),normalCount=nd.getUint32(8,true),
    expectedLegNormal='c8fe5f1a66a8b85220e38b7253e0e28c659b91d768086bfcfd7a6ef7354c8a91';
  if(nd.getUint32(0,true)!==0x314e5343||nd.getUint32(4,true)!==p.count||nd.getUint32(12,true)!==16||
     normalCount!==57360||nb.byteLength!==16+normalCount*16)throw Error('short coat leg normal patch mismatch');
  let last=-1;for(let j=0;j<normalCount;j++){
    const k=16+j*16,i=nd.getUint32(k,true),x=nd.getFloat32(k+4,true),y=nd.getFloat32(k+8,true),z=nd.getFloat32(k+12,true);
    if(i<=last||i>=p.count||!Number.isFinite(x+y+z)||Math.abs(Math.hypot(x,y,z)-1)>.02)throw Error('short coat leg normal record invalid');
    m.setXYZ(i,x,y,z);last=i;
  }
  const legNormal=new Float32Array(legCoreIndices.length*3);
  for(let k=0;k<legCoreIndices.length;k++){const i=legCoreIndices[k];legNormal[k*3]=m.getX(i);legNormal[k*3+1]=m.getY(i);legNormal[k*3+2]=m.getZ(i);}
  if(manifest.legCoreV1NormalSHA256!==expectedLegNormal||await sha(legNormal)!==expectedLegNormal)throw Error('short coat legCore normals differ from verified v1');
  if(manifest.protectedV2bNormalSHA256!==expectedProtectedNormal||await sha(protectedValues(m))!==expectedProtectedNormal)throw Error('short coat v2b protected normals changed');
  m.needsUpdate=true;g.computeBoundingBox();g.computeBoundingSphere();
  mesh.userData.shortcoatMorph={nativeVertices:p.count,bones:mesh.skeleton.bones.length,affected:count,maxNativeDisplacement:max,protectedSkinUnchanged:true,pawTriangleNeighborsProtected:true,centralFaceProtected:true,reversibleBindPositionOnly:true,refinedEarsRuff:true,ruffSurfaceV3:true,protectedV2bPositionsNormalsExact:true,protectedV2bCount:protectedV2bIndices.length,legCoreV1PositionsExact:true,legCoreV1PositionSHA256:expectedLegV1,legCoreV1NormalsExact:true,legCoreV1NormalSHA256:expectedLegNormal,normalPatchRecords:normalCount,deltaSHA256:expected,combinedSHA256:expectedCombined,compressedBytes:compressed.length};
  return mesh.userData.shortcoatMorph;
}
