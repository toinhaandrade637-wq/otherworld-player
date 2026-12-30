import * as T from './three.js'
// Radiance in the studio comes from a high strip key, two vertical cards,
// a broad ceiling bounce and a dark flag. Integrated by Three's GGX PMREM.
// All lobes are functions of unit direction, independent of the camera.
export function softbox(scene, renderer){
 const w=256,h=128,texels=new Uint16Array(w*h*4),pi=Math.PI;
 const panels=[
  [-.87,.67,1.18, .31,.45, [4.9,4.48,4.22]],
  [.94,.34,.68, .105,.49, [2.1,2.29,2.62]],
  [.95,.83,-1.3, .13,.61, [5.2,4.95,4.71]],
  [-.18,2,-.18,.59,.4,[.71,.76,.84]]
 ].map(([x,y,z,r,s,rgb])=>{
  let axis=new T.Vector3(x,y,z).normalize(),right=new T.Vector3(z,0,-x).normalize(),up=axis.clone().cross(right)
  return [axis,right.multiplyScalar(1/r),up.multiplyScalar(1/s),rgb]
 })
 let n=0;
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
   const a=2*pi*((i+.5)/w-.5),b=pi*((j+.5)/h-.5),c=Math.cos(b);
   let v=new T.Vector3(c*Math.cos(a),Math.sin(b),c*Math.sin(a))
   let p=Math.max(-v.y,0)**2,values=[.072+p*.18,.076+p*.137,.085+p*.111]
   for(let [axis,right,up,rgb] of panels){
    const z=v.dot(axis);if(z<.4)continue;
    const weight=1-T.MathUtils.smoothstep(Math.max(Math.abs(v.dot(right)),Math.abs(v.dot(up)))/z,.91,1.055)
    for(let k=0;k<3;k++)values[k]+=weight*rgb[k]
   }
   for(let x of [...values,1])texels[n++]=T.DataUtils.toHalfFloat(x)
 }
 const tex=new T.DataTexture(texels,w,h,T.RGBAFormat,T.HalfFloatType)
 tex.mapping=T.EquirectangularReflectionMapping;tex.needsUpdate=true
 const pm=new T.PMREMGenerator(renderer),target=pm.fromEquirectangular(tex)
 scene.environment=target.texture;scene.environmentIntensity=.38
 tex.dispose();pm.dispose()
}
