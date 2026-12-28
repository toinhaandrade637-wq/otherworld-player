/* V8 three-quarter harbour cameras: replace existing hero views only.
   Dock/human/detail/game paths, keys, actual camera coordinates unchanged.
   Local positive-gravity metre frame. Main's existing flip() applied once. */
(function(){
'use strict';
const C=[
 // Fishing: oblique wooden harbour frontage with mountain behind.
 {eye:[-68,24,-91],target:[5,3.5,49],fov:45},
 // Chalk village: lower, cleaner lateral arrangement, five houses depth.
 {eye:[-49,20,-82],target:[-8,2.4,44],fov:45},
 // Nets: opposite bank angle, net-yard side and quay length visible.
 {eye:[65,26,-91],target:[3,3.2,50],fov:45},
 // Gear harbour: long, low oblique approach through flanking structures.
 {eye:[-76,24,-98],target:[-13,4.6,53],fov:45},
 // Red plaque / paired stairs: favour the right-hand terrace approach.
 {eye:[63,25,-93],target:[-6,4.3,52],fov:45},
 // L-shaped rail port: oblique view along the support-row perspective.
 {eye:[-75,25,-91],target:[-12,4.0,50],fov:46}
];
window.EP07HeroCamera={get(station){const x=C[station-1];return x?{eye:[...x.eye],target:[...x.target],fov:x.fov}:null}};
})();
