'use strict';
module.exports=function(){
 const A0=[-2.85,1.8,7.82,0,Math.PI/2,-Math.PI/6],B0=[0,-2.45,7.26,Math.PI,0,0],P=[-3.85,-.60,8.15,Math.PI*1.5,0,0],turn=[-2.75,-.60,8.15,Math.PI*1.5,0,0];let rows=[],t=0,poses={A:A0,B:B0},gate=0;
 function seg(name,face,p,dt=null,g1=gate){let a=poses[face],b=p??a,d=Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]),r=Math.max(Math.abs(b[3]-a[3]),Math.abs(b[4]-a[4]),Math.abs(b[5]-a[5]));let time=dt??Math.max(.42,d/1.65,r/1.35);rows.push({name,face,a,b,t0:t,dt:time,fixed:poses[face==='A'?'B':'A'].slice(),g0:gate,g1});t+=time;poses[face]=b;gate=g1;}
 seg('B_lower_up','B',[0,-1.62,7.26,Math.PI,0,0]);seg('B_lower_clear','B',[0,-1.62,8.15,Math.PI,0,0]);seg('B_cross_center','B',[0,-.60,8.15,Math.PI,0,0]);seg('B_left_chamber','B',[-2.75,-.60,8.15,Math.PI,0,0]);seg('B_rotate_vertical','B',turn);seg('B_enter_storage','B',P);
 for(let s of require('./short_fold')().seg)seg('A_'+s.name,'A',s.b,s.dt);
 seg('B_exit_storage','B',turn);seg('B_rotate_upper','B',[-2.75,-.60,8.15,Math.PI*2,0,0]);seg('B_cross_to_upper_exit','B',[0,-.60,8.15,Math.PI*2,0,0]);seg('upper_hatch_open','B',null,.6,1);seg('B_raise_upper','B',[0,1.25,8.15,Math.PI*2,0,0]);seg('B_seat_upper','B',[0,1.25,7.26,Math.PI*2,0,0]);seg('upper_hatch_close','B',null,.6,0);
 const total=t;function sample(x){x=Math.max(0,Math.min(total,x));let s=rows.find(q=>x<=q.t0+q.dt)||rows.at(-1),u=Math.max(0,Math.min(1,(x-s.t0)/s.dt));u=u*u*(3-2*u);return{[s.face]:s.a.map((a,i)=>a+(s.b[i]-a)*u),[s.face==='A'?'B':'A']:s.fixed,gate:s.g0+(s.g1-s.g0)*u,phase:s.name,time:x};}return{total,rows,sample};
};
