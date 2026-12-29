"""Read actual renderer materials and physical prop geometry from current EP01.
Report, not automatic 'realism passed': visual comparison and dynamic contact
still determine acceptance. No source reference images copied.
"""
from playwright.sync_api import sync_playwright
from pathlib import Path
import json,os
ROOT=os.environ.get('EP01_ROOT','http://127.0.0.1:8788')
with sync_playwright() as p:
 opts={'headless':True,'args':['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']}
 if os.environ.get('CHROMIUM'):opts['executable_path']=os.environ['CHROMIUM']
 b=p.chromium.launch(**opts);page=b.new_page(viewport={'width':800,'height':450});errs=[];page.on('pageerror',lambda e:errs.append(str(e)))
 page.goto(ROOT+'/episodes/ep01/v6/index.html?qa=1',wait_until='domcontentloaded');page.wait_for_function('()=>window.EP01?.ready',timeout=180000)
 report=page.evaluate("""()=>{const I=EP01,V=I.story.view,T=THREE,W=I.world.root,report={room:{},mechanisms:{},surfaces:[],potentialMapIssues:[]},seen=new Set();
  W.updateWorldMatrix(true,true);
  const get=(name)=>W.getObjectByName(name),box=o=>new T.Box3().setFromObject(o,true),num=x=>+x.toFixed(6),info=o=>{let b=box(o);return {min:b.min.toArray().map(num),max:b.max.toArray().map(num),size:b.getSize(new T.Vector3()).toArray().map(num)}};
  const map=t=>t?{uuid:t.uuid,source:t.image?.currentSrc?.split('/').pop()||t.image?.src?.split('/').pop()?.split('?')[0]||'procedural',width:t.image?.width,height:t.image?.height,repeat:t.repeat?.toArray(),colorSpace:t.colorSpace}:null;
  const getMat=(m)=>({name:m.name||'unnamed',type:m.type,color:m.color?.getHexString(),roughness:m.roughness,metalness:m.metalness,transparent:m.transparent,opacity:m.opacity,ior:m.ior,transmission:m.transmission,normalScale:m.normalScale?.toArray(),bumpScale:m.bumpScale,env:m.envMapIntensity,map:map(m.map),normal:map(m.normalMap),rough:map(m.roughnessMap),bump:map(m.bumpMap)});
  const names=['floor12cmBoards','rug','rearConcretePanel','eastWovenInset','referencePart_sofa','sofaUpholsteryBase','sofaUpholsteryBack','writingDeskStructure','deskStoneSlab','deskStonePedestal','glassTableRoundGlass','glassTableBrushedPedestal','orangeTableStructure','sideTableStructure','openRedTinWall','pinkChairSupport','ThirdChairBarb'];
  for(let name of names){let o=get(name);if(!o)continue;const row={name,mesh:info(o),materials:[]};o.traverse(p=>{if(!p.isMesh)return;for(let m of Array.isArray(p.material)?p.material:[p.material]){if(row.materials.some(x=>x.uuid===m.uuid))continue;row.materials.push({uuid:m.uuid,...getMat(m)});}});report.room[name]=row}
  // actual common surface/target materials, not hand-assigned per-shot color
  for(const [name,o] of Object.entries({shaft:V.spool,slotPlate:V.stage,flap:V.flap,cloth:V.liveRamp,door:V.door,lever:V.lever,chip1:V.chipGroups[0],chip2:V.chipGroups[1],key:V.key})){
   let mats=[];o?.traverse(p=>{if(!p.isMesh)return;for(let m of Array.isArray(p.material)?p.material:[p.material]){if(mats.some(x=>x.uuid===m.uuid))continue;mats.push({uuid:m.uuid,...getMat(m)});}});report.mechanisms[name]={mesh:o?info(o):null,materials:mats};}
  W.traverse(o=>{if(!o.isMesh)return;for(let m of Array.isArray(o.material)?o.material:[o.material]){if(!m||seen.has(m.uuid))continue;seen.add(m.uuid);
   if(!m.isMeshStandardMaterial&&!m.isMeshPhysicalMaterial)continue;
   const r=getMat(m);report.surfaces.push({object:o.name,...r});
   if(m.map&&(m.map===m.normalMap||m.map===m.roughnessMap))report.potentialMapIssues.push({object:o.name,reason:'same texture object used as color and data'});
   else if(r.map&&r.bump&&r.map.source!=='procedural'&&r.map.source===r.bump.source)report.potentialMapIssues.push({object:o.name,reason:'color crop also used as height proxy; visual review needed'});
   if(m.normalMap&&m.normalMap.colorSpace===T.SRGBColorSpace)report.potentialMapIssues.push({object:o.name,reason:'normal map treated as sRGB'});
  }});
  let slab=get('deskStoneSlab'),legs=[];W.traverse(o=>{if(o.name==='deskStonePedestal')legs.push(o)});
  let glass=get('glassTableRoundGlass'),glassBase=get('glassTableBrushedPedestal');
  report.contact={
    deskFootToTop:slab?legs.map(o=>num(box(slab).min.y-box(o).max.y)):[],
    glassBaseToTop:glass&&glassBase?num(box(glass).min.y-box(glassBase).max.y):null,
    actualRoomMeters:[EP01Layout.ROOM.x1-EP01Layout.ROOM.x0,EP01Layout.ROOM.z1-EP01Layout.ROOM.z0]};
  return report;}""")
 assert not errs,errs
 report['pageErrors']=errs
 print(json.dumps(report,ensure_ascii=False,indent=2));b.close()
