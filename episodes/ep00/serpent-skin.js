// One tile around the circumference. The broad ventral plates follow
// the same rotating frame as the smaller dorsal scales, up to the bite.
export function scaleMaterial(T,compact=false){
 const w=compact?512:1024,h=w/2;
 const gold=new Uint8ClampedArray(w*h*4),relief=new Uint8ClampedArray(w*h*4);
 const {abs,min,max,floor}=Math;
 const ramp=x=>min(1,max(0,x));
 let seed=331;
 const grain=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)-.5;
 const tint=Float32Array.from({length:16*8},grain);
 const tilt=Float32Array.from({length:16*8},grain);
 for(let j=0;j<h;j++){
  // Widen the dorsal scales a little and run the burnisher with the grain.
  const around=(j+.5)/h,y=(around*2)%1,v=8*y+.2*Math.sin(2*Math.PI*y);
  const row=floor(v),t=v-row,brush=grain();
  // Neighbouring rows are staggered half a pitch. The two bowed edges
  // partition each pitch exactly, including the edge of the repeat.
  const root=-.5+t*(.72-.22*t),edge=abs(v-4)*.25;
  for(let i=0;i<w;i++){
   const x=(i+.5)*16/w-.5*row-root;
   const f=x-floor(x),next=f>1-t;
   const lane=row+Number(next),d=next?1-t:t;
   const heel=next?f-1+t:f,tip=1-d-heel;
   const a=heel-(1-d)*.5,noise=grain();
   // The eighth half-pitch offset must also wrap the per-scale variations.
   const index=floor(x)+(lane===8?8:4);
   const cell=(lane%8)*16+index%16,shade=tint[cell],lean=tilt[cell];
   // Each scale rises out of its neighbour's shadow to a convex, worn lip.
   // Slightly different ridge angles break up the long metallic reflection.
   const bevel=ramp(min(heel,tip)*10);
   const arch=(1-d*d)*(1-3.6*a*a);
   const ridge=ramp(1-3.8*abs(v-lane-lean*a*.36))*ramp(.7+1.6*a);
   const lip=ramp(1-abs(tip-.075-.026*lean)*(15+6*shade))*(1-d);
   const polish=brush*(.48+.7*lean)+noise*.75;
   let value=ramp((.34+.30*arch+.435*a+.17*ridge+.34*lip+.415*shade+
     .06*polish+.21*lean*(v-lane)-.14*edge*edge)*(.095+.905*bevel));
   const k=4*(i+j*w);
   // A series of slightly bowed, wide transverse scutes. Draw each
   // overlap and its shadow in both albedo and linear relief.
   const belly=abs(around-.75)/.086;
   if(belly<1){
    const a=(i+.5)*16/w+.28*belly*belly;
    const t=a-floor(a),rim=ramp((1-belly)*21);
    const rise=ramp(t*11)*ramp((1-t)*31);
    const edge=ramp(1-abs(t-.867)*9);
    const arc=rise*rim;
    value=ramp(.47+.23*t+.22*edge+.09*(1-belly)+.085*tint[floor(a)%16]+.055*polish)*(.09+.91*arc);
    relief[k]=18+arc*(111+57*t+31*edge-26*belly)+6*polish;
    relief[k+1]=220-43*arc-31*edge+22*polish;
    relief[k+2]=157+67*arc;
   }else{
    relief[k]=13+bevel*(78+90*arch+115*a+36*ridge+12*lip+38*lean*(v-lane))+7*polish;
    relief[k+1]=205-58*arch-46*lip-33*ridge+70*lean+28*polish;
    relief[k+2]=153+77*bevel+19*lip+15*shade;
   }
   // Warm gold, from the dark root to pale polished tips. Keep the
   // overlap legible even when the light pass samples only this map.
   gold[k]=44+value*(318-108*value);
   gold[k+1]=22+value*(201+9*value);
   gold[k+2]=10+value*(74+96*value*value);
   gold[k+3]=255;
   // Three reads height, roughness and metalness from R, G and B. Keep
   // them linear and independent of the sRGB gold, in one GPU allocation.
   relief[k+3]=255;
  }
 }
 function tile(data){
  const tex=new T.DataTexture(new Uint8Array(data.buffer),w,h);
  tex.wrapS=tex.wrapT=T.RepeatWrapping;
  tex.repeat.set(9,1);
  tex.generateMipmaps=true;tex.anisotropy=compact?2:4;
  tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter;
  tex.needsUpdate=true;
  return tex;
 }
 const map=tile(gold),surface=tile(relief);
 map.colorSpace=T.SRGBColorSpace;
 return new T.MeshStandardMaterial({
  name:'衔尾蛇 · 暖金叠鳞',map,bumpMap:surface,bumpScale:.84,
  roughness:.56,roughnessMap:surface,metalness:.92,metalnessMap:surface
 });
}
