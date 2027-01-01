// Textile swatches. UV units are cut metres, including the returns at seams.
// Cross-grain irregularity modulates both reflectance and the tangent normal.
import * as T from '../r8/three.js'

const repeats = {slate:70,stripe:64,voile:80,plaid:78,flannel:112.5,rugby:169,linen:64,suit:72}
const palettes = {
  plaid:[0x272329,0x5b2c39,0x756668,0xac9395,0x221d22],
  flannel:[0x414239,0x807e73,0xd2cabf,0xa29e90,0x66645a],
  rugby:[0x3366aa,0xebc65e],stripe:[0xeeeae9,0x504e57],voile:[0xd2d6c5,0xa7b29a]
}
const nearestLine = a => Math.abs(a-Math.round(a))
function swatch(kind,u,v){
  const g=nearestLine(u),h=nearestLine(v),d=Math.min(g,h)
  if(kind==='stripe') return nearestLine(8*u)<.092?1:0
  if(kind==='flannel'){
    const a=g<.157,b=h<.157
    if(Math.abs(g-.157)<.007||Math.abs(h-.157)<.007) return a&&b?4:3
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
    // A short run of slubs, in the grain. Use a full repeat on both
    // axes so the nap remains continuous in the broad back panels.
    const nap=new Uint8Array(surface.length)
    const wool=kind==='suit'||kind==='flannel'
    const jersey=kind==='rugby'||kind==='voile'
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
        const grain=Math.sin(2*Math.PI*11*u+1.1*Math.sin(2*Math.PI*2*v))
        const slub=grain*Math.cos(2*Math.PI*7*v+1.7*Math.cos(2*Math.PI*13*u))
        const raise=jersey?Math.sin(2*Math.PI*42*u+1.6*Math.sin(2*Math.PI*21*v)):twill
        const fleck=kind==='flannel'?Math.sin(2*Math.PI*37*u)*.019:0
        const yarn=.973+fuzz*(wool?.13:.088)+.026*woof+.027*raise+.021*slub+fleck
        const col=palette[swatch(kind,u+a,(v+b+1)%1)]
        for(let j=0;j<3;j++)pixels[k+j]=Math.min(255,(col>>(16-j*8)&255)*yarn)
        pixels[k+3]=255
        surface[k]=128+woof*34+fuzz*38+grain*7+raise*7
        surface[k+1]=128+raise*33+fuzz*35+slub*11
        surface[k+2]=243
        surface[k+3]=255
        nap[k]=255
        nap[k+1]=Math.round((wool?231:218)+14*fuzz+7*raise+5*slub+3*grain)
        nap[k+3]=255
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
    // Warp and weft relief, roughness and nap by textile. Coarser
    // flannel diffuses highlights. A nylon shell has a tighter sheen.
    const [wx,wy,rough,gloss]=({
      slate:[.22,.27,.84,.093],stripe:[.23,.27,.89,.066],voile:[.19,.21,.93,.06],
      plaid:[.31,.34,.89,.072],flannel:[.43,.35,.98,.055],rugby:[.37,.44,.94,.063],
      linen:c.id===5?[.17,.23,.73,.119]:[.37,.31,.91,.06],
      suit:c.id===6?[.36,.26,.92,.067]:[.19,.24,.80,.091]
    })[kind]??[.25,.25,.89,.07]
    const normal=texture(surface)
    // Yarn nap varies along the warp. The glTF metalness channel remains zero.
    const m=new T.MeshPhysicalMaterial({color:tint,map:texture(pixels,true),normalMap:normal,
      normalScale:new T.Vector2(wx,wy),roughness:rough,roughnessMap:texture(nap),side:T.DoubleSide,
      specularIntensity:.39+gloss*2,vertexColors:true})
    if(wool||jersey){
      // Grazing fabric response is independent of the warp normal.
      m.sheen=wool?.105:.059
      m.sheenColor.setHex(kind==='suit'?0x8a8079:0xd7cabe)
      m.sheenRoughness=wool?.87:.76
    }
    m.name='织样 · '+kind
    cache.set(key,m)
    return m
  }
}
