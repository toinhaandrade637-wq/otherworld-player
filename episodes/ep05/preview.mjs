// Regenerate the studio strip from the actual runtime assets. No GPU needed.
// Usage: node episodes/ep05/preview.mjs <outside-folder> both [shot ID ...]
import * as T from '../../assets/props/vendor/three-r170/three.module.min.js'
import {createRequire} from 'node:module'
import {readFileSync,readdirSync,writeFileSync,mkdirSync} from 'node:fs'
import {join} from 'node:path'
const {createCanvas,loadImage}=createRequire(import.meta.url)('@napi-rs/canvas')
const [folder,mode='both',...only]=process.argv.slice(2)
if(!folder||!['both','stills','empty'].includes(mode))throw Error('Expected an output folder and both, stills or empty')
const root=new URL('.',import.meta.url),code=id=>readFileSync(new URL(id+'.js',root),'utf8')
const images={}
for(const sub of ['surfaces/','../ep07/v38/textures/v45/']){
 const dir=new URL(sub,root)
 for(const file of readdirSync(dir).filter(v=>v.endsWith('.webp')))images[file]=await loadImage(readFileSync(new URL(file,dir)))
}
const js=['kit','workshop','tower','route','city','vehicles','actors','sequence','raster'].map(code).join('\n')
const main=code('main'),overlay=main.slice(main.indexOf('function overlay()'),main.indexOf('function apply()')).replace('function overlay(){','function overlay(world){const T=THREE;')
const doc={createElement:()=>createCanvas(1,1)}
const scene=new T.Scene()
const {world,shots,make,plan}=Function('THREE','document','scene','window','images',
 js.replace('ld=new T.TextureLoader()', "ld={load:src=>new T.Texture(images[src.split('/').at(-1)])}")+
 '\n'+overlay+'\ninitMat05();const stage=stage05(scene);return {world:stage,shots:shots05,make:raster05,plan:overlay(stage)}')(T,doc,scene,{},images)
const canvas=createCanvas(1,1),engine=make(canvas)
for(const kind of ['empty','stills']){
 if(mode!=='both'&&mode!==kind)continue;
 const dest=join(folder,kind);mkdirSync(dest,{recursive:true})
 for(const [id,,eye,look,fov,k,u] of shots){
  if(only.length&&!only.includes(id))continue;
  const start=performance.now(),cam=new T.PerspectiveCamera(fov,16/9,.045,1150),target=new T.Vector3(...look)
  cam.position.set(...eye);cam.lookAt(target);cam.updateMatrixWorld();cam.userData.clock05=3.2
  plan.visible=id==='plan'
  world.figures=kind!=='empty'&&!['detail','tub','chair','doors'].includes(id)
  world.set(k,!world.figures&&id==='load'?1:u,3.2)
  if(!world.figures){
   for(const obj of [...world.actors,world.baton,...world.materials,world.carry])obj.visible=false
  }
  if(world.figures&&['team','repair','handoff','pass','push','after','load','brake'].includes(id)){
   let score=Infinity
   for(const actor of world.actors){
    const head=actor.getObjectByName('头');if(!actor.visible||!head)continue
    const p=head.localToWorld(new T.Vector3(0,.006,-.092)),d=p.distanceTo(cam.position),q=p.clone().project(cam)
    if(d>12||Math.abs(q.z)>1||Math.abs(q.x)>.89||Math.abs(q.y)>.78)continue
    const s=q.x*q.x+q.y*q.y*.41+d*.045
    if(s<score){score=s;cam.userData.focus05=p}
   }
  }
  const present=world.actors.filter(o=>o.visible).length
  if(kind==='empty'&&present!==0)throw Error('cast in '+id)
  engine.render(scene,cam,target,'day',false,kind==='empty'||!!process.env.QUICK,plan.visible)
  if(process.env.PROOF)writeFileSync(join(dest,id+'.jpg'),canvas.toBuffer('image/jpeg',96))
  const thumb=createCanvas(kind==='empty'?736:880,kind==='empty'?414:495),c=thumb.getContext('2d')
  c.imageSmoothingQuality='high';c.drawImage(canvas,0,0,thumb.width,thumb.height)
  writeFileSync(join(dest,id+'.webp'),thumb.toBuffer('image/webp',kind==='empty'?77:82))
  if(kind==='empty'&&id==='hero'){
   mkdirSync(join(folder,'stills'),{recursive:true})
   writeFileSync(join(folder,'stills','cover.webp'),canvas.toBuffer('image/webp',86))
  }
  console.log(kind,id,present,Math.round(performance.now()-start))
 }
}
