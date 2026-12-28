'use strict';
// Explicit pre-game phase. Only physical staging before the actual game
// starts; no scoring calls allowed, no later pause/fake time extension.
// Shared 60Hz simulation step counts prep and independent 10s countdown.
module.exports=function preflightClock(game){
 const initial=JSON.stringify(game.checkpoint());let phase='prepare',prepElapsed=0,countdownElapsed=0;
 function assertUntouched(){if(JSON.stringify(game.checkpoint())!==initial)throw Error('formal game state changed during preflight');}
 function advance(dt){if(!(dt>0&&dt<=1/60+.000001))throw RangeError('preflight fixed clock step');
  if(phase==='prepare'){assertUntouched();prepElapsed+=dt;return;}
  if(phase==='countdown'){assertUntouched();countdownElapsed+=dt;if(countdownElapsed>=10-1e-8){countdownElapsed=10;phase='formal';assertUntouched();}return;}
  game.advance(dt);
 }
 function beginCountdown(verify){if(phase!=='prepare'||typeof verify!=='function'||!verify())return false;assertUntouched();phase='countdown';return true;}
 function canScore(){return phase==='formal';}
 return{advance,beginCountdown,permitsMotion:()=>phase!=='countdown',canScore,now:()=>phase==='prepare'?prepElapsed:phase==='countdown'?prepElapsed+countdownElapsed:game.elapsed,inspect:()=>({phase,prepElapsed,countdownElapsed,formalElapsed:game.elapsed,canScore:canScore()})};
};
