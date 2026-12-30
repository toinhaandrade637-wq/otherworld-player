// The historic scene=11 URL is a camera selection on the actual station.
// Keep the same mesh graph, sun, bounce field, time, colliders and cast as
// scene=0. An exterior inspection camera can never become a walking start.
function pavilion08(){
 if(roomID!=='station'||!layout.terminal)throw Error('Station must be built before choosing exterior lenses');
 const views=layout.shots;
 layout.shots=[13,14,0,16].map(index=>views[index].slice());
 layout.flyOnly=true
}
