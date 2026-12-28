/* Geometry candidate: explicit shore portal frames on verified existing
 * ground points. Not load rated; no fictional across-water columns.
 */
(function(root,factory){const api=factory();if(typeof module!=='undefined')module.exports=api;else root.EP07S6ShoreSupports=api})(globalThis,function(){'use strict';
function install(T,station5,station6){const V=(...a)=>new T.Vector3(...a),steel=new T.MeshStandardMaterial({color:0x4a5558,metalness:.65,roughness:.75}),root=new T.Group();root.name='candidate verified-shore service rail supports';station6.add(root);
 const rows=[
 [[-10.35,20.4999948,-2.45],[-7.65,20.4999948,-2.45]],
 [[-10.35,23.39984397,-2.45],[-7.65,23.39984397,-2.45]],
 [[-10.35,26.39968793,-2.45],[-7.65,26.39968793,-2.45]],
 [[-9.6530954,29.56678425,-2.55],[-7.56596718,27.85392238,-2.45]],
 [[-5.5460145,30.591452,-2.55],[-7.32517097,27.81213513,-2.45]],
 [[-4.07635098,27.50991813,-2.45],[-6.76334974,27.24527185,-2.45]]
 ];
 function box(parent,p,size){let o=new T.Mesh(new T.BoxGeometry(...size),steel);o.position.copy(p);parent.add(o);return o}
 function beam(parent,a,b,w,tag){let d=b.clone().sub(a),o=box(parent,a.clone().lerp(b,.5),[w,d.length(),w]);o.quaternion.setFromUnitVectors(V(0,1,0),d.normalize());o.name=tag;return o}
 const heads=[];for(let row of rows){let [a,b]=row.map(([x,z,y])=>V(x,y,z));for(let p of [a,b]){let pad=box(root,p.clone().add(V(0,-.045,0)),[.24,.09,.24]);pad.name='actual lower ground service portal pad';beam(root,p.clone().add(V(0,-.09,0)),V(p.x,-7.78,p.z),.16,'clear foot-supported portal column');}let A=V(a.x,-7.78,a.z),B=V(b.x,-7.78,b.z);beam(root,A,B,.20,'transverse service rail portal header');heads.push(A.clone().lerp(B,.5));beam(root,heads.at(-1),heads.at(-1).clone().add(V(0,.1975,0)),.12,'actual rail top suspension link');}
 // Overhead continuous supporting truss follows the local rail's bend;
 // actual load/connection details still require engineering, not implied.
 for(let i=1;i<heads.length;i++)beam(root,heads[i-1],heads[i],.22,'shore monorail longitudinal support');
 return {root,heads,rows,dispose(){root.removeFromParent();root.traverse(o=>o.geometry?.dispose());steel.dispose()}};
}
return{install};
});
