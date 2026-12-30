import * as T from '../../assets/props/vendor/three-r170/three.module.min.js';
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
import {strict as assert} from 'node:assert'
const {createCanvas}=createRequire(import.meta.url)('@napi-rs/canvas'),surface=createCanvas(1,1);
const V=(...a)=>new T.Vector3(...a);
const r=Function('THREE','V','surface',readFileSync('episodes/ep05/raster.js','utf8')+';return raster05(surface)')(T,V,surface)
const cam=new T.PerspectiveCamera(45,16/9,.05,100),scene=new T.Scene();
cam.position.set(0,1.59,5)
let subject=V(0,1.59,1);cam.lookAt(subject)
let water=new T.Mesh(new T.PlaneGeometry(280,280),new T.MeshStandardMaterial({color:0x17515b,roughness:.24,metalness:.22}));water.rotation.x=-Math.PI/2;water.position.y=0;water.userData.canal=true;scene.add(water);
for(let i=-60;i<60;i++){
 let o=new T.Mesh(new T.BoxGeometry(.2,8,2),new T.MeshStandardMaterial({color:i%2?0x172316:0xb0b2cb}));o.position.set(i*.2,2,-10);scene.add(o);
}
const focus=new T.Mesh(new T.BoxGeometry(.64,.9,.05),new T.MeshStandardMaterial({color:0xd15536}));focus.position.copy(subject);scene.add(focus)
let frame=(dof,t)=>{
  cam.userData.dof05=dof;cam.userData.clock05=t;cam.userData.focus05=subject;
  r.render(scene,cam,subject,'day',false,true,false);
  return surface.getContext('2d').getImageData(0,0,surface.width,surface.height).data
}
let d=frame(true,0),s=frame(false,0),w=frame(false,1.5);
let nearDiff=0,backDiff=0,waterDiff=0,ceilingDiff=0;
let W=surface.width,H=surface.height
for(let i=0;i<W;i++)for(let j=0;j<H;j++){
 let k=(i+j*W)*4;
 if(Math.abs(i-W/2)<40&&Math.abs(j-H/2)<63)nearDiff+=Math.abs(s[k]-d[k]);
 if(j<H*.39)backDiff+=Math.abs(s[k]-d[k]);
 if(j>H*.78)waterDiff+=Math.abs(s[k]-w[k]);
 if(j<H*.5)ceilingDiff+=Math.abs(s[k]-w[k]);
}
console.log({nearDiff,backDiff,waterDiff,ceilingDiff});assert.equal(nearDiff,0);assert(backDiff>1000);assert(waterDiff>1000);assert.equal(ceilingDiff,0)
