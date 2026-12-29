// Clip both local shore meshes to their own gravity side, preserving UVs and vertex colours.
window.EP07BedrockCut={trim(T,g,y){
 const a=g.attributes, pos=a.position, idx=g.index.array, result={}, out=[],cache=new Map;
 for(const k in a)result[k]=Array.from(a[k].array);
 function cut(i,j){
  if(i>j)[i,j]=[j,i];const key=i*pos.count+j;
  if(cache.has(key))return cache.get(key);
  const t=(y-pos.getY(i))/(pos.getY(j)-pos.getY(i));if(t<1e-7)return i;if(t>.9999999)return j;
  const n=result.position.length/3;
  for(const k in a){const b=a[k],s=b.itemSize;for(let c=0;c<s;c++)result[k].push(b.array[i*s+c]*(1-t)+b.array[j*s+c]*t)}
  cache.set(key,n);return n
 }
 for(let f=0;f<idx.length;f+=3){let p=[];for(let m=0;m<3;m++){let i=idx[f+m],j=idx[f+(m+1)%3],u=pos.getY(i)>=y,v=pos.getY(j)>=y;if(u)p.push(i);if(u!==v)p.push(cut(i,j))}
 for(let k=2;k<p.length;k++)if(new Set([p[0],p[k-1],p[k]]).size===3)out.push(p[0],p[k-1],p[k])}
 const remap=new Map;for(let i of out)if(!remap.has(i))remap.set(i,remap.size);
 for(const k in a){let s=a[k].itemSize,buf=new Float32Array(remap.size*s);for(let [i,j] of remap)for(let c=0;c<s;c++)buf[j*s+c]=result[k][i*s+c];g.setAttribute(k,new T.BufferAttribute(buf,s))}
 g.setIndex(out.map(i=>remap.get(i)));g.computeBoundingBox();g.computeBoundingSphere();return g
}};
