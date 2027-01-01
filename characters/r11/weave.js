// Textile swatches. UV units are cut metres, including the returns at seams.
// Cross-grain irregularity modulates both reflectance and the tangent normal.
import * as T from '../r8/three.js'

const repeats = {slate:70,stripe:64,voile:80,plaid:78,flannel:150,rugby:169,linen:64,suit:72}
const palettes = {
  plaid:[0x272329,0x5b2c39,0x756668,0xac9395,0x221d22],
  flannel:[0x423f39,0x898477,0xd7cfc1,0xb2ad9d,0x666158],
  rugby:[0x3366aa,0xebc65e],stripe:[0xeeeae9,0x504e57],voile:[0xd2d6c5,0xa7b29a]
}
const nearestLine = a => Math.abs(a-Math.round(a))
function swatch(kind,u,v){
  const g=nearestLine(u),h=nearestLine(v),d=Math.min(g,h)
  if(kind==='stripe') return nearestLine(8*u)<.092?1:0
  if(kind==='flannel'){
    const a=g<.225,b=h<.225
    if(Math.abs(g-.225)<.012||Math.abs(h-.225)<.012) return a&&b?4:3
    return +a + +b
  }
  if(kind==='plaid'){
    if(Math.abs(g-.067)<.011||Math.abs(h-.067)<.011)return 2
    if(Math.abs(g-.36)<.009||Math.abs(h-.36)<.009)return 3
    if(g<.095||h<.095)return 1
    if(g>.406||h>.406)return 4
  }
  if(kind==='rugby')return v<.5?0:1
  if(kind==='voile'&&nearestLine((u+Math.round(v*3)/6)*3)**2+nearestLine(v*3)**2<.009)return 1
  return 0
}
export function cloth(c){
  const cache=new Map()
  return (kind,tint=0xffffff)=>{
    const key=kind+'/'+tint
    if(cache.has(key))return cache.get(key)
    const n=c.detail==='preview'?128:256,pixels=new Uint8Array(n*n*4),surface=new Uint8Array(n*n*4)
    const palette=palettes[kind]||[0xfcfcfc]
    let state=728+77*c.id
    for(let y=0,k=0;y<n;y++){
      const v=y/n
      for(let x=0;x<n;x++,k+=4){
        const u=x/n
        state=(1664525*state+1013904223)>>>0
        const fuzz=state/4294967296-.5
        const a=.00085*Math.sin(31.4159*v)+.0007*Math.sin(43.9823*(u+v))
        const b=.0013*Math.cos(18.84956*u)+.0011*Math.sin(50.2655*(v-u))
        const woof=Math.cos(1.570796*y)*Math.sin(1.570796*x)
        const twill=Math.sin(1.570796*(x+y)+a*760)
        const yarn=.965+fuzz*.14+.036*woof+.029*twill+.017*Math.cos(12.5664*u+3*Math.cos(25.1327*v))
        const col=palette[swatch(kind,u+a,(v+b+1)%1)]
        for(let j=0;j<3;j++)pixels[k+j]=Math.min(255,(col>>(16-j*8)&255)*yarn)
        pixels[k+3]=255
        surface[k]=128+woof*43+fuzz*40
        surface[k+1]=128+twill*31+fuzz*35
        surface[k+2]=243
        surface[k+3]=255
      }
    }
    function texture(bytes,color=false){
      const tex=new T.DataTexture(bytes,n,n)
      if(color)tex.colorSpace=T.SRGBColorSpace
      tex.wrapS=tex.wrapT=T.RepeatWrapping
      tex.generateMipmaps=true
      tex.magFilter=T.LinearFilter
      tex.minFilter=T.LinearMipmapLinearFilter
      tex.anisotropy=4
      tex.repeat.setScalar(1000/(repeats[kind]||80))
      tex.needsUpdate=true
      return tex
    }
    const normal=texture(surface)
    const m=new T.MeshStandardMaterial({color:tint,map:texture(pixels,true),normalMap:normal,
      normalScale:new T.Vector2(.28,.28),roughness:.97,side:T.DoubleSide,vertexColors:true})
    m.name='织样 · '+kind
    cache.set(key,m)
    return m
  }
}
