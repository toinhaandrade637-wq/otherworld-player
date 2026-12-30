const assert=require('node:assert/strict'),fs=require('node:fs');
const [,,base,opt,def,occBase,occOpt]=process.argv;assert(base&&opt);const load=f=>JSON.parse(fs.readFileSync(f));
const a=load(base),b=load(opt);assert.deepEqual(a.counts,b.counts);assert.deepEqual(a.textureKeys,b.textureKeys);assert.equal(a.fingerprints.objects,b.fingerprints.objects);assert.equal(a.detailRows.length,b.detailRows.length);
const differences={};for(const k of ['transform','geo','mat'])differences[k]=a.detailRows.filter((x,i)=>x[k]!==b.detailRows[i][k]).map(x=>({index:x.index,name:x.name}));
assert.equal(differences.transform.length,0);assert.equal(differences.geo.length,7);assert(differences.geo.every(x=>x.name==='sofaSeatStitchedPerimeter'));assert.deepEqual(differences.mat.map(x=>x.name).sort(),['DirectorSteppedMetallisedWrapperTop','deskStoneSlab']);
assert.deepEqual(a.occupancy.find(x=>x.mode==='micro'),b.occupancy.find(x=>x.mode==='micro'));
const out={counts:a.counts,differences,occupancy:{baseline:a.occupancy,candidate:b.occupancy}};
if(def){const c=load(def);for(const k of ['counts','fingerprints','textureKeys','detailRows','occupancy','proof'])assert.deepEqual(a[k],c[k]);out.defaultAllOptinsOffExact=true;}
if(occBase&&occOpt){const x=load(occBase),y=load(occOpt);out.occupancyPointChanges=x.rows.map((r,i)=>{const s=y.rows[i];assert.deepEqual(r.points,s.points);const released=[],newlyBlocked=[];for(let j=0;j<r.bits.length;j++){const row={p:r.points[j],baselineHit:r.hits[j],candidateHit:s.hits[j]};if(!r.bits[j]&&s.bits[j])released.push(row);if(r.bits[j]&&!s.bits[j])newlyBlocked.push(row);}assert.equal(newlyBlocked.length,0);return{mode:r.mode,samples:r.samples,released,newlyBlocked};});}
console.log(JSON.stringify(out,null,2));
