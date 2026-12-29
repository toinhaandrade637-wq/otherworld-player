process.chdir(__dirname);
require(process.cwd()+'/src/actor-route-motion.js');require(process.cwd()+'/src/receiver-route-data-v40.js');const R=require(process.cwd()+'/src/receiver-route-v40.js');const D=EP07ReceiverRouteData,assert=require('node:assert/strict');
const plans=[[1,1,'A','Mirror'],[1,1,'B','Original'],[1,2,'A','Mirror'],[1,2,'B','Original'],[2,1,'A','Original'],[2,1,'B','Mirror'],[3,1,'A','Mirror'],[3,1,'B','Original'],[4,1,'A','Original'],[4,1,'B','Mirror'],[4,2,'A','Original'],[4,2,'B','Mirror'],[5,1,'A','Mirror'],[5,1,'B','Original']];
const result=[];
for(const [station,visit,face,circuit] of plans){
 const key=station+'-'+face+'-'+circuit,y=face==='A'?1.258:-2.458,stage=[1.96,y,8.05],grip=[circuit==='Mirror'?.45:-.45,y,7.55],short=[1,5].includes(station),wet=station===2&&face==='A'?D[key+':wet'].at(-1):null,sidestep=station===4&&(visit===1?face==='A':face==='B'),native=D[key+':native-grip47'].at(-1);
 let old=null,maxStep=0,maxYaw=0,worstYaw=null,rows=0,errors=[],phase=[];
 for(let i=0;i<=1800;i++){let u=i/60,q=R.sample({station,face,visit,u,stage,grip,wet,circuit,sidestep,short});if(!q?.ok){errors.push({u,code:q?.code});continue;}
  if(old){const step=Math.hypot(...q.position.map((v,k)=>v-old.position[k])),yaw=Math.abs(Math.atan2(Math.sin(q.yaw-old.yaw),Math.cos(q.yaw-old.yaw)))*180/Math.PI;maxStep=Math.max(maxStep,step);if(yaw>maxYaw){maxYaw=yaw;worstYaw=u;}}
  if([4.25,6.45,7.1,8,9.3,10.5,11.22,13.4,17.2,18.75,20,22.8,23.3,24.05,24.5,26.05,26.14,28.85].some(x=>Math.abs(x-u)<.00001))phase.push({u,point:q.position,yaw:q.yaw});old=q;rows++;
 }
 const at=R.sample({station,face,visit,u:20.5,stage,grip,wet,circuit,sidestep,short}),endErr=Math.hypot(...at.position.map((v,k)=>v-native[k])),r={key,visit,rows,maxStep,maxYaw,worstYaw,endErr,errors,phase};result.push(r);console.log(JSON.stringify(r));
}
console.log('DETAIL',JSON.stringify({cases:result.length,total:result.reduce((a,b)=>a+b.rows,0),maxStep:Math.max(...result.map(x=>x.maxStep)),maxYaw:Math.max(...result.map(x=>x.maxYaw)),bad:result.filter(x=>x.errors.length||x.endErr>.002||x.maxStep>.06),worst:result.reduce((a,b)=>a.maxYaw>b.maxYaw?a:b)}));process.exit(result.some(x=>x.errors.length||x.endErr>.002||x.maxStep>.06)?1:0);
