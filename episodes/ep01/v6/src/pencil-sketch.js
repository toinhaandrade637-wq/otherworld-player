/* Native director-only, real 10.5mm pencil + 12x10mm route scrap.
 * No timeline credit, contact/scoring override, or private script text.
 * Pencil grip is its local origin; actual tip is +Z 5.25mm. */
(function(root){
 'use strict';
 const PAPER_TOP=.00018,TIP=.00525,W=.012,H=.010;
 // A small route turn diagram, not a map of the whole apartment.
 const MARK=[[-.004,-.0025],[-.001,.0025],[.0015,-.001],[.004,.0025]];
 function point(u,marks=MARK){let k=Math.max(0,Math.min(1,u))*(marks.length-1),i=Math.min(marks.length-2,Math.floor(k)),v=k-i;return marks[i].map((a,j)=>a+(marks[i+1][j]-a)*v)}
 function mark(p,u,marks=MARK){let [x,z]=point(u,marks);return[p[0]+x,p[1]+PAPER_TOP,p[2]+z]}
 function create(T,stage){
  const group=new T.Group();group.name='A15_native_route_drawing_props';stage.add(group);
  const pencil=new T.Group();pencil.name='Lin_route_pencil_real_10p5mm';group.add(pencil);
  const m=(name,color,roughness,metalness=0)=>new T.MeshStandardMaterial({name,color,roughness,metalness,envMapIntensity:.18});
  const lacquer=m('worn_muted_ochre_pencil_lacquer',0x9c7440,.73),wood=m('sharpened_pencil_raw_wood',0xbda179,.95),lead=m('graphite_rod',0x414141,.65,.05),back=m('pencil_unfinished_endgrain',0xb49b76,.98);
  function part(name,r0,r1,z0,z1,material,sides=6){let mesh=new T.Mesh(new T.CylinderGeometry(r1,r0,z1-z0,sides,1,false),material);mesh.name=name;mesh.rotation.x=Math.PI/2;mesh.position.z=(z0+z1)/2;mesh.castShadow=mesh.receiveShadow=true;pencil.add(mesh);return mesh}
  part('pencil_hex_six_flats',.00063,.00063,-TIP,.00304,[lacquer,wood,back]);
  part('pencil_exposed_wood_point',.00063,.000115,.00304,.00492,[wood,wood,wood]);
  part('pencil_graphite_writing_tip',.000115,.000022,.00492,TIP,lead,12);
  // A tiny exposed graphite dot in the worn cut back, inset in the wood.
  part('pencil_cut_end_graphite_core',.00012,.00012,-TIP+.000002,-TIP+.000025,lead,12);
  const paper=new T.Group();paper.name='Lin_route_sketch_thin_cut_paper';group.add(paper);
  const C=256,canvas=document.createElement('canvas');canvas.width=canvas.height=C;let ctx=canvas.getContext('2d'),im=ctx.createImageData(C,C),seed=7141;const rand=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
  for(let y=0;y<C;y++)for(let x=0;x<C;x++){let n=rand()-.5,f=Math.sin(x*.16+y*.07)*.9+(rand()-.5)*2,idx=(y*C+x)*4;im.data.set([219+n*8+f,212+n*8+f,193+n*7+f,255],idx)}
  const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8;
  const paperMat=new T.MeshStandardMaterial({name:'offwhite_uncoated_sketch_paper',map:tex,color:0xffffff,roughness:.98,metalness:0,envMapIntensity:.1}),sideMat=m('paper_cut_fibre_edge',0xc5bca2,.99);
  // Thin actual paper sheet; UV maps exactly to the physical mark() path.
  const slab=new T.Mesh(new T.BoxGeometry(W,PAPER_TOP,H),[sideMat,sideMat,paperMat,sideMat,sideMat,sideMat]);slab.position.y=PAPER_TOP*.5;slab.name='pencil_sketch_actual_paper_surface';paper.add(slab);slab.castShadow=slab.receiveShadow=true;
  const coord=p=>[C*(.5+p[0]/W),C*(.5+p[1]/H)];
  let prev=-1,previousMarks='';
  function draw(u,marks=MARK){const q=Math.max(0,Math.min(512,Math.round(u*512))),mk=JSON.stringify(marks);if(q===prev&&mk===previousMarks)return;prev=q;previousMarks=mk;ctx.putImageData(im,0,0);
   if(q){let n=q/512*(marks.length-1);ctx.strokeStyle='rgba(58,55,48,0.87)';ctx.lineWidth=2.0;ctx.lineCap='round';ctx.lineJoin='round';ctx.beginPath();ctx.moveTo(...coord(marks[0]));for(let i=0;i<marks.length-1;i++){let k=Math.max(0,Math.min(1,n-i));ctx.lineTo(...coord(marks[i].map((a,j)=>a+(marks[i+1][j]-a)*k)));if(k<1)break;}ctx.stroke();}
   tex.needsUpdate=true;
  }
  function render(q){const s=q.directorPencil;group.visible=!!s?.visible; if(!group.visible)return;
   const a=s.paper||[.952,.006,1.637];paper.position.set(...a);paper.visible=s.paperVisible!==false;draw(s.progress||0,s.marks||MARK);
   pencil.visible=s.pencilVisible!==false&&Array.isArray(s.p)&&Array.isArray(s.dir);if(pencil.visible){pencil.position.set(...s.p);let d=new T.Vector3(...s.dir);if(d.lengthSq()>1e-9)pencil.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),d.normalize());}
  }
  group.visible=false;return{group,pencil,paper,render,tipWorld:()=>pencil.localToWorld(new T.Vector3(0,0,TIP)),gripWorld:()=>pencil.getWorldPosition(new T.Vector3())};
 }
 root.EP01PencilSketch={create,mark,point,TIP,PAPER_TOP,W,H};
})(globalThis);
