// The six worlds show a shared, non-interactive fracture after the final repeat.
// Coordinates are on the room side of the plaster, finish-tunnel wall, dark
// projection surface or oak slats. The visible seam is never a traversable door.
function nightCut08(i){
 const [x,z,yaw,base,height,shot]=[
  [-1.71,3.641,PI,.115,2.39,[.349,1.42,-.736,-1.32,1.24,2.74]],
  [4.292,-33.313,-PI/2,.023,2.327,[-1.38,1.49,-30.14,1.44,1.286,-32.15]],
  [-1.084,-4.789,0,.639,3.606,[-2.767,1.456,2.18,-.572,1.504,-4.565]],
  [-.845,3.141,PI,.106,2.282,[.314,1.397,.335,-.108,1.274,3.125]],
  [-.947,3.541,PI,.114,2.414,[.94,1.475,-1.756,-.54,1.252,3.337]],
  [1.369,6.983,PI,.029,2.726,[1.707,1.381,.041,1.121,1.188,5.776]]
 ][i];
 layout.nightShot=layout.shots.length;
 layout.shots.push(['冷白的缝',...shot]);
 focusPoint=null;
 const seam=group(x,base,z);seam.rotation.y=yaw;
 seam.name='夜返 · 冷白裂缝';
 const bend=[0,.013,.005,.012,-.007,-.002,-.013,-.008,-.017,-.006,-.009,.003,.001,.012,.009,.026,.018,.021];
 const lineAt=u=>{
  const a=u*(bend.length-1),j=Math.min(bend.length-2,Math.floor(a));
  return bend[j]+(a-j)*(bend[j+1]-bend[j])
 };
 // Paired chipped edges taper toward the two ends. Shallow scatter on the
 // adjacent finish and cool grazing light prevent a white line floating in space.
 const core=new THREE.MeshBasicMaterial({color:0xf6fdff,side:THREE.DoubleSide,toneMapped:false});
 const bevel=new THREE.MeshBasicMaterial({color:0x98c3e2,side:THREE.DoubleSide,toneMapped:false});
 const edge=paint('#676465',.81);
 const sides=[[-1.74,-1.27,edge],[-1.27,-1,bevel],[-1,1,core],[1,1.27,bevel],[1.27,1.74,edge]];
 for(const [a,b,finish] of sides){
  const m=surface08(1,51,(u,v)=>{
   const offset=a+u*(b-a),r=(i===2?.033:.021)*(.85+.15*Math.cos(v*53))*Math.pow(Math.sin(PI*v),.344);
   return [lineAt(v)+r*offset,v*height,.002+.008*Math.max(0,Math.abs(offset)-1)]
  },finish,seam);
  m.castShadow=false;
 }
 const glow=paintCanvas(256,256,(c,w,h)=>{
  const g=c.createLinearGradient(0,0,w,0);
  for(const [u,alpha] of [[0,0],[.26,.045],[.397,.29],[.473,.83],[.5,1],[.527,.83],[.603,.29],[.74,.045],[1,0]])g.addColorStop(u,'rgba(137,193,255,'+alpha+')');
  c.fillStyle=g;c.fillRect(0,0,w,h);
  c.globalCompositeOperation='destination-in';
  const fall=c.createLinearGradient(0,0,0,h);
  for(const [u,alpha] of [[0,0],[.13,.6],[.36,1],[.67,.98],[.91,.53],[1,0]])fall.addColorStop(u,'rgba(255,255,255,'+alpha+')');
  c.fillStyle=fall;c.fillRect(0,0,w,h);
 });
 const haze=new THREE.MeshBasicMaterial({map:glow,transparent:true,depthWrite:false,toneMapped:false,blending:THREE.AdditiveBlending});
 const halo=mesh(new THREE.PlaneGeometry(.84,height*1.105),haze,0,height*.5,.014,seam);
 halo.renderOrder=2;
 // Reuse a fill source for the bounced light, retaining the per-room light count.
 const fill=world.children.filter(o=>o.isPointLight)[[2,0,2,1,2,1][i]];
 if(fill){
  fill.color.set('#c2e5ff');fill.distance=3.35;
  fill.position.set(x+.44*Math.sin(yaw),.962+base,z+.44*Math.cos(yaw));
 }
 motion(t=>{
  const u=clamp((t-.09)/1.13,0,1),open=u*u*(3-2*u);
  seam.scale.x=.18+.82*open;
  seam.scale.y=.17+.83*open;
  seam.position.y=base+height*(1-seam.scale.y)*.62;
  haze.opacity=.09+.48*open;
  if(fill)fill.intensity=(.13+.87*open)*(i===2?1.18:i===1||i===5?2.06:.83)
 },seam)
}
