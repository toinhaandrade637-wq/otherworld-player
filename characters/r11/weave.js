// Textile swatches. UV units are cut metres, including the returns at seams.
// Cross-grain irregularity modulates both reflectance and the tangent normal.
import * as T from '../r8/three.js'

const repeats = {slate:70,stripe:64,voile:80,plaid:78,flannel:107,rugby:169,linen:64,suit:72,poplin:64,rib:56,track:69}
const palettes = {
  plaid:[0x28252a,0x653340,0x766668,0x968688,0x201e22],
  flannel:[0x40413d,0x77746f,0xd6cec6,0xa29e99,0x65645f],
  rugby:[0x3265a1,0xedc75e],stripe:[0xeeeae9,0x504e57],voile:[0xd5d8c5,0xbcc2ab,0xe0e1d0]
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
  if(kind==='voile'){
    // Tiny embroidered sprigs on a staggered gauze ground.
    const x=3*u+Math.round(3*v)*.5,y=3*v
    const a=x-Math.round(x),b=y-Math.round(y)
    const r=Math.hypot(a,b),petal=.074+.034*Math.cos(5*Math.atan2(a,b))
    if(r<.032)return 2
    if(r<petal || (Math.abs(a+b*.26)<.011 && b>0 && b<.18))return 1
  }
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
    const track=kind==='track',poplin=kind==='poplin',rib=kind==='rib'
    const pitch=c.id===0?0:Math.PI*2
    const response=track?.64:poplin?.45:rib?.98:wool?.87:.74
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
        // Fabric families have distinct fibre directions and a subtle
        // broader nap. Integer repeats preserve the tiled seam at all LODs.
        const ridge=c.id===0?0:rib?Math.cos(pitch*26*u+.5*Math.sin(pitch*2*v)):
          track?Math.sin(pitch*(41*u+2*v)):poplin?Math.sin(pitch*(40*v-u)):
          Math.cos(pitch*(12*u+13*v)+.47*Math.sin(pitch*(6*u+v)))
        const mottling=c.id===0?0:Math.sin(pitch*(2*u-3*v)+.39*Math.sin(pitch*4*v))*
          Math.cos(pitch*(3*u+4*v)+.45*Math.sin(pitch*5*u))
        const yarn=.973+fuzz*(wool?.13:.088)+.026*woof+.027*raise+.021*slub+fleck+
          response*(ridge*(rib?.092:.029)+mottling*(wool?.047:.031))
        const col=palette[swatch(kind,u+a,(v+b+1)%1)]
        for(let j=0;j<3;j++)pixels[k+j]=Math.min(255,(col>>(16-j*8)&255)*yarn)
        pixels[k+3]=255
        surface[k]=128+woof*34+fuzz*38+grain*7+raise*7+ridge*(rib?33:9)
        surface[k+1]=128+raise*33+fuzz*35+slub*11+ridge*(track?19:7)
        surface[k+2]=243
        surface[k+3]=255
        nap[k]=255
        nap[k+1]=Math.min(255,Math.round((wool?231:218)+14*fuzz+7*raise+5*slub+3*grain+7*mottling-10*ridge))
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
      suit:c.id===6?[.36,.26,.94,.067]:[.19,.24,.80,.091],
      poplin:[.25,.29,.817,.085],rib:[.44,.24,.936,.046],track:[.21,.28,.799,.102]
    })[kind]??[.25,.25,.89,.07]
    const normal=texture(surface)
    // Yarn nap varies along the warp. The glTF metalness channel remains zero.
    const m=new T.MeshPhysicalMaterial({color:tint,map:texture(pixels,true),normalMap:normal,
      normalScale:new T.Vector2(wx,wy),roughness:rough,roughnessMap:texture(nap),side:T.DoubleSide,
      specularIntensity:.39+gloss*2,vertexColors:true})
    if(wool||jersey||track||rib||poplin){
      // Grazing fabric response is independent of the warp normal.
      m.sheen=track?.087:poplin?.053:rib?.074:wool?.12:.067
      m.sheenColor.setHex(kind==='suit'||poplin||rib?0x938d87:track?0xe6cd94:0xd7cabe)
      m.sheenRoughness=wool?.87:.76
    }
    m.name='织样 · '+kind
    cache.set(key,m)
    return m
  }
}
