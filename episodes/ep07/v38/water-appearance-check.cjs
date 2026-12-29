/* Verifies angular sky probe and exact double-sided water geometry only.
 * Browser rendering and frame stability are a separate acceptance step. */
const assert=require('node:assert/strict'), fs=require('fs'), vm=require('vm');
global.window=global;
vm.runInThisContext(fs.readFileSync('src/three.min.js','utf8'),{filename:'three.min.js'});
vm.runInThisContext(fs.readFileSync('src/water.js','utf8'),{filename:'water.js'});
const T=THREE, sea=buildWater({THREE:T,scene:new T.Scene(),renderer:null,waterOptions:{reflection:false}}),u=sea.sea.material.uniforms;
const t=u.uSkyProbe.value,{data,width:w,height:h}=t.image;
const lum=(x,y)=>{let i=(y*w+x)*4;return .2126*data[i]+.7152*data[i+1]+.0722*data[i+2];};
let topBottom=0,seam=0,range=[Infinity,-Infinity],sum=0,sum2=0,n=0;
for(let y=0;y<h;y++){
 seam=Math.max(seam,Math.abs(lum(0,y)-lum(w-1,y)));
 for(let x=0;x<w;x++){
  topBottom=Math.max(topBottom,Math.abs(lum(x,y)-lum(x,h-1-y)));
  const q=lum(x,y);range[0]=Math.min(range[0],q);range[1]=Math.max(range[1],q);sum+=q;sum2+=q*q;n++;
 }
}
assert.equal(t.colorSpace,T.NoColorSpace);assert.equal(t.wrapS,T.RepeatWrapping);
assert.equal(t.minFilter,T.LinearMipmapLinearFilter);assert.ok(t.generateMipmaps);
assert.equal(topBottom,0);assert.ok(seam<8);assert.ok(range[1]-range[0]>35);
sea.group.updateMatrixWorld(true);const a=sea.sea.geometry.attributes.position,p=new T.Vector3();let maxY=0;
for(let i=0;i<a.count;i++){p.fromBufferAttribute(a,i).applyMatrix4(sea.sea.matrixWorld);maxY=Math.max(maxY,Math.abs(p.y));}
assert.ok(maxY<1e-9);assert.equal(sea.sea.material.side,T.DoubleSide);
assert.match(sea.sea.material.fragmentShader,/if\(uHasReflection>\.5\)\{/);
assert.match(sea.sea.material.fragmentShader,/rippleGain\*rippleGain/);
console.log(JSON.stringify({probe:[w,h],bytes:data.length,linearColor:true,mipmap:true,topBottomError:topBottom,angularSeam:seam,luminanceRange:range,luminanceStd:Math.sqrt(sum2/n-(sum/n)**2),waterPlaneMaxY:maxY,exactY0:true,scope:'CPU probe texture/geometry only; no actual reflection or GPU timing claim'}));
sea.dispose();
