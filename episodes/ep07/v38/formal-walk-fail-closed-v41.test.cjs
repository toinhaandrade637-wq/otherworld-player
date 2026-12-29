'use strict';
const assert=require('node:assert/strict'),{PhysicalAdapter}=require('./src/walk.js');
let forbidden=0;
const game=new Proxy({}, {get:(_,k)=>()=>{forbidden++;throw Error('legacy game mutation in formal mode: '+String(k));}});
const nav={actors:new Map(),clearHolds(){}};
const p=new PhysicalAdapter(nav,{isFormal:()=>true,game,getState:()=>({station:2,visit:1,docked:true})});
for(const k of ['choose','record','begin','board'])assert.equal(p[k]({}).code,'formal_native_session_unconnected');
assert.equal(p.update(1),null);assert.equal(p.updateWindow(1),null);
p.resetAll();assert.equal(forbidden,0);console.log('PASS legacy fake formal path cannot choose/record/push/board or tick');
