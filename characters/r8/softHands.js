// Integration point: const secondary=softHands(c,rig) once, then
// rig.pose(t,action);secondary(t,action); before updating world matrices.
// No allocation or iterative correction per frame, no interference with IK.
const rest=[
 // MCP, PIP, DIP, abduction, twist toward central carpal axis
 [.147,.285,.149,.008,.028],
 [.211,.351,.207,.001,.008],
 [.267,.439,.267,-.003,-.014],
 [.332,.505,.312,-.014,-.049]
]
const tension=[.85,.79,.97,.90,1.17,1.08,.84,.89]
export function softHands(c,rig){
 const id=c.id
 const pocket=(c.alternate&&c.world===7&&(id===3||id===4))||
   (c.world===2&&(id===0||id===3))
 const arms=rig.arms.map(({hand,side})=>({
   hand,side,thumb:hand.getObjectByName('thumb'),end:hand.getObjectByName('thumb distal'),
   rows:rest.map((_,i)=>[0,1,2].map(k=>hand.getObjectByName('finger '+i+' / '+k)))
 }))
 return (t,action='idle')=>{
  if((action!=='idle'&&action!=='walk')||(action==='idle'&&pocket))return
  for(const {side:s,hand,thumb,end,rows} of arms){
   // The right hand may already be solved against a satchel or ring.
   if(s<0&&(rig.bag?.visible||rig.keys?.visible||rig.sticks?.visible||rig.prop?.visible))continue
   const inward=-s,moving=action==='walk'
   const motion=moving?.12*Math.sin(8*t+.44*s):.021*Math.sin(2.21*t+s+.39*id)
   const load=tension[id]+.041*s+motion
   // Couple the small wrist extension and tenodesis. Preserve the original
   // forearm roll, watch orientation and wrist centre.
   hand.rotation.z-=inward*(.029+.047*motion)
   for(let k=0;k<4;k++){
    const [a,b,d,spread,turn]=rest[k]
    const [base,pip,dip]=rows[k]
    const tone=load+.015*Math.cos(1.77*t-.18*k+id)
    base.rotation.set(spread,inward*turn,inward*a*tone,'XYZ')
    pip.rotation.z=inward*b*tone
    dip.rotation.z=inward*d*tone
   }
   // A slight opposition keeps the thumb clear of the first web.
   thumb.rotation.set(-.347+.036*load,-inward*.236,inward*(.139+.035*load),'ZXY')
   end.rotation.set(.105,0,inward*(.096+.069*load))
  }
 }
}
