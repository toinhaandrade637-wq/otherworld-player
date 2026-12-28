const fs=require('fs'),vm=require('vm'),A=require('assert/strict'),T=require('./three.min.js');global.window=global;global.THREE=T;require('./scan_rocks.js');global.EP07CargoDemo=require('./cargo-demo.js');
const load=f=>{vm.runInThisContext(fs.readFileSync(f,'utf8'),{filename:f});return buildIsland;};
const before=load('../v17_structure_integrated/islands.js'),after=load('islands.js');
function datum(f,side){let obj=f({THREE:T},3,side),m;obj.group.traverse(o=>{if(o.name==='V2 continuous coastal bedrock')m=o});A.ok(m);return {m,obj};}
for(let side of ['A','B']){let b=datum(before,side),a=datum(after,side);
 const p=b.m.geometry.attributes.position,q=a.m.geometry.attributes.position;A.equal(p.count,q.count);A.deepEqual(b.m.geometry.index.array,a.m.geometry.index.array);
 let n=0,low=0,max=0,mind=0,maxd=0;for(let i=0;i<p.count;i++){A.equal(p.getX(i),q.getX(i));A.equal(p.getZ(i),q.getZ(i));let d=q.getY(i)-p.getY(i);if(d!==0){n++;if(p.getZ(i)<=75)low++;mind=Math.min(mind,d);maxd=Math.max(maxd,d)}max=Math.max(max,Math.abs(d));}
 A.equal(low,0);if(side==='B')A.equal(n,0);else A.ok(n>0);
 A.equal(JSON.stringify(b.obj.anchors),JSON.stringify(a.obj.anchors));console.log(side,'vertices',p.count,'changed',n,'low changes',low,'high elevation delta range',mind,maxd,'anchors exact');
 // Actual triangle raycasts of connected ridge high-cap longitudinal elevation.
 let vals=[];for(let f of [b,a]){f.obj.group.updateMatrixWorld(true);let rows=[];for(let x=-45;x<=45;x+=3){let y=0,zBest=0;for(let z=80;z<136;z+=1){let ray=new T.Raycaster(new T.Vector3(x,100,z),new T.Vector3(0,-1,0));let h=ray.intersectObject(f.m);if(h[0]&&h[0].point.y>y){y=h[0].point.y;zBest=z;}}rows.push([x,+y.toFixed(2),zBest]);}vals.push(rows);}
 console.log('before crown x,y,z',JSON.stringify(vals[0]));console.log('candidate crown x,y,z',JSON.stringify(vals[1]));
}
