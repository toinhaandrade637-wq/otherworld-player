import * as Raw from '../../assets/props/vendor/three-r170/three.module.min.js';
import {readFileSync} from 'node:fs';
import {strict as assert} from 'node:assert';
const T={...Raw,PMREMGenerator:class{fromScene(){return {texture:new Raw.Texture(),dispose(){}}}dispose(){}}};
const V=(...a)=>new T.Vector3(...a),clamp05=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
const sky05=Function('THREE','V','clamp05','rand05','innerWidth',readFileSync('episodes/ep05/light.js','utf8')+';return sky05')(T,V,clamp05,Math.random,1366);
const scene=new T.Scene();
const point=new T.PerspectiveCamera(46,16/9,.042,1150);point.position.set(37,-14.8,68);point.lookAt(0,-9.6,34);point.userData.focus05=V(0,-9.6,34);
const water=new T.Mesh(new T.PlaneGeometry(1400,1400),new T.MeshStandardMaterial());water.rotation.x=-Math.PI*.5;water.position.y=-18.65;water.userData.canal=true;scene.add(water)
let renderTarget=null,mirrors=0,hdr=0,posts=0,badMirror=false,canalMat=water.material;
const renderer={
 shadowMap:{},extensions:{has:()=>true},capabilities:{isWebGL2:true,maxSamples:4},
 getDrawingBufferSize:r=>r.set(1520,893),
 getRenderTarget:()=>renderTarget,setRenderTarget:q=>renderTarget=q,getContext(){return{FRAMEBUFFER:1,FRAMEBUFFER_COMPLETE:2,checkFramebufferStatus:()=>2}},
 render(s,cam){
   s.updateMatrixWorld();cam.updateMatrixWorld();
   if(cam===point){
     hdr++;assert.equal(water.visible,true);
     if(!badMirror)assert.ok(water.material.isShaderMaterial);
     return
   }
   if(cam.isOrthographicCamera){posts++;assert.equal(s.children[0].material.uniforms.lens.value.y,0);return}
   mirrors++;assert.equal(water.visible,false);assert(Math.abs(cam.position.y-(-18.65*2-point.position.y))<1e-5);
   if(badMirror)throw Error('negative control: mirror unavailable')
   for(const x of [1,14,17,25]){
    const P=V(x,-18.65,36),u=P.clone().project(point),v=P.clone().project(cam);
    assert(Math.abs(u.x+v.x)<1e-4&&Math.abs(u.y-v.y)<1e-4);
    assert(P.clone().add(V(0,.02,0)).project(cam).z>-1)
    assert(P.clone().add(V(0,-.02,0)).project(cam).z< -1)
   }
 }
};
let obj=sky05(scene,renderer,class{dispose(){}});
obj.install();obj.aim(point.userData.focus05,52);
assert.equal(obj.renderFilm(point,false,true),false);assert.equal(mirrors,0);
assert.equal(obj.renderFilm(point,true,false),false);assert.equal(mirrors,0);
assert.equal(obj.renderFilm(point,false,false),true);
assert.equal(mirrors,1);assert.equal(posts,1);assert.equal(hdr,1);assert.equal(renderTarget,null);assert.equal(water.material,canalMat);
obj.set('dusk');assert.equal(obj.renderFilm(point,false,false),true);assert.equal(mirrors,2);
badMirror=true;obj.set('soft');assert.equal(obj.renderFilm(point,false,false),true);assert.equal(mirrors,3);assert.equal(posts,3);assert.equal(hdr,3);assert.ok(water.visible);assert.equal(water.material,canalMat)
assert.equal(renderTarget,null);assert.equal(obj.renderFilm(point,false,false),true);assert.equal(mirrors,3);assert.equal(posts,4);obj.dispose();
console.log('PASS projection, water clipping, material restoration, shadow change, skip under map/quick, resource fallback');
