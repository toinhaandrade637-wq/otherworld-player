'use strict';
// Only the optional rules trial returns to the street after everybody has left.
// Lamp and spanner origins are their grip points, in metres.
function streetLamp08(x,y,z,live){
 const g=group(x,y,z),frame=paint('#235259',.32,.54);
 const wick=new THREE.MeshBasicMaterial({color:'#ffda87',toneMapped:false});
 cyl(0,-.245,0,.088,.03,'rubber',.09,g);
 cyl(0,-.219,0,.093,.025,frame,.093,g);
 cyl(0,-.158,0,.064,.115,wick,.065,g);
 cyl(0,-.158,0,.074,.119,'glass',.074,g);
 cyl(0,-.095,0,.09,.024,frame,.072,g);
 cyl(0,-.077,0,.048,.015,'brass',.043,g);
 for(let k=0;k<6;k++){
  let angle=k*PI/3;
  cyl(.078*Math.cos(angle),-.158,.078*Math.sin(angle),.004,.124,frame,.004,g)
 }
 for(const s of [-1,1]){
  rod([s*.084,-.099,0],[s*.071,0,0],.006,'brass',g);
  oval(s*.084,-.099,0,.012,.012,.012,'chrome',g)
 }
 rod([-.071,0,0],[.071,0,0],.014,'walnut',g);
 if(live)g.userData.live=true;
 return g
}
function streetTool08(x,y,z,live){
 const g=group(x,y,z);
 box(0,-.035,0,.035,.275,.018,'steel',.007,g);
 box(0,.003,0,.042,.148,.027,'#bc5835',.012,g);
 for(let j=-3;j<4;j++)box(0,j*.017,0,.044,.005,.029,'rubber',.002,g);
 for(const side of [-1,1]){
  rod([0,-.161,0],[side*.037,-.188,0],.016,'steel',g);
  box(side*.037,-.203,0,.019,.057,.025,'chrome',.005,g)
 }
 const ring=mesh(new THREE.TorusGeometry(.027,.01,8,18),'chrome',0,.129,0,g);
 ring.rotation.z=.28;
 if(live)g.userData.live=true;
 return g
}
function observation08(accept){
 station(0,0,false);
 scene.environment=scene.background=skyTexture('night');
 scene.fog.color.set('#0c182b');scene.environmentIntensity=.43;sun.color.set('#9dc3ff');sun.intensity=.67;
 world.children.find(o=>o.isHemisphereLight).intensity=.54;
 layout.terminal=false;
 layout.start=[.04,1.51,18.15,0,1.12,15.4];
 layout.shots=[
  ['街廊工作台',...layout.start],
  ['提灯的把手',-.14,1.35,16.11,-.71,1.125,15.39],
  ['扳手与卡槽',1.43,1.393,16.14,.69,1.12,15.4],
  ['站台与街廊',-3.5,2.53,18.97,1.23,1.29,14.4]
 ];
 light(.88,2.61,16.41,'#ffdaa2',7.2,5);
 light(-1.79,2.37,14.21,'#a4dfff',11,5);
 light(-4.55,2.2,15,'#ffbd6f',7.9,4.33);
 box(0,.757,15.57,4.04,.086,.857,'oak',.028);
 block(0,15.57,4.04,.86);shade(0,15.57,5,1.96);
 for(const s of [-1,1]){
  for(let z of [15.26,15.84])box(s*1.83,.36,z,.105,.72,.114,'steel',.015);
  box(0,.596,15.57+.374*s,3.77,.21,.048,'#1b3843',.01);
  box(0,.647,15.57+.4*s,3.76,.014,.014,'brass');
  box(0,.479,15.57+.4*s,3.76,.018,.014,'glow')
 }
 // Six sets of work equipment. Four remain in their cradles for other residents.
 const contacts=layout.contacts=[];
 for(const [j,x] of [-1.66,-1.188,-.72,.72,1.188,1.66].entries()){
  const lamp=j%2===0,z=15.399,live=j===2||j===3;
  const item=(lamp?streetLamp08:streetTool08)(x,1.06,z,live);
  const base=shade(x,z,.49,.39,.806);base.userData.live=true;
  if(!lamp){
   box(x,.82,z,.183,.04,.104,'black',.012);
   for(const s of [-1,1])box(x,.868,z+s*.029,.105,.068,.022,'steel',.005);
  }
  box(x,.805,15.829,.219,.007,.074,colors08[j],.003);
  for(let i=0;i<j+1;i++)box(x+(i-j/2)*.029,.81,15.829,.01,.004,.036,'brass');
  if(!live)continue;
  const scale=lamp?1:.973,Z=z-.45,X=x+.23*scale;
  const resident=actor(lamp?11:12,X,Z,0,'collect');
  block(X,Z,.47,.38);shade(X,Z,.9,.58).userData.performer=true;
  const {reach,head,grip}=resident.userData;
  const glow=lamp?light(x,.982,z+.096,'#ffb648',.43,1.66):null;
  // Only props actually off the bench follow the residents into the hidden layer.
  const entry={item,grip};
  layout.carried=layout.carried||[];
  layout.carried.push({entry,item,glow,base});contacts.push(entry);
  motion(()=>{
   const ramp=(a,b)=>{const r=clamp((observe-a)/(b-a),0,1);return r*r*(3-2*r)};
   const lag=lamp?0:5;
   const move=accept?ramp(3+lag,5+lag):0;
   const lift=accept?ramp(5.34+lag,7.67+lag):0;
   const wave=Math.sin((observe+lag)*1.89);
   const y=1.06+(.224+.005*wave)*lift,zHand=.45-.096*lift;
   entry.error=reach(.963+(y-.963)*move,.208+(zHand-.208)*move);
   head.rotation.x=.49-.26*lift+.023*wave;
   head.rotation.y=-.27+Math.sin(observe*.62+lag)*.052;
   item.position.set(x,y,Z+zHand);base.visible=lift<.29;
   if(glow)glow.position.set(x,y-.147,Z+zHand+.095);
   entry.held=move===1;entry.lifted=lift>0;
  })
 }
}
