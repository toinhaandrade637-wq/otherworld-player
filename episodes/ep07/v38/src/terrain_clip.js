// Clip both local shore meshes to their own gravity side, preserving UVs and vertex colours.
window.EP07BedrockCut={trim(T,g,y){
 const a=g.attributes, pos=a.position, idx=g.index.array, result={}, out=[],cache=new Map;
 // Keep original buffers in place. Only the new seam needs interpolated attributes.
 for(const k in a)result[k]=[];
 function cut(i,j){
  if(i>j)[i,j]=[j,i];const key=i*pos.count+j;
  if(cache.has(key))return cache.get(key);
  const t=(y-pos.getY(i))/(pos.getY(j)-pos.getY(i));if(t<1e-7)return i;if(t>.9999999)return j;
  const n=pos.count+result.position.length/3;
  for(const k in a){const b=a[k],s=b.itemSize;for(let c=0;c<s;c++)result[k].push(b.array[i*s+c]*(1-t)+b.array[j*s+c]*t)}
  cache.set(key,n);return n
 }
 // Preserve exactly the original winding and first-occurrence indexing.
 // Most coast facets never intersect the cut plane: avoid allocating a
 // polygon/Set per such triangle and reuse one scratch polygon at the seam.
 const above=new Uint8Array(pos.count);for(let i=0;i<pos.count;i++)above[i]=Number(pos.getY(i)>=y);
 const distinct=(i,j,k)=>i!==j&&j!==k&&i!==k,poly=[];
 for(let f=0;f<idx.length;f+=3){const i=idx[f],j=idx[f+1],k=idx[f+2],n=above[i]+above[j]+above[k];
  if(n===3){if(distinct(i,j,k))out.push(i,j,k);continue;}if(n===0)continue;
  poly.length=0;for(let m=0;m<3;m++){let a=idx[f+m],b=idx[f+(m+1)%3],u=above[a],v=above[b];if(u)poly.push(a);if(u!==v)poly.push(cut(a,b));}
  for(let k=2;k<poly.length;k++)if(distinct(poly[0],poly[k-1],poly[k]))out.push(poly[0],poly[k-1],poly[k]);
 }
 const remap=new Int32Array(pos.count+result.position.length/3);remap.fill(-1);const source=[];
 for(let i=0;i<out.length;i++){const k=out[i];if(remap[k]<0){remap[k]=source.length;source.push(k);}out[i]=remap[k];}
 for(const k in a){let s=a[k].itemSize,buf=new Float32Array(source.length*s);for(let j=0;j<source.length;j++){
  const id=source[j],offset=id<pos.count?id:id-pos.count,attr=id<pos.count?a[k].array:result[k];
  for(let c=0;c<s;c++)buf[j*s+c]=attr[offset*s+c];
 }g.setAttribute(k,new T.BufferAttribute(buf,s))}
 g.setIndex(out);g.computeBoundingBox();g.computeBoundingSphere();return g
}};
