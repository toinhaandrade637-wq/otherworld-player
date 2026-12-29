/* EP07 V6.1 S4 shipyard launch: original procedural candidate. No game truth or scoring. */
(function(G){'use strict';function create(T,parent){const root=new T.Group();root.name='S4 actual harbor launch and wake';parent.add(root);const boat=new T.Group();boat.name='S4 low work launch';root.add(boat);
const V=(...x)=>new T.Vector3(...x),M=(c,r=.55,m=.25)=>new T.MeshStandardMaterial({color:c,roughness:r,metalness:m}),steel=M(0x6e797a,.42,.62),paint=M(0x435d65,.56,.35),trim=M(0x8f9c98,.48,.35),wood=M(0x817c68,.84,.02),dark=M(0x242d2d,.76,.25),rubber=M(0x2e3332,.91,.03),glass=new T.MeshPhysicalMaterial({color:0x66858a,roughness:.15,metalness:.12,transparent:true,opacity:.46,side:T.DoubleSide,depthWrite:false});
const add=(g,geo,m,p,n)=>{const q=new T.Mesh(geo,m);q.position.set(...p);q.name=n;g.add(q);q.castShadow=q.receiveShadow=true;return q;},box=(g,p,d,m,n)=>add(g,new T.BoxGeometry(...d),m,p,n);
const hull= new T.Group();boat.add(hull);hull.name='4.4m displacement workboat hull';
const sections=[[-2.15,.69,.27],[-1.75,.80,.22],[-.75,.87,.18],[.6,.82,.16],[1.45,.59,.19],[2.0,.25,.25],[2.25,.02,.35]];
function band(lo,hi,m,w0,w1,name){let pos=[],idx=[];for(let side of [-1,1]){let o=pos.length/3;for(let [x,z,y] of sections){pos.push(x,lo,side*z*w0,x,hi+y,side*z*w1)}for(let i=0;i<sections.length-1;i++){let a=o+i*2;idx.push(...(side>0?[a,a+1,a+2,a+1,a+3,a+2]:[a,a+2,a+1,a+1,a+2,a+3]))}}let q=new T.BufferGeometry();q.setAttribute('position',new T.Float32BufferAttribute(pos,3));q.setIndex(idx);q.computeVertexNormals();m.side=T.DoubleSide;return add(hull,q,m,[0,0,0],name);}
band(-.20,-.04,dark,.48,.82,'closed low hull bottom');band(-.04,.04,paint,.82,1,'marine blue work hull');
let p=[],ind=[];for(let [x,z,y] of sections)p.push(x,.04+y,-z,x,.04+y,z);for(let i=0;i<sections.length-1;i++){let a=2*i;ind.push(a,a+1,a+2,a+1,a+3,a+2)}let dg=new T.BufferGeometry();dg.setAttribute('position',new T.Float32BufferAttribute(p,3));dg.setIndex(ind);dg.computeVertexNormals();wood.side=T.DoubleSide;add(hull,dg,wood,[0,0,0],'continuous deck');
box(hull,[-2.12,.03,0],[.06,.56,1.38],paint,'transom');for(let side of [-1,1]){let pts=sections.map(([x,z,y])=>V(x,.045+y,side*z));let curve=new T.CatmullRomCurve3(pts);add(hull,new T.TubeGeometry(curve,32,.035,8),rubber,[0,0,0],'marine rubrail');}
box(boat,[.25,.48,0],[.65,.46,.60],trim,'low helm console');box(boat,[.13,.73,0],[.48,.05,.52],dark,'helm top');
let ws=add(boat,new T.BoxGeometry(.025,.30,.57),glass,[.50,.88,0],'low helm windscreen');ws.rotation.z=-.30;
box(boat,[-.68,.42,0],[.65,.19,1.0],dark,'low operator bench');box(boat,[-.95,.59,0],[.12,.37,1.0],dark,'operator seat back');box(boat,[-2.22,.38,0],[.36,.52,.42],dark,'outboard engine cover');box(boat,[-2.30,.05,0],[.18,.42,.16],steel,'engine leg');
// Real west-side harbour lane. The earlier centreline crossed the pontoon
// at x=-8.8 and the fixed tension stays, then clipped the blue ship side.
// Keep the two established endpoints, stay outside the mooring and use
// contiguous straight / circular / straight runs with a 3.1m turn radius.
// The curve is parameterised by length, so neither the hull nor the wake
// accelerates artificially at the turn. No removed/hidden port hardware.
const routeX=-16.2,routeZ=12.9,turnR=3.1,straight=2.8,arc=Math.PI*turnR,total=2*straight+arc;
class HarborTurn extends T.Curve{
 getPoint(u,out=V()){const l=Math.max(0,Math.min(total,u*total));if(l<=straight)return out.set(-19+l,0,9.8);if(l>=straight+arc)return out.set(routeX-(l-straight-arc),0,16.0);const a=(l-straight)/turnR;return out.set(routeX+turnR*Math.sin(a),0,routeZ-turnR*Math.cos(a));}
 getPointAt(u,out){return this.getPoint(u,out)}
 getLength(){return total}
 getTangent(u,out=V()){const l=Math.max(0,Math.min(total,u*total));if(l<=straight)return out.set(1,0,0);if(l>=straight+arc)return out.set(-1,0,0);const a=(l-straight)/turnR;return out.set(Math.cos(a),0,Math.sin(a));}
 getTangentAt(u,out){return this.getTangent(u,out)}
}
const centerCurve=new HarborTurn(),motionSeconds=7.8;
// Foam from actual launch trajectory; no screen-space overlay. Thin surface
// patches with life / expansion, and gravity-falling spray droplets.
// Soft-edged, irregular real surface patches; alpha fades in geometry, not
// a white disk/screen overlay. The spray remains in world coordinates.
function wakePatch(){const P=[0,0,0],C=[1,1,1,.78],I=[],N=22;
 for(let i=0;i<N;i++){const a=i/N*Math.PI*2,r=.79+.13*Math.sin(i*2.17)+.08*Math.cos(i*1.23);P.push(.77*r*Math.cos(a),.77*r*Math.sin(a),0);C.push(1,1,1,.39+.11*Math.sin(i*1.7));}
 for(let i=0;i<N;i++){const a=i/N*Math.PI*2,r=.93+.10*Math.sin(i*2.17)+.07*Math.cos(i*1.23);P.push(r*Math.cos(a),r*Math.sin(a),0);C.push(1,1,1,0);}
 for(let i=0;i<N;i++){const j=(i+1)%N;I.push(0,1+i,1+j,1+i,1+N+i,1+j,1+j,1+N+i,1+N+j);}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('color',new T.Float32BufferAttribute(C,4));g.setIndex(I);g.computeVertexNormals();return g;}
const foamMat=new T.MeshBasicMaterial({color:0xe2e6e3,vertexColors:true,transparent:true,opacity:.86,depthWrite:false,side:T.DoubleSide}),sprayMat=new T.MeshStandardMaterial({color:0xd0e1e3,transparent:true,opacity:.42,roughness:.25,depthWrite:false});
const foam=new T.InstancedMesh(wakePatch(),foamMat,84),spray=new T.InstancedMesh(new T.SphereGeometry(.032,8,5),sprayMat,48);foam.name='surface propeller wake real-world patches';spray.name='ballistic bow spray';root.add(foam,spray);foam.frustumCulled=spray.frustumCulled=false;const fake=new T.Object3D(),sample=(u)=>centerCurve.getPointAt(Math.max(0,Math.min(1,u))),tangent=(u)=>centerCurve.getTangentAt(Math.max(0,Math.min(1,u))).normalize();
function update(seconds,active=true){let t=seconds,u=Math.max(0,Math.min(1,t/motionSeconds)),q=sample(u),d=tangent(u);boat.position.copy(q);boat.rotation.y=Math.atan2(-d.z,d.x);boat.visible=!!active;foam.visible=!!active&&t>0&&t<motionSeconds+5.4;spray.visible=!!active&&t>0&&t<motionSeconds+1.0;
 for(let i=0;i<84;i++){let age=(i*.064),past=(t-age)/motionSeconds,p=sample(past),a=tangent(past),n=V(-a.z,0,a.x),side=i%2?1:-1,j=Math.floor(i/2);p.addScaledVector(a,-1.55-.15*age);p.addScaledVector(n,side*(.12+.36*age));fake.position.set(p.x,.019+.002*Math.sin(i*1.5),p.z);fake.rotation.set(-Math.PI/2,0,-Math.atan2(a.z,a.x));let r=(.12+.075*age)*Math.max(0,1-age/5.6);if(past<0||past>1)r=0;fake.scale.set(r*1.9,r,1);fake.updateMatrix();foam.setMatrixAt(i,fake.matrix);}
 for(let i=0;i<48;i++){let age=(i%24)*.038,past=(t-age)/motionSeconds,p=sample(past),a=tangent(past),n=V(-a.z,0,a.x),side=i<24?1:-1;p.addScaledVector(a,1.25-.8*age).addScaledVector(n,side*(.26+2.05*age));let y=.20+2.7*age-4.905*age*age;let scale=(past>=0&&past<=1&&y>.045)?(.8+.3*Math.sin(i*2.81))*(1-age*.7):0;fake.position.set(p.x,Math.max(.02,y),p.z);const dv=a.clone().multiplyScalar(-.8).addScaledVector(n,side*2.05);dv.y=2.7-9.81*age;fake.quaternion.setFromUnitVectors(V(0,1,0),dv.normalize());fake.scale.set(.58*scale,1.4*scale,.58*scale);fake.updateMatrix();spray.setMatrixAt(i,fake.matrix);}
 foam.instanceMatrix.needsUpdate=spray.instanceMatrix.needsUpdate=true;return{boat:boat.position.toArray(),t:seconds,moving:t>0&&t<motionSeconds,visible:boat.visible};}
 update(0,false);return {root,boat,foam,spray,centerCurve,update,motionSeconds,scope:'west-side harbour U-turn, fixed real mooring retained; world-space wake and spray; optical occlusion and formal score still unverified'};}
G.EP07S4Workboat={create};if(typeof module==='object'&&module.exports)module.exports=G.EP07S4Workboat;})(typeof window==='undefined'?globalThis:window);
