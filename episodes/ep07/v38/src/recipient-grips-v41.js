/* Actual marine receiving interlock handle assembly. Four identical,
 * gravity-reflected control surfaces; no route answer or cue light.
 * Mounts to the existing outlet frame rather than a freestanding anchor.
 * Candidate only. No formal certification or input binding claimed.
 */
(function(G){'use strict';const installed=new WeakMap();function install(T,{ship,transfer}={}){
 const root=ship.group||ship,host=transfer?.group;if(!root||!host)return null;
 if(installed.has(host))return installed.get(host);
 const g=new T.Group();g.name='V41 four native receipt handles';host.add(g);
 const V=(...a)=>new T.Vector3(...a),metal=new T.MeshStandardMaterial({name:'receiver marine hardware cast steel',color:0x566969,roughness:.55,metalness:.72}),gripMat=new T.MeshStandardMaterial({name:'receiver grip real matte dark resin',color:0x514238,roughness:.64,metalness:0}),fastener=new T.MeshStandardMaterial({name:'machined receiver mount screws',color:0x899497,roughness:.40,metalness:.78});
 const profile=[[0,0],[.015,.012],[.024,.02],[.027,.035],[.018,.052],[.018,.132],[.025,.153],[.025,.162],[.012,.171],[0,.172]].map(([x,y])=>new T.Vector2(x,y));
 function mesh(parent,geom,mat,p,name){const m=new T.Mesh(geom,mat);m.name=name;m.position.copy(p);m.castShadow=m.receiveShadow=true;parent.add(m);return m;}
 function rod(parent,a,b,r,name){const d=b.clone().sub(a),m=mesh(parent,new T.CylinderGeometry(r,r,d.length(),16),metal,a.clone().lerp(b,.5),name);m.quaternion.setFromUnitVectors(V(0,1,0),d.normalize());return m;}
 const rows={};let plateMaterial=null;
 if(typeof document!=='undefined'){try{const cv=document.createElement('canvas');cv.width=384;cv.height=104;const c=cv.getContext('2d');c.fillStyle='#495758';c.fillRect(0,0,384,104);c.strokeStyle='#848b85';c.lineWidth=5;c.strokeRect(7,7,370,90);c.fillStyle='#ddd8c9';c.font='bold 59px sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText('接收口',192,52);const t=new T.CanvasTexture(cv);t.colorSpace=T.SRGBColorSpace;plateMaterial=new T.MeshStandardMaterial({map:t,color:0xffffff,roughness:.66,metalness:0});}catch(_){}}

 for(const face of ['upper','lower'])for(const circuit of ['original','mirror']){
  const sg=face==='upper'?1:-1,ax=transfer.anchors?.[circuit+'_'+(sg>0?'up':'down')];if(!ax)return null;
  const p=host.worldToLocal(ax.getWorldPosition(V())),side=-sg;
  const station=new T.Group();station.name='native receiver grip '+face+' '+circuit;g.add(station);
  // Clear actual 150 mm outlet and its 190 mm sideways sliding privacy leaf.
  // The bracket leaves the face *above* the shutter, cantilevers outward,
  // then descends on its protected forward side, not through the slot.
  const base=p.clone().add(V(side*.09,sg*.104,-.018)),top=base.clone().add(V(side*.08,0,.228)),hinge=top.clone().add(V(0,-sg*.118,0));
  const flange=mesh(station,new T.BoxGeometry(.092,.032,.086),metal,base,'actual bolted grip support flange');
  for(const x of [-.030,.030])for(const z of [-.027,.027])mesh(station,new T.CylinderGeometry(.007,.007,.006,12),fastener,base.clone().add(V(x,sg*.019,z)),'real captive receiver bolt');
  rod(station,base,top,.011,'real load bearing receiver cantilever');rod(station,top,hinge,.012,'receiver grip vertical load transfer');
  rod(station,hinge,hinge.clone().add(V(side*.035,0,0)),.009,'actual supported grip shaft');
  const knob=mesh(station,new T.LatheGeometry(profile,28),gripMat,hinge.clone().add(V(side*.022,0,0)),'physical recipient knob '+face+' '+circuit);
  knob.quaternion.setFromUnitVectors(V(0,1,0),V(side,0,0));const mark=new T.Object3D();mark.name='actual receiver grip anchor '+face+' '+circuit;mark.position.set(0,.080,0);knob.add(mark);
  if(plateMaterial){let badge=mesh(station,new T.PlaneGeometry(.115,.032),plateMaterial,p.clone().add(V(0,sg*.12,.061)),'identical receiver mouth engraved plaque');if(sg<0)badge.rotation.z=Math.PI;}
  rows[face+':'+circuit]={face,circuit,knob,anchor:mark,flange,group:station};
 }
 g.updateWorldMatrix(true,true);
 const api={group:g,rows,get(face,circuit){return rows[face+':'+circuit]||null;},physicallyCertified:false};installed.set(host,api);return api;
}
G.EP07RecipientGripsV41={install};if(typeof module==='object'&&module.exports)module.exports=G.EP07RecipientGripsV41})(typeof window!=='undefined'?window:globalThis);
