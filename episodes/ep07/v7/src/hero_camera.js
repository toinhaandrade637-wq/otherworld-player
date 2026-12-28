/* V7 cinematic hero candidates: replace existing hero views only.
   Dock/human/detail/game paths, keys, actual camera coordinates unchanged.
   Local positive-gravity metre frame. Main's existing flip() applied once. */
(function(){
'use strict';
const C=[
 // Fishing: oblique wooden harbour frontage with mountain behind.
 {eye:[-54,4.4,-105],target:[5,3.5,49],fov:40},
 // Chalk village: lower, cleaner lateral arrangement, five houses depth.
 {eye:[-25,4.0,-91],target:[-8,2.4,44],fov:40},
 // Nets: opposite bank angle, net-yard side and quay length visible.
 {eye:[57,4.8,-109],target:[3,3.2,50],fov:40},
 // Gear harbour: long, low oblique approach through flanking structures.
 {eye:[-68,6.0,-114],target:[-13,4.6,53],fov:40},
 // Red plaque / paired stairs: favour the right-hand terrace approach.
 {eye:[36,4.3,-108],target:[-6,4.3,52],fov:40},
 // L-shaped rail port: oblique view along the support-row perspective.
 {eye:[-69,5.5,-111],target:[-12,4.0,50],fov:42}
];
window.EP07HeroCamera={get(station){const x=C[station-1];return x?{eye:[...x.eye],target:[...x.target],fov:x.fov}:null}};
})();
