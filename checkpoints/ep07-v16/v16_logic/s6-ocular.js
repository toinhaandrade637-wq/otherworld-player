/* Front-facing optical output candidate for the unchanged upper observation slit.
 * Rear emitter is behind the existing pane; front image represents a sealed
 * optical relay image plane. No score, target ID, route or marker metadata.
 * Physically positioned screen solves standing-eye occlusion discovered in V16.
 * The support and internal prism/light transfer are candidates, not proven.
 */
(function(root,factory){const api=factory();if(typeof module!=='undefined')module.exports=api;else root.EP07S6Ocular=api;})(globalThis,function(){'use strict';
function install(T,slit,texture){
 const g=new T.Group();g.name='candidate optical ocular within original window assembly';slit.add(g);
 const metal=new T.MeshStandardMaterial({color:0x2e3e42,metalness:.65,roughness:.52}),black=new T.MeshStandardMaterial({color:0x111a1c,roughness:.88});
 const mat=new T.MeshBasicMaterial({map:texture,color:0xffffff,toneMapped:false});
 const front=new T.Group();front.position.set(0,0,.12);front.rotation.x=-Math.PI/6;g.add(front);
 const image=new T.Mesh(new T.PlaneGeometry(.136,.085),mat);image.name='live scene optical output plane';front.add(image);image.visible=false;
 function box(parent,size,p,m=metal){let o=new T.Mesh(new T.BoxGeometry(...size),m);o.position.set(...p);parent.add(o);return o}
 // Back is fully opaque, frame not larger than surrounding existing assembly.
 box(front,[.15,.099,.012],[0,0,-.012],black);
 for(let x of [-.072,.072])box(front,[.008,.099,.006],[x,0,-.003]);
 for(let y of [-.0465,.0465])box(front,[.136,.008,.006],[0,y,-.003]);
 // Pair of cantilever brackets below the upper curtain's swept lower edge.
 // Lower mounts contact the existing central lintel, not a fake floating support.
 for(let x of [-.058,.058]){box(g,[.028,.030,.013],[x,-.105,.007]);box(g,[.018,.014,.116],[x,-.105,.069]);box(g,[.018,.061,.013],[x,-.0745,.127]);}
 function blank(){image.visible=false;mat.map=texture;}
 function show(v){image.visible=v===true}
 function dispose(){blank();g.removeFromParent();g.traverse(o=>o.geometry?.dispose());metal.dispose();black.dispose();mat.dispose()}
 return {g,front,image,show,blank,dispose};
}
return{install};
});
