/* Distant, non-playable coast outside the actual six-island navigation ring.
 * Three discontinuous, eroded coastal massifs on each gravity side. No new
 * props or gameplay. Closed mesh, two material batches, no texture fetch. */
(function(G){'use strict';
G.buildEP07OuterCoast=function(T){
 const group=new T.Group();group.name='外海半岛与连续海岸 · 非关卡地貌';
 const schemes=[[[8,76,0],[142,213,2],[263,327,4]],[[21,90,5],[155,221,7],[276,343,9]]],rad=Math.PI/180;
 const mix=(a,b,t)=>a+(b-a)*t,smooth=(a,b,x)=>{const q=Math.min(1,Math.max(0,(x-a)/(b-a)));return q*q*(3-2*q);};
 const low=new T.Color(0x718383),ridge=new T.Color(0x536c6b),rock=new T.Color(0x6c7776),mat=new T.MeshStandardMaterial({vertexColors:true,roughness:1,metalness:0,side:T.DoubleSide});
 for(let face=0;face<2;face++){
  const sign=face?-1:1,P=[],C=[],I=[];
  for(const [start,end,seed] of schemes[face]){
   const N=96,M=20,base=P.length/3;
   function add(x,y,z,q){P.push(x,y,z);C.push(q.r,q.g,q.b);return P.length/3-1}
   function v(i,j){return base+i*(M+1)+j}
   for(let i=0;i<=N;i++){
    const u=i/N,a=mix(start,end,u)*rad,fade=Math.pow(Math.sin(Math.PI*u),.64),r0=1055+56*Math.sin(a*7.1+seed)+33*Math.cos(a*13.2-seed)+21*Math.sin(a*27.2+seed*2),width=395+190*fade+68*Math.cos(a*5.1+seed);
    for(let j=0;j<=M;j++){
     const t=j/M,r=r0+width*t,foreshore=smooth(0,.18,t),back=smooth(1,.70,t),backbone=Math.exp(-Math.pow((t-(.48+.1*Math.sin(a*7+seed)))/.25,2));
     const height=fade*Math.pow(Math.max(0,foreshore*back),.85)*(17+backbone*(46+32*Math.sin(a*9.2+seed)*.5+22*Math.sin(a*19.4-seed)*.5))+fade*foreshore*back*(9*Math.sin(a*18+t*18+seed)+5*Math.sin(a*39-t*27));
     const y=sign*Math.max(.025,height-2),col=low.clone().lerp(ridge,Math.min(.84,Math.max(0,height/82))).lerp(rock,Math.max(0,Math.sin(a*51+t*28+seed))*.08);
     add(Math.cos(a)*r,y,Math.sin(a)*r,col);
    }
   }
   const tri=(a,b,c)=>sign>0?I.push(a,b,c):I.push(a,c,b);
   for(let i=0;i<N;i++)for(let j=0;j<M;j++){let a=v(i,j),b=v(i+1,j),c=v(i,j+1),d=v(i+1,j+1);tri(a,b,c);tri(b,d,c)}
   // Close perimeter under the physical water plane by a shared base fan;
   // no open silhouette or paper mountain in the opposite gravity view.
   const border=[];for(let i=0;i<=N;i++)border.push(v(i,0));for(let j=1;j<=M;j++)border.push(v(N,j));for(let i=N-1;i>=0;i--)border.push(v(i,M));for(let j=M-1;j>0;j--)border.push(v(0,j));
   let bottom=[],cx=0,cz=0;for(let k of border){const x=P[k*3],z=P[k*3+2];cx+=x;cz+=z;bottom.push(add(x,sign*.005,z,low))}const centre=add(cx/border.length,sign*.005,cz/border.length,low);
   for(let i=0;i<border.length;i++){let j=(i+1)%border.length;tri(border[i],bottom[i],border[j]);tri(border[j],bottom[i],bottom[j]);tri(centre,bottom[j],bottom[i]);}
  }
  // Outer shoal islets sit beyond the usable ring, separated from the main
  // harbour by hundreds of metres. Real closed rock meshes, no image cards.
  // The six silhouettes are spatially staggered rather than one continuous
  // low horizontal band. Meshes batch into the same existing material.
  const Isles=face?[[18,742,66,40,63],[89,855,83,56,90],[146,713,42,38,35],[201,870,76,47,71],[263,760,51,68,52],[324,818,64,43,61]]:
                   [[42,765,70,47,74],[113,850,99,63,94],[171,731,54,41,49],[222,837,64,54,80],[285,749,46,37,56],[342,865,86,51,69]];
  for(let ij=0;ij<Isles.length;ij++){
   const [az,RX,ax,azr,H]=Isles[ij],a=az*rad,cx=Math.cos(a)*RX,cz=Math.sin(a)*RX,seed=ij*2.36+face*1.9,N=64,L=11,base=P.length/3;
   const add=(x,y,z,col)=>{const k=P.length/3;P.push(x,y,z);C.push(col.r,col.g,col.b);return k;},tri=(a,b,c)=>sign>0?I.push(a,b,c):I.push(a,c,b);
   const cliff=low.clone().lerp(ridge,.48),cap=rock.clone().lerp(low,.25);
   // Multiple broad, asymmetric rock ridges share the existing closed tessellation.
   // Not a single radial cone centered on its tip. Existing XZ/shore vertices,
   // indices and gravity separation are retained exactly.
   const bed=(x,z,xc,zc,sx,sz,a)=>{let X=x-xc,Z=z-zc,u=(X*Math.cos(a)+Z*Math.sin(a))/sx,v=(-X*Math.sin(a)+Z*Math.cos(a))/sz;let q=Math.pow(Math.pow(Math.abs(u),2.4)+Math.pow(Math.abs(v),2.1),1/2.3);return 1-smooth(.10,1.12,q);};
   const peakHeight=(x,z,r)=>{let phase=seed*.72,
     a=bed(x,z,-.23+.08*Math.sin(seed),.10,.65,.59,-.42+Math.sin(seed)*.18),
     b=bed(x,z,.31,-.12,.52,.66,.47+Math.cos(seed)*.22),
     c=bed(x,z,.12,.42,.60,.38,-.28)*(.36+.20*Math.cos(seed));
     let mass=Math.max(a*(.90+.08*Math.sin(phase)),b*(.72+.19*Math.cos(phase)),c,.25*bed(x,z,0,0,.94,.88,.3));
     let shelf=(smooth(.47,.65,mass)-smooth(.75,.88,mass))*.045;
     return H*(.54+.08*Math.sin(seed))*(mass+shelf)*smooth(1.0,.80,r);
   };
   const tip=add(cx+ax*.09,sign*Math.max(.025,peakHeight(.09,.08,0)),cz+azr*.08,cap);
   for(let j=1;j<=L;j++){
    const r=j/L;for(let i=0;i<N;i++){
     const q=i*2*Math.PI/N,notch=1+.12*Math.sin(q*3+seed)+.08*Math.sin(q*7-seed)+.035*Math.sin(q*17+seed),
      rr=r*notch,px=Math.cos(q)*ax*rr+ax*.09*(1-r),pz=Math.sin(q)*azr*rr+azr*.08*(1-r);
     const seam=.5+.5*Math.sin(q*9+seed+r*1.4),layer=smooth(.36,.52,r)-smooth(.54,.63,r)+.75*(smooth(.68,.78,r)-smooth(.82,.91,r));
     const bed=(.6*px/ax+.90*pz/azr+.16*Math.sin(px/ax*3+seed))*3.1+seed,bf=bed-Math.floor(bed),ledge=(smooth(.10,.25,bf)-smooth(.58,.80,bf))*H*.010;let y=peakHeight(px/ax,pz/azr,r)+(ledge+H*.006*layer*seam)*smooth(.04,.26,r)*smooth(1,.84,r);
     if(j===L)y=.025;const col=cliff.clone().lerp(cap,Math.min(.58,.16*seam+.25*(1-r)+.24*layer));
     add(cx+px,sign*Math.max(.025,y),cz+pz,col);
    }
   }
   const at=(j,i)=>base+1+(j-1)*N+(i%N);for(let i=0;i<N;i++)tri(tip,at(1,i+1),at(1,i));
   for(let j=1;j<L;j++)for(let i=0;i<N;i++){const a=at(j,i),b=at(j,i+1),c=at(j+1,i),d=at(j+1,i+1);tri(a,b,c);tri(b,d,c);}
   const bottom=[];for(let i=0;i<N;i++){const k=at(L,i);bottom.push(add(P[k*3],sign*.005,P[k*3+2],cliff));}
   const ctr=add(cx,sign*.005,cz,cliff);for(let i=0;i<N;i++){const j=(i+1)%N;tri(at(L,i),at(L,j),bottom[i]);tri(at(L,j),bottom[j],bottom[i]);tri(ctr,bottom[i],bottom[j]);}
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('color',new T.Float32BufferAttribute(C,3));g.setIndex(I);g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();const m=new T.Mesh(g,mat);m.name=face?'真实倒面远岸':'真实正面远岸';m.castShadow=false;m.receiveShadow=false;m.userData.gravitySign=sign;group.add(m);
 }
 // Both closed real mountain meshes remain resident. The opaque Y0 membrane cannot
 // reveal the opposite coast through depth-buffer quantization. Preserve both at
 // the cross-water reveal/section; normal direct & reflection passes use the same
 // physical viewer side, so no opposite seabed silhouette leaks from +/-5mm.
 group.userData.setViewerSide=(eyeY,reveal=false)=>{
   const side=eyeY>=0?1:-1;
   for(const m of group.children)m.visible=reveal||m.userData.gravitySign===side;
 };
 return group;
};
G.EP07VoyageView={
 speed(elapsed,variant,R=410){const t=Math.max(0,Number(elapsed)||0);if(t>=1650)return variant==='v3'?0:R*.28/150;const f=t-Math.floor(t/180)*180,p=Math.min(1,Math.max(0,(f-30)/150));return R*Math.PI/3*6*p*(1-p)/150;},
 horizon(station,mode,R=410){const a=Math.PI/2-(station-1)*Math.PI/3-Math.PI/6,s=mode==='lower'?-1:1,base=s===1?1.25:-2.45;return {eye:[-Math.cos(a)*70,base+s*13,-Math.sin(a)*70],target:[Math.cos(a)*R*.87,base+s*11,Math.sin(a)*R*.87],up:[0,s,0],fov:64,next:station%6+1};}
};
})(typeof window!=='undefined'?window:globalThis);
