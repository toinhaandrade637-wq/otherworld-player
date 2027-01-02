// A wrap of imbricated gold scales and broad ventral scutes. Both turn
// with the cross section of the body, from the throat back to the bite.
export function scaleMaterial(T,compact=false){
 const w=compact?512:1024,h=w/2,repeats=9,columns=18;
 const gold=new Uint8ClampedArray(w*h*4),relief=new Uint8ClampedArray(w*h*4);
 const normal=new Uint8ClampedArray(w*h*4);
 const {abs,min,max,floor,sin,cos,sqrt,PI}=Math,tau=PI*2;
 const ramp=x=>min(1,max(0,x));
 const ridge=x=>{const r=ramp(1-abs(x));return r*r*(3-2*r)};
 let seed=331;
 const grain=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)-.5;
 const tint=Float32Array.from({length:columns*16},grain);
 const tilt=Float32Array.from({length:columns*16},grain);
 // Each row ends in a convex fan. Endpoints differ by half a pitch,
 // exactly filling the gap between the two adjacent staggered rows.
 const fan=d=>-d*d*(.36+.14*d*d);
 for(let j=0;j<h;j++){
  const around=(j+.5)/h,latitude=around<.75?around-.25:around-1.25;
  const belly=(.5-abs(latitude))/.108;
  const v=8+16*latitude-.18*sin(tau*latitude*8/3);
  const row=floor(v),t=v-row,tip0=fan(t),tip1=.5+fan(1-t);
  const brush=grain(),flank=abs(latitude)*2;
  for(let i=0;i<w;i++){
   const x=(i+.5)*columns/w,noise=grain(),k=(i+j*w)*4;
   let value,depth,polish,metal;
   if(belly<1){
    // Shallower honey-gold transverse plates. The rolled edge and its
    // narrow recess continue around each flank, tracing the half turn.
    const q=x+.285*belly*belly,n=floor(q),f=q-n;
    const shade=tint[n%columns],root=ramp(f*16)*ramp((1-f)*36);
    const lip=ridge((f-.908)/.108),crown=f*(1-f)*4;
    const rim=ridge((belly-.939)/.038),cut=ramp((1-belly)*28);
    const grainLine=noise*.052+.017*sin(tau*(12*f+shade+brush*.23));
    const bright=.568+.15*f+.141*crown+.14*lip+.11*rim+.11*shade-.16*belly*belly;
    value=(bright+grainLine)*(.16+.84*root)*(.41+.59*cut);
    depth=(.35+.195*crown+.23*f+.123*lip+.113*rim)*(.3+.7*root)*cut;
    polish=.49-.165*lip-.09*crown-.09*rim+.07*shade+grainLine;
    metal=.7+.21*root;
   }else{
    const end=floor(x-.5*row-tip0),u=x-.5*row-tip0-end;
    const next=u<tip1-tip0,lane=row+Number(next);
    const d=v-lane,root=next?u:u-(tip1-tip0),tip=next?tip1-tip0-u:1-u;
    const cell=lane*columns+(end+columns+Number(!next))%columns;
    const shade=tint[cell],lean=tilt[cell];
    // The keel tapers towards the tip. Fine striae fan out beside it.
    const edge=ramp(min(root*11,tip*34)),crown=1-d*d;
    const keel=ridge((d+lean*.12*tip)/.24)*ramp(1.25-1.4*tip);
    const lip=ridge((tip-.058)/.063)*ramp(crown*2.7);
    const facets=sin(tau*(d*(5+2*tip)+lean+.14*tip));
    const burnish=.068*noise+.027*brush+.013*facets;
    const dome=crown*(.88-.13*tip)+.17*lean*d;
    value=(.254+.216*dome+.18*(.5-tip)+.14*keel+.221*lip+
      .36*shade-.153*flank+burnish)*(.29+.71*edge);
    depth=(.16+.42*dome+.24*(.73-tip)+.105*keel+.067*lip+
      .06*shade+.007*facets)*(.18+.82*edge);
    polish=.531-.165*dome-.084*lip-.045*keel+.10*lean+burnish;
    metal=.68+.22*edge+.032*shade+.039*lip;
   }
   // Preserve the burnished rims in the reduced pass, which only
   // samples albedo. The other channels are linear material properties.
   value=ramp(value);
   gold[k]=81+value*(335-162*value);
   gold[k+1]=34+value*(240-35*value);
   gold[k+2]=8+value*(72+(belly<1?123:84)*value*value);
   relief[k]=depth*255;
   relief[k+1]=255*max(.235,polish)/.57;
   relief[k+2]=255*metal;
   gold[k+3]=relief[k+3]=255;
  }
 }
 // Convert relief to tangent-space normals before filtering. The height
 // range is 3.1 mm on a nominal 7.6 m body with a near-circular section.
 // This keeps the depth of the bevels stable while the camera moves.
 const dx=.0031*w*repeats/(2*7.6);
 for(let j=0;j<h;j++){
  const a=tau*(j+.5)/h,s=.080*sin(a),c=.078*cos(a);
  const dy=.0031*h/(2*tau*sqrt(s*s+c*c));
  const above=((j+1)%h)*w,below=((j+h-1)%h)*w;
  for(let i=0;i<w;i++){
   const k=4*(j*w+i);
   const x=dx*(relief[4*(j*w+(i+w-1)%w)]-relief[4*(j*w+(i+1)%w)]);
   const y=dy*(relief[4*(below+i)]-relief[4*(above+i)]);
   const factor=127.5/sqrt(x*x+y*y+255*255);
   normal[k]=127.5+factor*x;normal[k+1]=127.5+factor*y;
   normal[k+2]=127.5+factor*255;normal[k+3]=255;
  }
 }
 function tile(data){
  const tex=new T.DataTexture(new Uint8Array(data.buffer),w,h);
  tex.wrapS=tex.wrapT=T.RepeatWrapping;
  tex.repeat.set(repeats,1);
  tex.generateMipmaps=true;tex.anisotropy=compact?2:4;
  tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter;
  tex.needsUpdate=true;
  return tex;
 }
 const map=tile(gold),surface=tile(relief);
 map.colorSpace=T.SRGBColorSpace;
 return new T.MeshStandardMaterial({
  name:'衔尾蛇 · 暖金叠鳞',vertexColors:true,map,normalMap:tile(normal),
  roughness:.57,roughnessMap:surface,metalness:.93,metalnessMap:surface
 });
}
