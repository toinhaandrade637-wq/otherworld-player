/* Actual existing gangway cameras. World points originate at the real ship plate
   or actual shore landing; local lane transform handles the 4B oblique bridge.
   Pure camera proposal, no rule/door/actor/scene mutations. */
(function(G){'use strict';
G.EP07PassengerCamera={create(T,{shipObj,mechanism,face='A',view='towardShore'}={}){
 const p=mechanism?.passenger,lane=p?.[face==='B'?'lower':'upper'],ship=shipObj?.group;
 if(!p?.active?.()||!shipObj?.anchors?.passengerGateOpen||!lane?.group||!ship)return {ok:false,reason:'实际人行接驳尚未展开'};
 ship.updateWorldMatrix(true,true);lane.group.updateWorldMatrix(true,true);
 const s=face==='B'?-1:1,base=face==='B'?-2.45:1.25;
 const S=(x,y,z)=>ship.localToWorld(new T.Vector3(x,y,z));const L=(x,y,z)=>lane.group.localToWorld(new T.Vector3(x,y,z));
 const towardShip=view==='towardShip';
 const foot=towardShip?L(0,.012,20.72):S(3.85,base,5.40),eye=foot.clone().add(new T.Vector3(0,s*1.66,0));
 const target=towardShip?S(3.85,base+s*1.30,5.80):L(0,1.30,19.60);
 return {ok:true,face,view:towardShip?'towardShip':'towardShore',kind:towardShip?'island':'ship',eye:eye.toArray(),target:target.toArray(),foot:foot.toArray(),up:s,fov:53};
}};
})(typeof window!=='undefined'?window:globalThis);
