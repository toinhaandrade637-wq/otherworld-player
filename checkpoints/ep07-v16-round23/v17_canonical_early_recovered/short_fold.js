'use strict';
module.exports=function(){
 let p0=[-2.85,1.8,7.82,0,Math.PI/2,-Math.PI/6],p1=[-2.75,1.8,8.15,0,Math.PI/2,0],p2=[-2.75,1.8,8.15,0,0,0],p3=[-2.75,-.60,8.15,0,0,0],p4=[-2.75,-.60,8.15,Math.PI,0,0],p5=[0,-.60,8.15,Math.PI,0,0],p6=[0,-1.62,8.15,Math.PI,0,0],p7=[0,-1.62,7.26,Math.PI,0,0],p8=[0,-2.45,7.26,Math.PI,0,0];
 let seg=[],total=0;
 function add(name,a,b,dt,r0=0,r1=0){seg.push({name,a,b,t0:total,dt,r0,r1});total+=dt;}
 function move(n,a,b){let d=Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]),r=Math.max(Math.abs(b[3]-a[3]),Math.abs(b[4]-a[4]),Math.abs(b[5]-a[5]));add(n,a,b,Math.max(.42,d/1.65,r/1.35));}
 add('legal_upper_observation',p0,p0,1,1,1);add('actual_shutter_close',p0,p0,.45,1,0);add('grip_and_release',p0,p0,.45);
 move('clear_input',p0,p1);move('fold_to_horizontal',p1,p2);move('lower_inside_sleeve',p2,p3);move('roll_in_opaque_sleeve',p3,p4);move('side_slide',p4,p5);move('clear_key_height',p5,p6);move('seat_lower_exit',p6,p7);move('seat_lower_lock',p7,p8);add('lower_lock',p8,p8,.45);
 function sample(time){let t=Math.min(total,Math.max(0,time)),s=seg.find(q=>t<=q.t0+q.dt)||seg.at(-1),u=Math.min(1,Math.max(0,(t-s.t0)/s.dt)),f=u*u*(3-2*u),lerp=(a,b)=>a+(b-a)*f;return {phase:s.name,p:s.a.map((a,i)=>lerp(a,s.b[i])),reveal:lerp(s.r0,s.r1)};}
 return {total,sample,seg};
};
