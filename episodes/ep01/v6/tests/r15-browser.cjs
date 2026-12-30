/* From repo root serve over HTTP and set EP01_ROOT. Requires Playwright.
 * The director moves synchronously at chosen samples; no FPS claims. */
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const base=(process.env.EP01_ROOT||'http://127.0.0.1:8000')+'/episodes/ep01/v6/';
function probe(){
 const a=window.EP01,stage=a.story.view,rig=a.world.hooks.catRig;
 const prove=(ok,label)=>{if(!ok)throw Error(label)};
 const report={},pins=[];
 stage.stage.traverse(o=>{if(o.name==='actual_key_lift_pin')pins.push(o)});
 prove(pins.length===4,'lift pin count');
 for(const [t,raised] of [[1755.31,false],[1755.52,true],[1763,true],[-21,false]]){
   a.story.seek(t,false);
   for(const o of pins){
     const bounds=new THREE.Box3().setFromObject(o,true);
     const h=bounds.max.y-bounds.min.y;
     prove(h>0&&h<.0041&&((h>.00025)===raised),'pin stroke '+t);
   }
 }
 for(const time of [-21,-17,-11.4,-11,-8,0,12,28,57,118,480,560,690,711,713,742,765,938,1112,1400,1613,1755,1757,1764,1767,1797,1798,1800]){
   a.story.seek(time,false);
   const q=stage.last(),state=a.getStudioState();
   let visible=0;a.camera.updateMatrixWorld(true);
   for(const id of Object.keys(q.players)){
     const p=q.players[id],d=new THREE.Vector3(p.p[0],p.y+.015,p.p[1]).project(a.camera);
     if(Math.max(Math.abs(d.x),Math.abs(d.y),Math.abs(d.z))<=1)visible++;
   }
   const r={lens:state.activeCamera,n:visible,beat:q.beat.id,clock:state.readout.clock,chips:q.chips.filter(Boolean).length,palms:q.palms.filter(Boolean).length};
   if(time===118){r.paw=rig.firstPressProof();const o=a.world.hooks.directorFirstReflection();r.optical=o?.cosine;r.bevel=o?.bevelCosine}
   if(time===1400)r.paw=rig.pressProof();
   if(time===1613)r.open=rig.contactDisc({chip:stage.chipGroups[2],paw:q.paw,chipXZ:q.props.chips[2]});
   report[time]=r;
   prove(a.camera.matrixWorld.elements.every(Number.isFinite),'camera '+time);
   prove(r.chips===Number(time>=480)+Number(time>=938)+Number(time>=1755),'cargo '+time);
   prove(r.palms===(time<1780?0:time<1800?5:6),'palms '+time);
 }
 prove(report[118].optical>.99999&&report[118].bevel>.99999,'tumbler & foil');
 prove(Math.abs(report[118].paw.actualGap)<.0005&&Math.abs(report[1400].paw.actualGap)<.0005,'paw contact');
 prove(report[1613].open.discGap>.01&&report[1613].n===6,'release participants');
 return report;
}
async function gallery(p){
 for(const width of [390,1366]){
   await p.setViewportSize({width,height:830});
   await p.goto(base+'review.html#cold');
   const count=await p.locator('#rail button').count();
   assert(count>=14);
   for(let i=0;i<count;i++){
     const data=await p.evaluate(async()=>{
       const el=id=>document.getElementById(id),pic=el('pic');
       await pic.decode();
       const id=location.hash.slice(1);
       const selected=document.querySelector('#rail button[aria-current="true"]');
       if(!selected||!el('enter').href.includes('shot='+id)||!pic.src.endsWith('/'+id+'.webp'))throw Error('selection '+id);
       if(!el('before').hidden){
         el('before').click();await pic.decode();
         if(pic.src.endsWith('/'+id+'.webp'))throw Error('comparison '+id);
         el('before').click();await pic.decode();
       }
       return {id,w:document.documentElement.scrollWidth};
     });
     assert(data.w<=width+1,'horizontal overflow '+data.id);
     await p.locator('#next').click();
   }
   assert.equal(new URL(p.url()).hash,'#cold');
   await p.keyboard.press('ArrowLeft');
   assert.equal(new URL(p.url()).hash,'#seal');
   console.log('gallery',width,count);
 }
}
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,
   args:['--disable-accelerated-2d-canvas','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--disable-gpu-watchdog']});
 try{
   const p=await b.newPage({viewport:{width:800,height:450}}),errors=[];
   p.on('pageerror',e=>errors.push(e.message));
   p.on('response',r=>{if(r.status()>=400)errors.push([r.status(),r.url()])});
   await gallery(p);
   if(!process.env.GALLERY_ONLY){
     await p.setViewportSize({width:800,height:450});
     await p.goto(base+'index.html?qa=1&stills=1&shot=cold');
     await p.waitForFunction(()=>window.EP01?.ready,null,{timeout:240000});
     assert.equal(await p.evaluate(()=>EP01.getStudioState().activeCamera),'dust');
     console.log(JSON.stringify(await p.evaluate(probe)));
   }
   assert.deepEqual(errors,[]);
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
