// One walkable line through the actual doors. All coordinates in metres.
// The deer's bridge and the clock landing permit a turn, not a camera cut.
export function crossing({world,left,right,bridge}){
 const here=(x,z)=>world('garden',[x,.96,z]);
 const bend=Array.from({length:13},(_,i)=>{
  const a=i*Math.PI/24,r=3.11;
  return here(-r*Math.sin(a),-21+r*Math.cos(a));
 });
 const deer=Array.from({length:19},(_,i)=>{
  const a=i*Math.PI/18;
  return here(-7.9-.55*Math.sin(a),-21.55+.55*Math.cos(a))
 });
 const clock=Array.from({length:23},(_,i)=>{
  const a=i*Math.PI/22;
  return [24.34+1.14*Math.sin(a),0,1.14-1.14*Math.cos(a)]
 });
 const returnLeft=left.slice().reverse(),returnBridge=bridge.slice().reverse();
 return [[0,0,10.8],[0,0,6.4],[-1.29,0,4.55],...left.slice(1),
  ...bridge,...bend,here(-5,-21),...deer,here(-5,-21.91),
  ...bend.reverse(),...returnBridge,...returnLeft,...right,
  [19,0,0],...clock,[21.1,0,2.28],[19.41,0,1.71],[17,0,0],
  ...right.slice(1).reverse(),[1.6,0,4.34],[.51,0,4.49],[0,0,4.3],[0,0,3.8]]
}
// Blend in a glance from eye height. Keep the person's feet on the bridge.
// Return a point, not a direction, so the look is shared on the reverse run.
export function glance([x,y,z],inbound){
 const ease=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)};
 if(x< -26&&z>3.4)return [[-37.78,.54,7.84],ease((z-3.4)/3.64)];

 if(x< -12&&x> -27&&z<2.8&&inbound)return [[-32,5.05,0],ease((-12-x)/3.8)*ease((x+27)/3.4)];
 return null
}
// No quest state or timer is tied to these two scouting doors. The central
// gate uses a separate control and cannot be unlocked by entering either wing.
export const wings=['garden','museum'];
export const name={garden:'万象花园',museum:'遗失博物馆'};
export function gateAt([x,y,z]){
 if(Math.abs(y)>.21)return null;
 const d=Math.abs(x)-11;
 return d>=-4.2&&d<=6.3&&Math.abs(z)<3.5?(x<0?'garden':'museum'):null
}
export function clearOfGate([x,,z],key){
 const d=(key==='garden'?-x:x)-11;
 return d< -5||d>7||Math.abs(z)>4.5
}
export function occupied([x,,z]){
 const d=Math.abs(x)-11;
 return d>=-.7&&d<=2.7&&Math.abs(z)<2.7
}
export function caption(feet,open,want){
 const id=gateAt(feet);
 if(!id)return '';
 const isBack=Math.abs(feet[0])>11;
 const to=isBack?'回三门庭':name[id];
 return !want[id]?'推门 · '+to:open[id]<.997?'开门中 · '+to:Math.abs(feet[2])>1.38?'已开 · 靠近门心':'已开 · '+to
}
