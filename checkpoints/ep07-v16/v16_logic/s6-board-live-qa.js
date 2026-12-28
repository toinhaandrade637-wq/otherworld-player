/* Evaluate in isolated ?qa=1 director page, after addInitScript(s6-board-qa-capture)
 * and real 5→6 carrier inspection at 905–907.9 BEFORE original selector.
 * Load s6-relay-deployment.js, s6-optical-relay.js, s6-board-director.js.
 * Synchronous QA captures and then disposes; no production integration.
 */
(function(){
 let E=window.ep07,T=window.THREE,F=window.__ep07QaActualCastFactory;if(!E||!T||!F||!window.EP07S6Deployment||!window.EP07S6Relay||!window.EP07S6BoardDirector||!window.EP07S6Ocular)throw Error('QA init capture must run before the actual main cast is created');
 if(new URLSearchParams(location.search).get('qa')!=='1'||E.sessionKind()!=='director')throw Error('isolated director only');
 let s=E.getDirectorState(),p=E.inspectionDirectorState();if(s.sender!=='ji'||s.station!==6||!s.docked||s.elapsed<905||s.elapsed>=908||p?.phase!=='finished'||!p?.carrier?.pigment||p.carrier.owner!==6)throw Error('actual original 905–908 unselected carrier evidence required');
 let ji=E.scene.getObjectByName('orig:ji');if(!ji||!F.native(ji))throw Error('actual installed original native actor missing');
 let ship=E.ship,desks=ship.children.filter(o=>o.name==='EP07_DarkBox_ActualDesk').sort((a,b)=>b.scale.y-a.scale.y),desk=desks[0],wall=desk?.getObjectByName('actual_open_observation_slits'),slit=wall?.getObjectByName('observation_window_1'),curtain=slit?.getObjectByName('roll_down_curtain');if(!curtain||curtain.scale.y>.1)throw Error('actual upper original shutter closed');
 let opticalZoom='wide';let priorPause=E.pauseRender,prior=E.renderer.getRenderTarget(),rt=null,dep=null,relay=null,board=null,token=String(performance.now()),g=E.game,visit=s.visit,elapsed=s.elapsed,nav=EP07FreeShipNav.create(T,E.shipObj,'A',{darkboxes:desks.map(group=>({group}))});
 const read=()=>{let s=E.getDirectorState(),p=E.inspectionDirectorState(),a=E.sessionKind()==='director'?g.actorState('original'):null;return {scope:E.sessionKind(),formal:E.sessionKind()!=='director',walking:!!(E.walk?.active||E.islandWalk?.active),playing:!document.getElementById('play')?.textContent.includes('▶'),station:s?.station,docked:!!s?.docked,visit:s?.visit,elapsed:s?.elapsed,originalSender:s?.sender,originalLayer:g.senderWindowLayer('original',6,s?.visit),windowAvailable:!!a&&!a.selectedRoute&&!a.lockRemaining&&!a.attemptUsed&&!a.pending&&!a.sealed&&curtain.scale.y<.1,carrierFinished:p?.phase==='finished',carrierOwner:p?.carrier?.owner,pigment:p?.carrier?.pigment,sessionToken:token}};
 function readRT(r){let w=r.width,h=r.height,arr=new Uint8Array(w*h*4);E.renderer.readRenderTargetPixels(r,0,0,w,h,arr);let c=document.createElement('canvas');c.width=w;c.height=h;let cx=c.getContext('2d'),im=cx.createImageData(w,h);for(let y=0;y<h;y++)im.data.set(arr.subarray((h-y-1)*w*4,(h-y)*w*4),y*w*4);cx.putImageData(im,0,0);return c.toDataURL('image/png')}
 function capture(eye,target,fov=40){let c=new T.PerspectiveCamera(fov,1.6,.02,250);c.position.copy(eye);c.lookAt(target);c.updateMatrixWorld(true);E.renderer.setRenderTarget(rt);E.renderer.clear();E.renderer.render(E.scene,c);return readRT(rt)}
 try{
 E.pauseRender=true;dep=EP07S6Deployment.create(T,ship,ship.getObjectByName('hull.curved_plates_1'));
 relay=EP07S6Relay.create(T,{ship,darkbox:{parts:{wall}},renderer:E.renderer,scene:E.scene,deployment:dep,ocularFactory:window.EP07S6Ocular,readContext:()=>{let q=read();return {...q,opticalZoom,originalSender:q.originalSender==='ji',originalSeat:board?.rtAuthorized()===true,windowOpen:curtain.scale.y<.1,observationAuthorized:board?.rtAuthorized()===true,viewSessionToken:q.sessionToken,windowVisitToken:q.station+'/'+q.visit+'/'+q.elapsed}}});
 board=EP07S6BoardDirector.create(T,{ship,darkbox:{parts:{wall}},castFactory:F,ji,readContext:read,relay,deployment:dep,legalFoot:p=>nav.legalLocal(p.x,p.z).ok});
 rt=new T.WebGLRenderTarget(960,600);
 const V=(...a)=>new T.Vector3(...a);
 if(!board.begin())throw Error('real stage/foot/shutter denies opening');
 for(let i=0;i<80&&board.inspect().phase==='opening';i++)board.tick(.025);
 let held=board.inspect();if(held.phase!=='deploying')throw Error('actual native hand failed contact '+JSON.stringify(held));
 const handPNG=capture(ship.localToWorld(V(-1.6,2.92,4.65)),ship.localToWorld(V(-2.63,2.325,6.2)),42);
 for(let i=0;i<100&&board.inspect().phase==='deploying';i++)board.tick(.025);
 let opened=board.inspect();if(opened.phase!=='viewing'||!relay.screen.visible)throw Error('actual deployed RT denied '+JSON.stringify(opened));
 const wide=readRT(relay.rt);
 const actualEye=ship.localToWorld(V(-2.5,2.91,5.28)),actualOcular=slit.localToWorld(V(0,0,.12));const closePNG=capture(actualEye,actualOcular,65);opticalZoom='detail';board.tick(.025);const zoomRT=readRT(relay.rt),zoomEyePNG=capture(actualEye,actualOcular,30);
 const exteriorPNG=capture(ship.localToWorld(V(-6.8,-3.8,10.9)),ship.localToWorld(V(-3,-.3,6.8)),50);
 board.release();for(let i=0;i<120&&board.inspect().phase!=='idle';i++)board.tick(.025);
 let closed=board.inspect();if(closed.phase!=='idle'||relay.screen.visible||closed.deploy!==0)throw Error('return to stowed state failed');
 return{qaOnly:true,actualNativeIdentity:ji.name,elapsed,visit,opened,closed,wide,closePNG,handPNG,exteriorPNG,zoomRT,zoomEyePNG,warning:'Candidate only. Real actor hand contact and current window timestamp; not formal movement, load/pressure-proof or finished movie. No game actions issued.'};
 }finally{board?.dispose();relay?.dispose();dep?.dispose();rt?.dispose();E.renderer.setRenderTarget(prior);E.pauseRender=priorPause;}
})();
