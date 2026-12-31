/* Exact authored R46 render-resource ownership adapter. No geometry, UV,
 * material value, encoded image or source placement is edited. The foreign
 * parser objects remain internal; only global renderer-owned objects enter
 * the world. Refuse an unrecognized hierarchy or attribute type.
 */
export function rewrapStaticR46(Three,gltf){
 if(Three!==globalThis.THREE||String(Three.REVISION)!=='160')throw Error('Exact renderer Three r160 required');
 const src=gltf.scene;
 if(!src?.isGroup||src.children.length!==1||!src.children[0].isMesh||src.children[0].children.length)throw Error('Unrecognized authored R46 static scene topology');
 const from=src.children[0],g=from.geometry,m=from.material;
 if(g.attributes.position.count!==212806||g.index?.count!==1147515||Object.keys(g.morphAttributes||{}).length||Object.keys(g.attributes).sort().join(',')!=='normal,position,uv'||m.type!=='MeshStandardMaterial'||Array.isArray(m))throw Error('Unrecognized authored R46 render resources');
 const geometry=new Three.BufferGeometry();
 function attribute(a){
   if(a.isInterleavedBufferAttribute||!a.array||a.isInstancedBufferAttribute)throw Error('Unexpected authored attribute');
   const result=new Three.BufferAttribute(new a.array.constructor(a.array),a.itemSize,a.normalized);
   result.name=a.name;result.setUsage(a.usage);result.gpuType=a.gpuType;return result;
 }
 for(const [k,a] of Object.entries(g.attributes))geometry.setAttribute(k,attribute(a));
 geometry.setIndex(attribute(g.index));for(const x of g.groups)geometry.addGroup(x.start,x.count,x.materialIndex);geometry.setDrawRange(g.drawRange.start,g.drawRange.count);geometry.name=g.name;
 if(g.boundingBox)geometry.boundingBox=new Three.Box3().copy(g.boundingBox);if(g.boundingSphere)geometry.boundingSphere=new Three.Sphere().copy(g.boundingSphere);
 const textures=new Map(),sources=new Map();
 function texture(input){
   if(!input)return null;if(textures.has(input))return textures.get(input);
   let source=sources.get(input.source);
   if(!source){source=new Three.Source(input.source.data);if('dataReady' in input.source)source.dataReady=input.source.dataReady;sources.set(input.source,source);}
   // Global Texture.copy marks its source for upload. Shadow the foreign
   // source before calling copy so its version is never altered. All other
   // sampler fields are read from the actual parser texture.
   const view=Object.create(input);Object.defineProperty(view,'source',{value:source});
   const t=new Three.Texture().copy(view);
   textures.set(input,t);return t;
 }
 const material=new Three.MeshStandardMaterial().copy(m);
 for(const [k,v] of Object.entries(m))if(v?.isTexture)material[k]=texture(v);
 function transform(to,old){
   to.name=old.name;to.position.copy(old.position);to.quaternion.copy(old.quaternion);to.scale.copy(old.scale);
   to.matrix.copy(old.matrix);to.matrixAutoUpdate=old.matrixAutoUpdate;to.matrixWorldAutoUpdate=old.matrixWorldAutoUpdate;
   to.visible=old.visible;to.layers.mask=old.layers.mask;to.castShadow=old.castShadow;to.receiveShadow=old.receiveShadow;
   to.frustumCulled=old.frustumCulled;to.renderOrder=old.renderOrder;to.userData=JSON.parse(JSON.stringify(old.userData||{}));return to;
 }
 const scene=transform(new Three.Group(),src),mesh=transform(new Three.Mesh(geometry,material),from);
 scene.add(mesh);
 // Do not dispose any foreign parser resource or close the shared ImageBitmap.
 // Only this owned scene enters the render graph; source remains internal.
 return scene;
}
