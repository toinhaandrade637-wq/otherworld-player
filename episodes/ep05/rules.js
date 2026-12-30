// Separate playable turn logic. Cameras and rehearsal cuts cannot award a test.
function Trial05(){
 let k=0,elapsed=0,mask=0,completed=-1,running=false,result='',owner=0,pass=0,empty=0,loaded=0,load=false,peak=[0,0,0],proof=[],socket=false,started=false,repair=false;
 function status(){return {k,elapsed,mask,completed,running,result,owner,pass,empty,loaded,load,peak:[...peak],proof:[...proof],socket,started,repair}}
 function take(i){if(k!==2||running||result||![0,1,2].includes(i)||mask&(1<<i))return false;mask|=1<<i;return true}
 function start(){
  if(result||running||k>22||k===2&&mask!==7||k===6&&empty!==7||k===8&&(empty!==7||loaded!==7)||k===11&&!repair||k===13&&owner!==2||k===15&&owner!==4||k===18&&pass!==2||k===20&&!load||k===22&&!socket)return false;
  running=true;return true
 }
 function tick(dt){
  if(!Number.isFinite(dt)||dt<0||result||!started)return;
  elapsed=Math.min(1800,elapsed+dt);
  if(elapsed>=1800){result='超时 · 运行灯未亮';running=false}
 }
 function inspect(stage){
  let s=stage.state;if(result||!running||s.k!==k)return false;
  if(k===4||k===6)for(let i=0;i<3;i++){
   const car=stage.vehicles.cars[i];
   if(car.visible&&Math.abs(car.position.x-(-84+i*9))<1.65&&car.userData.load.visible===(k===6)){
    peak[i]=Math.max(peak[i],car.position.z);
    if(peak[i]>62){if(k===4)empty|=1<<i;else if(s.brakeTest||s.f>.95)loaded|=1<<i}
   }
  }
  if(s.f<1)return true;
  if(k===4&&empty!==7||k===6&&loaded!==7)return false;
  if(k===9&&(!(s.routeD[0]>=stage.road.air+7)||s.opening<.99))return false;
  if(k===10)repair=true;
  if(k===12||k===14){
   let i=k===12?0:1,d=s.routeD[i],x=stage.road.exchanges[i];
   if(!(d>=x&&d<=x+2&&Math.abs(s.routeD[i+1]-x)<2&&s.handDistance!=null&&s.handDistance<.295&&s.holder===(i?4:2)))return false;
   owner=s.holder;pass++;
  }
  if(k===16&&!(s.routeD[2]>stage.road.exchanges[2]&&pass===2))return false;
  if(k===17&&stage.vehicles.cars.some(c=>Math.abs(c.position.x-20)>3.3||Math.abs(c.position.z+66)>.24))return false;
  if(k===19){if(!stage.vehicles.combo.visible||stage.vehicles.core.position.distanceTo(stage.vehicles.combo.localToWorld(V(0,.65,0)))>.035)return false;load=true}
  if(k===21){if(!s.socket||s.lock<.999)return false;socket=true}
  if(k===22){
   if(s.lamp&&socket&&elapsed<1800&&Math.abs(s.shaft)>1)result='主轴运转 · 挑战成功';
   else if(!s.lamp&&elapsed>=1800)result='超时 · 运行灯未亮';
   else return false
  }
  proof.push([k,+elapsed.toFixed(2)]);running=false;completed=k;if(k===0)started=true;
  if(k===4)peak.fill(0);if(k<22)k++;return true
 }
 return {start,inspect,take,status,tick}
}
