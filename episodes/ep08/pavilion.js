// Long-lens establishing model. Separate from the playable street, never an exit or a shortcut.
function pavilion08(){
 room({bounds:[-31,31,-6,6],start:[0,1.6,3,0,1.4,0],sky:'day',sun:[-13.7,11,-12.6],
  span:79,intensity:4.35,ambient:.388,flyOnly:true,shots:[
   ['云上全景',-11.3,.88,96,-9.6,7.13,0,33],
   ['站房与塔翼',-41,11,47,-5,3.8,0,39],
   ['玻璃幕墙',-21.3,2.65,21,-9.2,1.62,0,33]
 ]});
 scene.backgroundIntensity=1.12;scene.environmentIntensity=.49;
 // Cool sky fill on the shaded sail, with sunlight coming across the leading edge.
 const bounce=new THREE.DirectionalLight(0xfff1da,1.61);
 bounce.position.set(-14,6,1);world.add(bounce);
 const blueFill=new THREE.DirectionalLight(0xb3ccff,.595);
 blueFill.position.set(9,10,1);world.add(blueFill);
 if(!renderer.cpu){
   // Broad solar aureole. Render the same 360° cloud volume at infinity.
   const m=new THREE.ShaderMaterial({
    side:THREE.BackSide,depthWrite:false,uniforms:{skyMap:{value:skyTexture('day')}},
    vertexShader:`varying vec3 dir;
     void main(){dir=position;vec4 clip=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position=clip.xyww;}`,
    fragmentShader:`uniform sampler2D skyMap;varying vec3 dir;
     void main(){
      vec3 d=normalize(dir);
      vec2 uv=vec2(.5+atan(d.z,d.x)/6.2831853,.5+asin(d.y)/3.1415926);
      vec3 sky=texture2D(skyMap,uv).rgb;
      float radius=max(0.,1.-dot(d,normalize(vec3(-.146,.246,-1.))));
      float air=smoothstep(-.082,.015,d.y);
      vec3 cloud=mix(vec3(.025,.036,.069),vec3(.85,.92,1.),smoothstep(.155,1.,sky));
      vec3 upper=mix(vec3(.78,.87,.998),vec3(.088,.19,.361),smoothstep(-.12,.45,d.y));
      sky=mix(cloud,upper,air);
      float halo=exp(-radius*11.)*.407+exp(-radius*93.)*.9+exp(-radius*244.)*4.85;
      sky+=vec3(1.,.838,.698)*halo;
      gl_FragColor=vec4(sky,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
     }`
   });
   const dome=mesh(new THREE.SphereGeometry(310,48,28),m,0,0,0);
   dome.castShadow=dome.receiveShadow=false;dome.renderOrder=-40;dome.frustumCulled=false;
 }
 scene.fog=new THREE.FogExp2('#dddee6',.0032);
 const shell=paint('#d3d7e1',.34,.215),edge=paint('#e8e3da',.243,.38),metal=satin08(),seal=paint('#493f3b',.52,.27);
 // The outer deck rolls continuously into a raked hollow stem beneath the clouds.
 function dish(x,y,z,w,d,h,m){
  surface08(112,18,(u,v)=>{
   const a=u*PI*2,f=Math.sin(v*PI/2);
   return [x+w*f*Math.cos(a),y-h*Math.cos(v*PI/2),z+d*f*Math.sin(a)]
  },m);
  const top=cyl(x,y+.02,z,1,.05,m);
  top.scale.set(w,1,d);
 }
 dish(0,-.12,0,34.2,9.36,1.86,shell);
 for(const [y,h,w,d,m] of [[-.133,.083,34.22,9.38,metal],[-.052,.097,33.95,9.25,shell]]){
  const o=cyl(0,y,0,1,h,m);o.scale.set(w,1,d)
 }
 const foot=surface08(112,54,(u,v)=>{
  let a=u*PI*2,q=1-v;
  const x=9.93+v*37-4.7*q**9;
  return [x+Math.cos(a)*(5.11+19.9*q**10),-.61-31*v,Math.sin(a)*(2.7+5.14*q**7)]
 },shell);
 if(!renderer.cpu){
  const m=foot.material=foot.material.clone();
  m.onBeforeCompile=s=>{
   s.vertexShader='varying float mistAltitude;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n mistAltitude=position.y;');
   s.fragmentShader='varying float mistAltitude;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
   float fogDepth=smoothstep(4.,23.,-mistAltitude);
   outgoingLight=mix(outgoingLight,vec3(.69,.746,.81),fogDepth*.86);
   diffuseColor.a*=1.-smoothstep(13.,26.,-mistAltitude);
   #include <opaque_fragment>`);
  };m.transparent=true;m.depthWrite=false;
 }
 // A curved leading edge and a concave windward face join at the crown.
 const point=(u,v)=>{
  const a=u*PI*2,q=1-v;
  const base=Math.pow(q,8),tip=Math.sqrt(Math.max(.000001,1-v**22));
  const w=(.886+2.14*q**1.31+10.32*base)*tip;
  const h=(.657+1.644*q+4.3*base)*tip;
  const shift=3.21-2.24*q**2+base*1.15;
  const f=Math.cos(a),r=Math.sin(a);
  return [shift+w*f,4.69+26.56*v,h*r+.66*h*(1-f*f)*Math.sin(2.16*v-1.15)]
 };
 surface08(112,96,point,shell);
 for(let j of [0])path08(Array.from({length:55},(_,k)=>point(j,k/54)),.027,edge);
 // Twisted lip casts a stripe of light along the edge of the sail.
 surface08(28,92,(u,v)=>{
  const b=point(.5-.105*u,v),f=Math.pow(1-v,.67);
  return [b[0]-.085*f,b[1],b[2]+u*f*(2.03+3.8*Math.sin(v*PI))]
 },edge);
 // A thin rounded eave wraps the glazed teaching wing and the opaque service core.
 const roof=box(6.19,4.346,0,48.14,.659,12.27,shell,.322);
 box(6.19,4.178,0,48.16,.045,12.30,metal,.019);
 box(6.17,4.04,0,47.88,.066,12.01,edge,.031);
 box(12.92,2.02,-.41,32.73,4.052,10.98,shell,.31);
 box(12.82,.129,5.081,32.12,.19,.034,metal);
 for(let x=-3.1;x<28.7;x+=1.48)box(x,2.06,5.08,.011,3.78,.012,edge);
 for(let j=0;j<6;j++){
  const x=-.65+j*1.72;
  box(x,1.38,5.092,1.176,2.76,.082,seal,.036);
  box(x,1.36,5.139,1.092,2.665,.038,metal,.017);
  box(x+.39,1.08,5.16,.076,.268,.032,'chrome',.013);
  shade(x,5.26,1.61,.71)
 }
 box(-10.06,2.02,-5.67,13.4,4.02,.157,'ivory');
 box(-10.45,2.31,-5.49,5.3,1.68,.139,'steel');
 box(-10.45,2.31,-5.41,5.21,1.59,.113,'#38414a');
 for(let j=0;j<6;j++){
  const x=-14.89+2.044*j;
  box(x,2,5.248,2.044,4.025,.025,'glass');
  box(x-1.022,2.02,5.24,.053,4.061,.078,metal);
  const z=-4.85+j*1.838;
  box(-16.018,2.028,z,.042,4.049,1.835,'glass');
  box(-16.021,2.028,z-.92,.094,4.049,.058,metal);
  const dx=-13.67+3.38*(j%3),dz=-1.21+2.58*Math.floor(j/3);
  const table=group(dx,0,dz);
  box(0,.743,0,1.31,.067,.68,'ivory',.032,table);
  for(let s of [-1,1]){
   box(s*.528,.037,0,.094,.074,.64,'chrome',.026,table);
   cyl(s*.528,.38,0,.043,.735,'ivory',.075,table)
  }
  cyl(0,.21,.65,.12,.425,'steel',.044,table);
  box(0,.458,.65,.544,.083,.49,'ivory',.034,table);
  box(0,.651,.874,.546,.4,.075,'ivory',.03,table).rotation.x=.17;
  shade(dx,dz,2,2)
 }
 for(const x of [-14.93,-10.91,-6.89])box(x,3.48,1.88,1.58,.04,.378,'glow');
 light(-9.21,2.76,1.64,'#ffedcf',14,8);
 box(-9.68,3.986,0,13.12,.03,11.24,metal);
 box(-12,.06,5.29,8.05,.12,.096,metal);
 // Open western stop. Same ground datum as the glazed wing.
 const base=group(-24.49,0,-.38);
 surface08(76,28,(u,v)=>{
  const a=u*PI*2,r=1.09+4.898*v**4.9+.75*(1-v)**8;
  return [r*Math.sin(a),3.906*(1-(1-v)**1.62),r*Math.cos(a)*.82]
 },shell,base);
 cyl(0,.06,0,2.08,.11,metal,2.08,base);
 dish(-24.49,3.982,-.38,6.33,5.22,.371,metal);
 oval(0,4.02,0,6.26,.46,5.2,'ivory',base);
 for(let i=-1;i<=1;i++){
   const x=-20.96+i*.77;
   box(x,.255,2.82,.125,.44,.33,metal,.06);
   box(x,.438,2.82,.678,.134,.568,upholstery08('#ae431d'),.064);
   box(x,.651,2.59,.672,.463,.13,upholstery08('#ae431d'),.061).rotation.x=-.26;
   shade(x,2.78,1.14,1.01);
 }
 // Gap-lit joints at floor and canopy preserve real scale in the close view.
 box(-20.96,.261,2.82,2.25,.104,.13,metal,.05);
 for(let i=0;i<25;i++){
  const x=-30+2.5*i,d=9.16*Math.sqrt(1-(x/34)**2);
  box(x,.001,0,.012,.004,2*d,metal)
 }
 for(let i=-2;i<=2;i++)box(0,.002,i*2.43,52.3,.003,.011,metal);
 for(let s of [-1,1])box(s*28.03,.454,4.24,3.1,.91,.046,'glass');
}
