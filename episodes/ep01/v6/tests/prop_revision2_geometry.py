"""Physical browser proof for revised small-prop geometry/materials.
No game credit awarded. Scripted gate sampling measures the same geometry
that the live 45s controller renders. Full live regressions run separately.
"""
import os,json
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=os.environ.get('EP01_ROOT','http://127.0.0.1:8796')
OUT=Path(os.environ.get('PROP_PROOF','/tmp/ep01-round2-props-evidence/geometry-proof.json'))
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM') or None,headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 q=b.new_page(viewport={'width':640,'height':360});errs=[];q.on('pageerror',lambda e:errs.append(str(e)))
 q.goto(ROOT+'/episodes/ep01/v6/index.html?qa=1');q.wait_for_function("()=>window.EP01?.ready",timeout=120000)
 out=q.evaluate("""()=>{
  const {story,world}=EP01,V=story.view,D=EP01Story,T=THREE,find=n=>V.stage.getObjectByName(n);
  function assert(c,s){if(!c)throw Error(s)}
  const sz=o=>{o.updateWorldMatrix(true,true);return new T.Box3().setFromObject(o,true).getSize(new T.Vector3()).toArray()};
  const pad=find('pressure_moulded_pad_base'),shaft=find('turned_wooden_shaft_real_end_grain'),cover=find('rubber_pad_with_recesses'),cup=find('cup_single_thick_inner_outer_wall'),water=find('water_volume_and_surface'),doorline=find('gate_door_tangent_cable'),counterline=find('gate_counter_tangent_cable'),wheel=find('gate_cable_pulley');
  assert(pad&&shaft&&cover&&cup&&water&&doorline&&counterline&&wheel,'new actual geometry missing');
  const padSize=sz(pad),cupSize=sz(cup),shaftSize=sz(V.spool);
  assert(Math.abs(padSize[0]-.36)<1e-6&&Math.abs(padSize[2]-.24)<1e-6,'plate size');
  assert(Math.abs(cupSize[0]-.078)<1e-6&&Math.abs(cupSize[1]-.110)<1e-6,'cup shell');
  assert(shaft.material[0].map!==shaft.material[1].map&&shaft.material[1].name.includes('sawn_end'),'real end wood separate');
  assert(cover.material[0].normalMap&&cover.material[0].roughnessMap,'rubber microstructure');
  let cable=[];for(let t of [764.99,765,765.249,765.25,765.75,766.25,766.75,765.75,764.99]){
    V.render(D.sample(t));let a=doorline.geometry.parameters.height*doorline.scale.y,b=counterline.geometry.parameters.height*counterline.scale.y;
    let topD=doorline.position.y+a/2,topC=counterline.position.y+b/2;assert(Math.abs(topD-topC)<1e-8&&Math.abs(topC-.122)<1e-8,'pulley tangents split');
    cable.push({t,door:V.door.position.y,counter:V.counter.position.y,a,b,sum:a+b,topD,topC,wheel:wheel.rotation.z});
  }
  assert(Math.max(...cable.map(c=>c.sum))-Math.min(...cable.map(c=>c.sum))<1e-7,'cable length not constant');
  assert(Math.abs(cable[6].door-.065)<1e-7&&Math.abs(cable[6].door-cable[0].door-.060)<1e-7,'gate stroke changed');
  return {padSize,cupSize,shaftInitial:shaftSize,waterVolumeSize:sz(water),shaftMaterials:shaft.material.map(m=>m.name),padColorMap:[cover.material[0].map.image.width,cover.material[0].map.image.height],cable,limitations:'geometry/material and kinematic cable proof, not rigid-body force or ray-traced offline render'};
 }""")
 assert not errs,errs;OUT.parent.mkdir(parents=True,exist_ok=True);OUT.write_text(json.dumps(out,indent=2,ensure_ascii=False));print('PASS',len(out['cable']),'gate/cable equations, physical pad/cup dimensions, independent shaft end grain',flush=True);b.close()
