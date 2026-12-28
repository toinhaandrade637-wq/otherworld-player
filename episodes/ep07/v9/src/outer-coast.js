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
     const y=sign*(-2+Math.max(0,height)),col=low.clone().lerp(ridge,Math.min(.84,Math.max(0,height/82))).lerp(rock,Math.max(0,Math.sin(a*51+t*28+seed))*.08);
     add(Math.cos(a)*r,y,Math.sin(a)*r,col);
    }
   }
   const tri=(a,b,c)=>sign>0?I.push(a,b,c):I.push(a,c,b);
   for(let i=0;i<N;i++)for(let j=0;j<M;j++){let a=v(i,j),b=v(i+1,j),c=v(i,j+1),d=v(i+1,j+1);tri(a,b,c);tri(b,d,c)}
   // Close perimeter under the physical water plane by a shared base fan;
   // no open silhouette or paper mountain in the opposite gravity view.
   const border=[];for(let i=0;i<=N;i++)border.push(v(i,0));for(let j=1;j<=M;j++)border.push(v(N,j));for(let i=N-1;i>=0;i--)border.push(v(i,M));for(let j=M-1;j>0;j--)border.push(v(0,j));
   let bottom=[],cx=0,cz=0;for(let k of border){const x=P[k*3],z=P[k*3+2];cx+=x;cz+=z;bottom.push(add(x,sign*(-5),z,low))}const centre=add(cx/border.length,sign*(-5),cz/border.length,low);
   for(let i=0;i<border.length;i++){let j=(i+1)%border.length;tri(border[i],bottom[i],border[j]);tri(border[j],bottom[i],bottom[j]);tri(centre,bottom[j],bottom[i]);}
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('color',new T.Float32BufferAttribute(C,3));g.setIndex(I);g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();const m=new T.Mesh(g,mat);m.name=face?'真实倒面远岸':'真实正面远岸';m.castShadow=false;m.receiveShadow=false;group.add(m);
 }
 return group;
};
G.EP07VoyageView={
 speed(elapsed,variant,R=410){const t=Math.max(0,Number(elapsed)||0);if(t>=1650)return variant==='v3'?0:R*.28/150;const f=t-Math.floor(t/180)*180,p=Math.min(1,Math.max(0,(f-30)/150));return R*Math.PI/3*6*p*(1-p)/150;},
 horizon(station,mode,R=410){const a=Math.PI/2-(station-1)*Math.PI/3-Math.PI/6,s=mode==='lower'?-1:1,base=s===1?1.25:-2.45;return {eye:[-Math.cos(a)*70,base+s*13,-Math.sin(a)*70],target:[Math.cos(a)*R*.87,base+s*11,Math.sin(a)*R*.87],up:[0,s,0],fov:64,next:station%6+1};}
};
})(typeof window!=='undefined'?window:globalThis);
