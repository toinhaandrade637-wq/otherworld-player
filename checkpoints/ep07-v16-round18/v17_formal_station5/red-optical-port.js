'use strict';
// Actual laminated inspection-light insert in new *fixed* jetty. No deleting
// opaque object at runtime. Only a bounded physical opening, with independent
// load-bearing glass and steel reveals. Structural certification separate.
module.exports=function(T,pier,{cx=-3.45,cz=9.00,w=.68,d=.68}={}){
 const V=(...a)=>new T.Vector3(...a),g=pier.g,l=[cx-w/2,-2.46,cz-d/2],h=[cx+w/2,-2.24,cz+d/2],cut=require('./cut_box'),cuts=[];
 g.updateWorldMatrix(true,true);for(let o of g.children.slice()){if(!o.isMesh||o!==pier.deck&&!/deck_antiskid/.test(o.name))continue;let n=cut(T,o,g,l,h);if(n)cuts.push([o.uuid,o.name,n]);}
 let root=new T.Group();root.name='fixed_pier_actual_optical_laminated_deck_port';g.add(root);
 const glass=new T.MeshPhysicalMaterial({name:'load-bearing laminated inspection optical glass prototype',color:0xe2efed,roughness:.09,metalness:0,transmission:.82,transparent:true,opacity:.22,ior:1.52,thickness:.16,depthWrite:false,side:T.DoubleSide}),steel=new T.MeshStandardMaterial({color:0x55656a,roughness:.7,metalness:.7});
 function box(n,size,p,mat){let o=new T.Mesh(new T.BoxGeometry(...size),mat);o.name=n;o.position.copy(V(...p));root.add(o);return o;}
 const edge=.045,window=box('physical_laminated_window_load_bearing_glass',[w-2*edge,.18,d-2*edge],[cx,-2.36,cz],glass);
 for(let sy of [-1,1]){box('steel_reveal_longitudinal',[.045,.21,d],[cx+sy*(w/2-.0225),-2.355,cz],steel);box('steel_reveal_transverse',[w-.09,.21,.045],[cx,-2.355,cz+sy*(d/2-.0225)],steel);}
 root.updateWorldMatrix(true,true);return {root,window,cuts,clear:{x0:cx-w/2+edge,x1:cx+w/2-edge,z0:cz-d/2+edge,z1:cz+d/2-edge,y0:-2.45,y1:-2.27},scope:'actual visible pane and aperture; glazed load engineering and all real medium propagation remain separate'};
};
