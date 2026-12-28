/* Candidate physical source-route switch: a real rotating 1.10m monorail
 * segment on a supported slew bearing. Its rail/body rotate together.
 * Replaces only an interior service-rail segment in the isolated fixture.
 * Original paint contact and final landing stay at identical coordinates.
 */
(function(root,factory){const api=factory();if(typeof module!=='undefined')module.exports=api;else root.EP07S6Turntable=api})(globalThis,function(){'use strict';
function install(T,source){
 const V=(...a)=>new T.Vector3(...a),old=source.curve,g=source.g,entry=old.getPointAt(.25),t=old.getTangentAt(.25).normalize(),pivot=entry.clone().addScaledVector(t,.55),exit=entry.clone().addScaledVector(t,1.1),resume=old.getPointAt(.4),rt=old.getTangentAt(.4).normalize(),railY=5.05;
 const metal=new T.MeshStandardMaterial({color:0x526165,metalness:.65,roughness:.67}),iron=new T.MeshStandardMaterial({color:0x414c50,metalness:.73,roughness:.63});
 function box(parent,p,dim,mat=metal){let o=new T.Mesh(new T.BoxGeometry(...dim),mat);o.position.copy(p);parent.add(o);return o}
 function beam(parent,a,b,w){let d=b.clone().sub(a),o=box(parent,a.clone().lerp(b,.5),[w,d.length(),w],iron);o.quaternion.setFromUnitVectors(V(0,1,0),d.normalize());return o}
 // Original running rail is replaced locally with exact sampled prior arc
 // lengths and a short fixed adapter on the original continuation.
 const replaced=[];for(let o of [...g.children])if(/^inspection_(running_flange|upper_flange|vertical_web)$/.test(o.name)){replaced.push(o);o.removeFromParent()}
 let prefix=new T.CurvePath(),suffix=new T.CurvePath();function sample(path,a,b){let N=Math.ceil(old.getLength()*(b-a)/.025);for(let i=1;i<=N;i++)path.add(new T.LineCurve3(old.getPointAt(a+(b-a)*(i-1)/N),old.getPointAt(a+(b-a)*i/N)))}
 sample(prefix,0,.25);suffix.add(new T.CubicBezierCurve3(exit,exit.clone().addScaledVector(t,.21),resume.clone().addScaledVector(rt,-.20),resume));sample(suffix,.4,1);
 let complete=new T.CurvePath();for(let c of prefix.curves)complete.add(c);complete.add(new T.LineCurve3(entry,exit));for(let c of suffix.curves)complete.add(c);
 source.curve=complete;source.branchEntryP=prefix.getLength()/complete.getLength();
 const rails=[];
 function rail(parent,curve,name){let n=Math.ceil(curve.getLength()/.045);for(let i=0;i<n;i++){let a=curve.getPointAt(i/n),b=curve.getPointAt((i+1)/n),d=b.clone().sub(a),mid=a.clone().lerp(b,.5);for(let [y,h,w,tag] of [[railY,.11,.028,'web'],[railY-.065,.043,.155,'running_flange'],[railY+.065,.035,.135,'upper_flange']]){let o=box(parent,mid.clone().add(V(0,y,0)),[d.length()+.003,h,w]);o.name=name+'_'+tag;o.rotation.y=-Math.atan2(d.z,d.x);if(tag==='running_flange')rails.push(o)}}}
 rail(g,prefix,'five_original_unguessed_prefix');rail(g,suffix,'five_original_unguessed_suffix');rail(g,new T.LineCurve3(old.getPointAt(0).addScaledVector(old.getTangentAt(0),-.31),old.getPointAt(0)),'original_contact_trolley_extension');rail(g,new T.LineCurve3(old.getPointAt(1),old.getPointAt(1).addScaledVector(old.getTangentAt(1),.31)),'original_landing_trolley_extension');
 const rot=new T.Group();rot.name='supported rotating rail switch frame';rot.position.copy(pivot);rot.rotation.y=-Math.atan2(t.z,t.x);g.add(rot);const startQ=rot.quaternion.clone(),tableCurve=new T.LineCurve3(V(-.55,0,0),V(.55,0,0));rail(rot,new T.LineCurve3(V(-.535,0,0),V(.535,0,0)),'rotating_rail_switch');
 // Fixed bearing above rail, with off-path twin columns. Actual structural
 // loading and mechanical lock need engineering before production.
 const bearing=new T.Mesh(new T.CylinderGeometry(.68,.68,.12,48),iron);bearing.position.copy(pivot).add(V(0,railY+.23,0));g.add(bearing);bearing.name='fixed slew bearing support';
 const ring=new T.Mesh(new T.CylinderGeometry(.60,.60,.065,48),metal);ring.position.y=railY+.14;rot.add(ring);ring.name='rotating slew bearing flange';
 for(let [x,z] of [[7.379221719279517,22.22572770080719],[9.5,22.6]]){let B=V(x,0,z);let pad=box(g,B.clone().add(V(0,.04,0)),[.24,.08,.24],iron);pad.name='real ground verified turntable footing';beam(g,B.clone().add(V(0,.08,0)),B.clone().add(V(0,railY+.38,0)),.19);beam(g,B.clone().add(V(0,railY+.38,0)),pivot.clone().add(V(0,railY+.38,0)),.20);}
 for(let x of [-.32,.32]){let lock=box(rot,V(x,railY+.13,0),[.11,.08,.20],iron);lock.name='trolley mechanical lock seat candidate';}
 function set(progress){let q=Math.max(0,Math.min(1,progress));rot.quaternion.copy(startQ).multiply(new T.Quaternion().setFromAxisAngle(V(0,1,0),q*(Math.PI/2+Math.atan2(t.z,t.x))));rot.updateWorldMatrix(true,true);return q}
 function restore(){set(0);rot.removeFromParent();bearing.removeFromParent();for(let o of replaced)g.add(o);source.curve=old;delete source.branchEntryP}
 set(1);const B=rot.localToWorld(V(.55,0,0)),Q=rot.localToWorld(V(1.75,0,0)),branchStart=g.worldToLocal(B),branchEnd=g.worldToLocal(Q),branchCurve=new T.LineCurve3(branchStart,branchEnd);rail(g,branchCurve,'candidate_seaward_switch_exit');const supportEnd=branchStart.clone().addScaledVector(branchEnd.clone().sub(branchStart).normalize(),.50);beam(g,pivot.clone().add(V(0,5.38,0)),supportEnd.clone().add(V(0,5.38,0)),.20).name='fixed cantilever from turntable bearing to shore rail';beam(g,supportEnd.clone().add(V(0,5.38,0)),supportEnd.clone().add(V(0,5.1325,0)),.12).name='shore rail suspension connection';set(0);return {rot,route:complete,prefix,suffix,tableCurve,entry,pivot,exit,branchCurve,rails,set,restore};
}
return{install};
});
