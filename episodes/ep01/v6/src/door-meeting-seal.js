/* Optional real flexible paired meeting-edge brush seal, no baked dark line.
 * Existing 4mm closed true seam; each 1.6mm leaf-edge seal leaves 0.8mm
 * running clearance. Flexible low-profile rubber follows actual leaf and
 * is NOT a replacement for the existing solid door collision hull.
 * Native sweep including seal expands by <2mm; actual portal check needed.
 */
(function(root){
'use strict';
function apply(T,world){
 const h=world?.hooks?.entryDoor,leaves=h?.leaves,g=h?.group;
 if(!g||leaves?.length!==2)return{ok:false,reason:'real two-leaf door required'};
 if(g.userData.ep01MeetingSeal)return g.userData.ep01MeetingSeal;
 const mat=new T.MeshStandardMaterial({name:'EP01_dark_compressible_meeting_edge_seal',color:0x28221e,roughness:.96,metalness:0,envMapIntensity:.14});
 const report={ok:true,version:'paired-flexible-meeting-edge-seal-v1-candidate',closedOriginalGap:.004,protrusionEach:.0016,closedRunningClearance:.0008,leaves:[]};
 for(const p of leaves){
  const leaf=p.getObjectByName('eastDoorLeafWood'),motif=p.getObjectByName('eastDoorSplitMotif');
  if(!leaf?.isMesh||!motif?.isMesh)return{ok:false,reason:'missing actual door components'};
  leaf.geometry.computeBoundingBox();leaf.updateMatrix();const b=leaf.geometry.boundingBox.clone().applyMatrix4(leaf.matrix);
  const side=Math.sign(p.position.x),free=side<0?b.max.x:b.min.x,sx=.0032,depth=.009,h=b.max.y-b.min.y-.006;
  // 1.6mm is mortised into each real leaf edge; the remaining 1.6mm
  // is compressible contact lip. Positioned 4mm behind room face so
  // physically creates a shadowed seam without overlapping silver front.
  const m=new T.Mesh(new T.BoxGeometry(sx,h,depth),mat);
  m.name='eastDoorFlexibleMeetingEdgeSeal';m.position.set(free,(b.min.y+b.max.y)/2,b.max.z-.008);
  m.castShadow=true;m.receiveShadow=true;m.userData.flexibleDoorSeal=true;
  p.add(m);report.leaves.push({pivot:p.name,height:h,freeEdgeX:free,localZ:m.position.z,darkSealDepth:depth,flexibleLipMetres:.0016});
 }
 g.updateMatrixWorld(true);g.userData.ep01MeetingSeal=report;return report;
}
root.EP01DoorMeetingSeal={apply};
})(window);
