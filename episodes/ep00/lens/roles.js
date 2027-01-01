// Shared mounting contract for the three-domain shot and the table inserts.
// +Y up, +Z toward the table, metres. The local origin stays on the floor.
// A replacement factory returns a new, posed THREE.Object3D with its materials intact.
// A seated hip uses the seat centre, palms rest at Y=0.765. The reader stands.
import {makeStandIn,names,seatDepths,seatCenters,eyesAt} from './cast.js?v=r18';
export {seatDepths,seatCenters,eyesAt,names};
const actors=[
 ['lin-xu','seated'],['zhou-zhizhi','seated'],['cheng-xi','seated'],
 ['chen-mo','seated'],['a-ye','seated'],['ji-heng','seated'],['xu','standing']
];
export const roles=actors.map(([id,pose],index)=>Object.freeze({
 id,name:names[index],pose,index,tableHeight:.765,seatHeight:pose==='seated'?.45:null,
 edgeDistance:seatDepths[index],eyeAnchor:eyesAt[index],...(index===6?{gender:'female'}:{})
}));
// Add approved character factories here. Missing entries use the CC0 blocking mesh.
const models=new Map();
export function makeSeated(T,index){
 const slot=roles[index],factory=models.get(slot.id);
 const body=factory?factory(T,slot):makeStandIn(T,index);
 body.userData.roleId=slot.id;
 body.userData.seat=index;
 body.userData.placeholder=!factory;
 return body;
}
