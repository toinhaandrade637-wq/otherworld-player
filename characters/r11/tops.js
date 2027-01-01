// EP00 tailoring. Blocks and paper patterns in mm, y measured from the ground.
// New panels wrap the rib cage, with the garment opening cut before meshing.
// y, half breadth, front depth, back depth, half opening, opening offset.
import * as T from '../r8/three.js'
import {cloth} from './weave.js'

const {PI,cos,sin,exp,pow,max,min,abs,sqrt,asin}=Math
const mix=(a,b,t)=>a+(b-a)*t, sat=t=>min(1,max(t,0)), smooth=(t,a,b)=>T.MathUtils.smoothstep(t,a,b)
const gauss=(x,d)=>exp(-(x*x)/(d*d))
const torsoBlocks=[
 [[981,144,95,103],[1003,153,113,113],[1021,174,123,120],[1054,185,123,129],[1150,177,116,126,0,-36],[1250,181,125,126,0,-34],[1296,186,125,121,1,-31],[1400,191,116,102,42,-12],[1450,193,98,89,53,0],[1476,172,83,78,62],[1498,84,68,74,59],[1510,57,56,66,54]],
 [[785,220,164,166],[865,207,152,157],[1005,177,128,132],[1130,150,111,114],[1196,139,107,102],[1212,138,105,100],[1273,151,123,99],[1300,153,124,100],[1330,151,115,98],[1360,149,104,93]],
 [[900,182,118,118],[1010,152,103,103],[1070,138,94,94],[1115,131,95,92],[1180,134,101,92],[1280,159,129,100],[1322,160,128,100],[1346,157,120,98,1],[1400,159,104,89,36],[1462,167,85,80,58],[1485,133,75,73,59],[1501,73,56,68,55]],
 [[843,204,156,158,50],[886,202,154,155,53],[1014,182,129,138,50],[1146,179,121,131,46],[1282,192,128,132,41],[1380,197,124,114,40],[1453,199,100,91,52],[1476,180,87,81,64],[1496,97,69,74,57],[1511,60,64,71,54]],
 [[1004,177,122,124],[1046,185,126,126],[1194,193,131,129],[1310,199,134,127],[1407,201,121,111,0],[1451,209,98,90,32],[1475,196,88,83,47],[1496,97,72,74,50],[1512,62,60,67,55]],
 [[995,164,116,119],[1040,165,119,119],[1068,176,125,125],[1122,175,120,121,0],[1272,180,127,119,58],[1362,181,120,109,71],[1434,186,104,92,74],[1473,179,84,80,73],[1495,98,69,75,65],[1510,58,62,72,57]],
 [[931,175,122,131,111],[970,169,119,124,84],[1010,157,113,119,60],[1080,144,108,111,21],[1150,132,103,102,0],[1197,135,106,99,11],[1260,148,124,101,27],[1310,158,128,104,38],[1370,161,115,96,49],[1441,172,95,87,59],[1480,169,78,78,60],[1496,82,62,71,55],[1504,56,54,65,53]],
 [[973,140,94,96],[1004,148,107,113],[1026,155,115,119],[1060,163,115,123],[1132,157,110,117],[1234,168,119,120],[1313,185,129,121,0],[1378,189,124,109,32],[1448,198,102,95,57],[1473,188,86,84,60],[1498,90,69,75,57],[1510,61,60,70,53]]
]
const sleeveBlocks=[
 [[-56,4,7],[-45,32,38],[-19,55,68],[31,63,79],[125,65,80],[203,67,79],[260,68,79],[278,67,77]],
 null,
 [[-52,4,6],[-41,29,39],[-24,44,56],[13,53,62],[70,52,60],[117,54,61]],
 [[-50,7,9],[-43,31,39],[-21,54,67],[25,66,79],[113,68,82],[225,65,79],[290,65,76],[337,63,72],[430,60,68],[474,60,64],[504,52,58],[515,46,54],[555,44,49]],
 [[-52,5,7],[-42,31,38],[-21,59,67],[29,66,75],[154,57,65],[250,53,62],[303,53,60],[364,52,59],[443,53,57],[476,51,56],[500,43,49],[512,36,43],[562,34,40]],
 [[-55,5,9],[-44,34,43],[-24,52,66],[26,62,73],[135,64,72],[228,60,66],[291,60,68],[331,56,64],[369,51,59],[378,50,56]],
 [[-49,5,8],[-44,33,43],[-24,46,57],[17,51,63],[120,51,61],[221,46,55],[303,43,49],[362,45,52],[475,39,47],[562,35,42]],
 [[-50,6,8],[-42,31,41],[-18,53,64],[29,61,73],[100,59,70],[238,54,60],[309,55,62],[371,50,55],[385,45,52]]
]

// Nonuniform cubic interpolation, slope-limited at reversals to protect
// short waistbands and to avoid changing the sign of a closed placket.
function section(rows,y){
  let j=0
  while(j+2<rows.length&&rows[j+1][0]<y)j++
  const b=rows[j],d=rows[j+1],a=rows[max(0,j-1)],e=rows[min(rows.length-1,j+2)]
  const L=d[0]-b[0],t=sat((y-b[0])/L),out=[y]
  for(let i=1;i<6;i++){
    const p=a[i]||0,q=b[i]||0,r=d[i]||0,s=e[i]||0
    const m=(q-p)*(r-q)>0?(r-p)*L/(d[0]-a[0]):0
    const n=(s-r)*(r-q)>0?(s-q)*L/(e[0]-b[0]):0
    out.push(mix(q,r,t*t*(3-2*t))+t*(1-t)*((1-t)*m-t*n))
  }
  return out
}

const vec=([x,y,z])=>new T.Vector3(x/1000,(y-960)/1000,z/1000)
export function addTops(c,r){
  const i=c.id,f=c.female,low=c.detail==='preview',swatch=cloth(c)
  const cuts=torsoBlocks[i], hem=cuts[0][0], top=cuts.at(-1)[0]
  const main=[['slate',0x4b484e],['voile'],['plaid'],['flannel'],['rugby'],['track',0xf3d47e],['suit',0x28272b],['poplin',0x252529]][i]
  const fabric=swatch(...main)
  const white=[3,4,6].includes(i)&&swatch('linen',0xf5f3ed),blue=i===5&&swatch('poplin',0xb2c6de)
  const trim=[i===0&&swatch('stripe'),fabric,fabric,fabric,white,blue,white,fabric][i]
  const black=(i===2||i===5)&&swatch(i===2?'rib':'track',i===2?0x1f1d23:0x1d191c)
  const plain=(color,roughness=.5,metalness=0)=>new T.MeshStandardMaterial({color,roughness,metalness,side:T.DoubleSide})
  const skin=plain(c.skin,.56),nickel=plain(0xe0dcd6,.28,.58),pearl=plain(0xffefda,.28,.24),gum=plain(0x1c191c,.68)
  const skeletons=new Map()
  const mesh=(name,geo,mat,arm)=>{
    if(!arm&&(i===1||i===3)){
      geo.computeBoundingBox()
      if(geo.boundingBox.min.y<-.022)arm=r.legs
    }
    const obj=arm?new T.SkinnedMesh(geo,mat):new T.Mesh(geo,mat)
    obj.name=name
    obj.castShadow=obj.receiveShadow=true
    r.torso.add(obj)
    if(arm){
      const idx=[],weights=[],p=geo.attributes.position
      for(let k=0;k<p.count;k++){
        if(arm===r.legs){
          // Below the waistband use the same upper-thigh crossfade as the
          // slip and trousers. A fixed torso hem would cut into a raised leg.
          const x=p.getX(k)*1000,y=960+p.getY(k)*1000
          const blend=i===1?122:58
          const a=smooth(x,-blend,blend),b=1-smooth(y,762,938)
          idx.push(0,1,2,0)
          weights.push(1-b,(1-a)*b,a*b,0)
        }else if(arm===r.head){
          const lift=0
          idx.push(0,1,0,0)
          weights.push(1-lift,lift,0,0)
        }else{
          const down=478-1000*p.getY(k),x=arm.s*1000*(p.getX(k)-arm.upper.position.x)
          // The set-in crown stays with the clavicle when the arm lifts.
          // Transfer load over the whole deltoid, including its front edge.
          const a=(1-smooth(down,-23,102))*(1-smooth(x,-58,31))*.95
          const b=smooth(down,237,373)
          idx.push(0,1,2,0)
          weights.push(a,1-a-b,b,0)
        }
      }
      geo.setAttribute('skinIndex',new T.Uint16BufferAttribute(idx,4))
      geo.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4))
      if(!skeletons.has(arm)){
        const bones=arm===r.legs?[r.torso,...r.legs.map(leg=>leg.upper)]:
          arm===r.head?[r.torso,r.head]:[r.torso,arm.upper,arm.fore]
        skeletons.set(arm,new T.Skeleton(bones))
      }
      obj.bind(skeletons.get(arm))
      obj.frustumCulled=false
    }
    return obj
  }
  function patch(name,mat,U,V,fn,arm,flip=false){
    if(low){U=max(2,Math.ceil(U*.66));V=max(1,Math.ceil(V*.66))}
    if(arm===r.head)U=low?110:220
    const pos=[],uv=[],shade=[],faces=[]
    const cap=!!arm&&arm!==r.head
    const shoulder=cap||name.startsWith('裁片')||name==='针织背心'
    // The shoulder and the set-in sleeve share one tangent across the
    // acromion. Keep the seam allowance below the top of the sleeve.
    const ease=[.049,0,.036,.048,.057,.047,.058,.058][i]
    const slope=[.325,.34,.343,.334,.32,.325,.326,.333][i]
    // Follow the actor's acromion rather than cutting every sleeve with
    // one straight shoulder plane. The suit has a firmer, slightly later roll.
    const turn=r.arms[1].upper.position.x*1000+(i===6?6:f?5:-14)
    const bow=[.009,0,.0093,.0095,.0088,.0092,.012,.0095][i]
    function fitShoulder(x,y,z){
      const ax=abs(x)
      if(i===1||y<1230||ax<65)return y
      const radius=min(82,max(0,ax-turn))
      const roll=f?.00036*min(36,max(0,radius-30))**3:0
      const fall=1520-slope*ax-bow*radius*radius-roll-z*z*.0049-(cap?.6:0)
      const blend=3.4+5.2*smooth(ax,turn-20,turn+20)
      const clipped=fall-blend*Math.log1p(exp((fall-y)/blend))
      return mix(y,clipped,smooth(ax,65,107)*smooth(y,1230,1290))
    }
    for(let b=0;b<=V;b++)for(let a=0;a<=U;a++){
      const [x,y,z,u=x,v=y,ao=1]=fn(a/U,b/V)
      const X=shoulder&&!cap?x*(1-ease*smooth(y,1150,1425)*smooth(abs(x),68,153)):x
      const Y=shoulder?fitShoulder(X,y,z):y
      pos.push(X*.001,(Y-960)*.001,z*.001)
      uv.push(u*.001,(i===4&&mat===fabric?Y-118:v)*.001)
      if(Array.isArray(ao))shade.push(...ao)
      else shade.push(ao,ao,ao)
      const k=pos.length/3-1,l=k-U-1
      if(b&&a){
        if(flip)faces.push(l-1,k,l,l-1,k-1,k)
        else faces.push(l-1,l,k,l-1,k,k-1)
      }
    }
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    g.setAttribute('color',new T.Float32BufferAttribute(shade,3))
    g.setIndex(faces)
    g.computeVertexNormals()
    return mesh(name,g,mat,arm)
  }
  const thread=(name,mat,line,radius,arm,closed=false)=>{
    const points=line.map(vec)
    const curve=new T.CatmullRomCurve3(points,closed)
    const g=new T.TubeGeometry(curve,max(6,line.length*(low?1:2)),radius/1000,low?4:7,closed)
    if(mat.vertexColors)g.setAttribute('color',new T.Float32BufferAttribute(new Float32Array(g.attributes.position.count*3).fill(.88),3))
    return mesh(name,g,mat,arm)
  }
  const along=(steps,fn)=>Array.from({length:steps+1},(_,k)=>fn(k/steps))
  function oval(name,mat,center,x,y,z,arm){
    const g=new T.SphereGeometry(1,low?10:18,low?6:12)
    g.scale(x/1000,y/1000,z/1000)
    g.translate(...vec(center).toArray())
    return mesh(name,g,mat,arm)
  }
  // Shoulder rake, sternomastoid and clavicle taper into a single neck.
  const neck=[[1160,106,94,83],[1260,127,107,90],[1328,136,105,91],[1392,143,93,81],
    [1440,i===1?171:139,78,76],[1462,i===1?157:121,65,72],[1485,i===1?95:84,55,68],[1507,f?53:58,48,60],
    [1530,f?44:51,f?42:47,f?52:57],
    [1552,f?43:51,f?42:49,f?54:59],[1570,f?45:53,f?43:51,f?59:64],
    [1593,f?45:52,48,f?52:59],[1618,f?42:51,48,48],[1626,40,42,43]]
  function dermis(a,y){
    const [,w,zp,zb]=section(neck,y)
    const x=w*sin(a),d=cos(a),ax=abs(x)
    const tendon=gauss(ax-(12+.285*(y-1463)),8)*gauss(y-1514,56)*(f?3.5:4.5)
    const ridge=1452+ax*.145+sin(x*.049)*1.6
    const clavicle=(4.2*gauss(y-ridge,7)-2.8*gauss(y-ridge-10,9))*gauss(ax-68,55)
    const throat=(f?1.2:4)*gauss(x,11)*gauss(y-1524,13)-4.6*gauss(x,17)*gauss(y-1452,10)
    const trapezius=gauss(ax-(78-.61*(y-1460)),26)*gauss(y-1480,49)
    return [x,y-1.6*trapezius,d*(d>0?zp:zb)+max(d,0)*(tendon+clavicle+throat)+min(0,d)*trapezius*3*smooth(1507-y,0,21)]
  }
  skin.vertexColors=true
  skin.roughness=.76
  skin.name="Cervical skin"
  const size=low?64:128, pores=new Uint8Array(size*size*4),pigment=new Uint8Array(size*size*4)
  let seed=499+i
  for(let k=0;k<pores.length;k+=4){
    const random=(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
    pores[k]=random<.052?33:135+random*58
    pores[k+1]=213+41*random
    pores[k+2]=128
    pores[k+3]=255
    const freckle=random<.007?31:0
    pigment[k]=247+7*random-freckle
    pigment[k+1]=241+10*random-freckle
    pigment[k+2]=240+11*random-freckle
    pigment[k+3]=255
  }
  const epidermis=new T.DataTexture(pores,size,size)
  epidermis.wrapS=epidermis.wrapT=T.RepeatWrapping
  epidermis.repeat.setScalar(15)
  epidermis.generateMipmaps=true
  epidermis.minFilter=T.LinearMipmapLinearFilter
  epidermis.magFilter=T.LinearFilter
  epidermis.needsUpdate=true
  skin.bumpMap=skin.roughnessMap=epidermis
  skin.bumpScale=.021
  skin.map=new T.DataTexture(pigment,size,size)
  skin.map.wrapS=skin.map.wrapT=T.RepeatWrapping
  skin.map.colorSpace=T.SRGBColorSpace
  skin.map.generateMipmaps=true
  skin.map.magFilter=T.LinearFilter
  skin.map.minFilter=T.LinearMipmapLinearFilter
  skin.map.repeat.setScalar(11)
  skin.map.needsUpdate=true
  r.cervical=patch('颈肩 · 锁骨与胸骨柄',skin,220,58,(u,v)=>{
    const y=mix(i===1?1290:1205,1507,v),a=(u-.5)*2*PI,[x,h,z]=dermis(a,y)
    const ax=abs(x),face=max(0,cos(a))
    const hollow=gauss(ax-(21+.285*(y-1463)),8)*gauss(y-1514,52)
    const ridge=1452+ax*.145+sin(x*.049)*1.6
    const clavicle=(.209*gauss(y-ridge-9,8)+.092*gauss(y-ridge+8,7))*gauss(ax-54,51)
    const pit=.22*gauss(y-1450,11)*gauss(x,18)
    const jaw=.092*gauss(y-1490,35)*face*gauss(x,23)
    const collar=i===1?.12*gauss(y-1360,25):.26*gauss(ax-section(cuts,y)[4],12)*smooth(1534-y,0,55)
    const fleck=.024*sin(x*.43+y*.19)*cos(y*.26)+.014*sin(x*.73+y*.49)*sin(y*.68)
    const ao=max(.16,1-jaw-face*(pit+.18*hollow+clavicle+collar)+fleck)
    const warm=.043*gauss(y-1460,56)*cos(x*.14)
    const transition=smooth(y,1483,1507)
    // Both surfaces use the same neck sample and intensity at their common rim.
    const shadow=(.86+.08*(1-face))
    const colors=[1+warm,1-warm*.5,1-warm].map(v=>mix(ao*v,shadow,transition))
    return [x,h,z,u*390,y,colors]
  },r.head)
  // Drapery follows the grain. A low frequency change of direction over y
  // moves the creases between the tension points at shoulder, waist and hip.
  function shell(rows,s,u,y,inflate=0,mode='body'){
    const [,w,zp,zb,slit,shift]=section(rows,y)
    const open=min(.998,max(-.98,(slit+s*shift)/w)),begin=asin(open)
    const a=mix(begin,PI,u),sa=sin(a),d=cos(a)
    const x=w*sa*s
    const phase=.012*x+.011*y+i*2
    const free=mode==='body'?[1.16,1,.72,1.26,1.18,1.02,.47,.89][i]:mode==='inner'?.32:.57
    const hemFold=gauss(y-hem,58)
    const underarm=gauss(abs(x)-w*.87,29)*gauss(y-1310,119)
    const gathered=(i===1?gauss(y-1208,61):gauss(y-1040,93))
    const yoke=i===3&&mode==='body'?smooth(-d,.18,.74):0
    const wave=a*(i===3?11:14)+phase+s*1.7+sin(y*.012+a*2)*.68
    const crease=.93*sin(wave)+.53*sin(wave*1.7)+.23*sin(wave*2.9)
    const folded=crease*(1.1+gathered*2.6+hemFold*2.3)+underarm*3.9*sin(y*.065+x*.045+phase)+
      gathered*(2.1*sin(.072*y+phase-sin(a*3))+1.7*sin(.116*y-.78*phase))
    const relief=i===1?2.1*sin(32*a+.003*y+.65*sin(a*7))*gauss(y-1010,250):0
    const seam=gauss(u,.012)
    const belly=.8*sin(a*5.7+.007*y)
    const shear=gauss(abs(x)-w*.72,51)*gauss(y-1190,148)
    const diagonal=sin(.037*y+.049*abs(x)+s*.4+2*sin(a*3))
    // A double box pleat releases below Chen Mo's shoulder yoke.
    // The tailored jacket has a princess seam drawn into the button.
    const edgeEase=smooth(u,0,.07)*smooth(1-u,0,.075)
    const fall=1-smooth(y,1338,1376)
    const bx=abs(x)-31-.036*(1340-y)
    const box=yoke*fall*(4.6*gauss(bx,16)-4.9*gauss(bx+9,7))*smooth(1-u,0,.017)
    const dart=i===6&&mode==='body'?gauss(y-1194,143)*(
      -2.8*gauss(abs(x)-69-.046*(y-1140),6)+2.3*gauss(y-1149-s*abs(x)*.24,12)*max(0,d)):0
    // Tension on the bias from the side seam towards the waistband.
    // One short undercut beneath a wide ridge, fading out at the placket.
    const h=y-[1050,1205,1090,1042,1062,1055,1150,1051][i]
    const strain=h-(w-abs(x))*(.36+.12*s)+11*s+8*cos(3*a)
    const drag=gauss(abs(x)-w*.64,76)*(5.1*gauss(strain,25)-4.1*gauss(strain+20,13)
      +3.6*gauss(h-47+18*s+.29*(w-abs(x)),18))*(i===3||i===7||i===5?1:.44)
    // Pressed folds depend on the garment's actual fastener and support.
    // The wider lobe is the hanging fabric, the undercut is its shadow.
    const pleat=(v,k)=>gauss(v,k)-.64*gauss(v+k*.82,k*.47)
    const frontFace=max(0,d),backFace=max(0,-d)
    const station=abs(x)/w,armhole=gauss(station-.80,.25)
    const drift=sin(i*.8+s)*.12,freeHem=gauss(y-hem,111)
    let pull=0
    if(i===1){
      // Gather most of the cloth under the empire tape. Let it open
      // along the bias and disappear by the hem.
      const pleats=7.6*a+.22*sin(7*a+1.6*s)+.00078*(y-1150)
      const draw=gauss(y-1182,106)
      pull=(2.83+draw*2.62)*sin(pleats*2+.84*cos(3*a))*(1-smooth(y,1184,1241))
        +draw*1.9*sin(36*a+.008*y+1.16*s)
        +1.84*pleat(y-1228-(abs(x)-40)*.13,12)*frontFace
    }else if(i===2){
      pull=armhole*(3.3*pleat(y-1110-(w-abs(x))*.48-s*6,13)+
        2.6*pleat(y-1150+(w-abs(x))*.31,11))
    }else if(i===3){
      // Long flannel tails hang from the yoke, with one deep side fold.
      pull=(5.1*pleat(abs(x)-119-(y-1230)*(.093+drift),21)-
        2.4*pleat(abs(x)-84+(y-1280)*.056,15))*gauss(y-1081,245)
        +4.4*armhole*pleat(y-1313+.64*(w-abs(x)),21)
    }else if(i===4){
      // One hand lifts the visor, the other pulls the welt down.
      const lifted=s<0
      pull=(lifted?1:.38)*frontFace*(
        6.95*pleat(y-1330+.69*(w-abs(x)),27)+3.8*pleat(y-1272+.52*(w-abs(x)),20))
        +(lifted?.46:1)*armhole*6.3*pleat(y-1077-.38*(w-abs(x)),20)
    }else if(i===5){
      // Jacket blouses over the ribbed elastic hem.
      pull=armhole*5.2*pleat(y-1104-(w-abs(x))*.4-14*s,21)
        +(4.45*pleat(abs(x)-112-(y-1170)*.09,17)-3.6*pleat(abs(x)-81+drift*(y-1181),13))*gauss(y-1128,131)
    }else if(i===6){
      // The blazer's button sets the pivot of a shallow fan of tension.
      pull=frontFace*(3.9*pleat(y-1152-abs(x)*.36,12)+
        2.54*pleat(y-1152+abs(x)*.47,14))*gauss(abs(x)-72,66)
        -backFace*2.7*gauss(abs(x)-52-.12*(y-1151),6)*gauss(y-1163,185)
    }else if(i===7){
      pull=frontFace*(4.25*pleat(abs(x)-100+(y-1180)*(.12+drift),18)*gauss(y-1159,134)+
        4.4*pleat(y-1065-abs(x)*(.26+drift),14)*armhole)
        +backFace*3.85*pleat(y-1062-.23*abs(x)+8*s,19)
    }
    const drape=mode==='body'?pull*edgeEase:0
    const rattle=[1,.55,.45,.49,.54,.53,.4,.49][i]
    const winkle=(rattle*folded+belly+relief+drag+shear*(3*diagonal+2.1*sin(a*22+.032*y+s))*rattle)*
     free*edgeEase*(1-.55*yoke*(1-fall))+box+dart+drape
    const r=inflate+winkle
    const bust=f&&d>0?gauss(y-1301,63)*(9.6*gauss(abs(x)-70,36)-4.7*gauss(x,31)):0
    // Ease at the back waist, tapering into the yoke and the waistband.
    // Keep the placket and closing edges on the original front plane.
    const release=mode==='body'&&d<0?[16,14,5,32,4,3,11,5][i]*gauss(y-1075,i===3?197:124)*d*d:0
    const z=(d>0?zp:zb)*d+r*d+bust*d-release
    const hemShape=i===3?-14*d*d+4.5*sa*sa:i===4?8*s*-sa:0
    const drop=(3*sin(6*a+i+s*.4)+2*sin(11*a+1.5*s)+3*d)*hemFold*free*smooth(u,0,.11)*smooth(1-u,0,.09)
      +hemShape*freeHem*(mode==='body'?1:0)
    const foldSeam=yoke*gauss(y-1363+10*cos(2*a),4)
    const ao=1-.28*foldSeam-.21*underarm-.105*gathered*max(0,-crease)-.12*seam-.21*gauss(y-1452,49)*gauss(x,134)-.031*max(0,-winkle)-.021*max(0,-drape)
    const tuck=i===6&&rows===cuts?gauss(y-1065,69)*s*37*max(0,d):0
    const rise=i===5&&mode==='inner'&&rows!==cuts?
      gauss(y-934,36)*(19*sa*sa-12*d*d+7*sin(4*a+s*.7)+18*gauss(u,.028)):0
    const line=s*a*(i===2?468/PI:i===3?450/PI:157)
    const plaidWarp=i===3?3.8*shear*sin(2*a+.006*y)+s*1.5*hemFold:0
    return [x+s*r*sa,y+drop+tuck+rise,z,line+plaidWarp,y-(i===4?50:0)+plaidWarp*.67,max(.25,ao)]
  }
  function front(rows,x,y,extra=0,mode='body'){
    const [,w,,,cut,shift]=section(rows,y)
    const s=x<shift?-1:1
    const a0=asin(min(.998,max(-.98,(cut+s*shift)/w))),a=asin(min(.999,max(-.99,(s*x)/w)))
    const p=shell(rows,s,sat((a-a0)/(PI-a0)),y,0,mode)
    return [x,y,p[2]+extra]
  }
  function panel(name,rows,mat,mode='body',offset=0,U=50,V=68){
    const bottom=rows[0][0],crown=rows.at(-1)[0]
    for(const s of [-1,1]){
      patch(name,mat,U,V,(u,v)=>shell(rows,s,u,mix(bottom,crown,v),offset,mode),null,s<0)
    }
  }
  panel('裁片 · '+c.name,cuts,fabric)
  // Sleeve caps follow the shoulder blade; below the armhole the same grid
  // blends around the elbow. Fold concentration rises at each pushed-up cuff.
  if(sleeveBlocks[i])for(const arm of r.arms){
    const {s}=arm,rows=sleeveBlocks[i],first=rows[0][0],last=rows.at(-1)[0]
    const shoulder=arm.upper.position.x*1000
    // The closed arm cage includes a bare deltoid. Fit its hidden end
    // to the inside of the garment before skinning. The cap follows both
    // clavicle and humerus, so allow clearance even when their rotations
    // diverge. Keep topology, bind weights and exposed arm unchanged.
    const armSkin=arm.mesh.geometry,points=armSkin.attributes.position
    const limit=i===2?94:169
    for(let k=0;k<points.count;k++){
      const down=1438-points.getY(k)*1000
      // The triceps can touch the underside of a fitted sleeve between
      // the cap and the elbow. Keep a lining allowance under the folds,
      // blending to the full arm radius well above the exposed cuff.
      const lining=smooth(down,67,143)*(1-smooth(down,min(last-81,286),min(last-30,351)))
      if(down>=limit&&lining<=0)continue
      const inset=1-smooth(down,0,limit)
      const depth=down+inset*36
      const fore=max(0,down-307)/260
      const x=points.getX(k)*1000-shoulder-s*(38*min(1,down/307)+2*fore)
      const z=points.getZ(k)*1000+18*min(1,down/307)-28*fore
      const scale=(1-.54*inset)*(1-lining*(i===7||i===6?.21:.15))
      points.setXYZ(k,(shoulder+s*(38*min(1,depth/307)+2*fore)+x*scale)/1000,
        (1438-depth)/1000,(z*scale-18*min(1,depth/307)+28*fore)/1000)
    }
    points.needsUpdate=true
    armSkin.computeVertexNormals()
    function sleeve(a,d,offset=0){
      const [,width,depth]=section(rows,d),t=sat(d/307),q=sat((d-307)/260)
      const cx=shoulder+s*(38*t+2*q-43*gauss(d+56,26))
      const nip=[16,0,6,15,19,15,5,17][i]*gauss(d-12,102)
      const shoulderEase=[7.4,0,0,8,2.4,7.3,9.6,6][i]*gauss(d-71,105)*(i===6?smooth(d,19,96):1)
      const foreEase=[7.3,0,1.5,9,5,7.3,3.6,5.5][i]*gauss(d-(i===2?208:194),i===2?106:91)+shoulderEase
      const cz=-18*t+28*q,outer=cos(a),front=sin(a)
      const turn=i===2?d+sin(a+.8)*7+cos(a*2)*4:d+sin(a+.8+s*.17)*10+cos(a*2)*6
      const armBias=d+27*front-18*s*outer+13*cos(3*a+i)
      const valley=(p,w)=>gauss(p,w)-.65*gauss(p+w,w*.62)
      const press=gauss(d-last+66,65)*(i===0||i===2?.25:i===6?.44:i===7||i===5?1.28:1)
      const tension=gauss(d-302,48)*(1+front*.4)
      const seam=smooth(d,first,15)*(1-.7*smooth(d,last-22,last))
      // The top edge pulls diagonally from the armhole. Smaller compression
      // creases wrap around the inner elbow and relax over the outer arm.
      const hang=(i===6?.61:i===2?.78:i===3?1.15:1)
      const slack=gauss(d-112,82)*(.68-.32*outer)
      const pull=d+36*outer-17*front+13*s+6*sin(4*a+i)
      const tuck=hang*slack*(4.5*sin(.064*pull+1.7*i)+1.9*cos(.127*pull+s*.5))
      const flute=hang*gauss(d-92,106)*sin(5*a+.017*d+s*2.4+i)*2.1
      const innerElbow=gauss(d-287,89)*(.63+.37*front)*(.72-.28*outer)
      const bend=d-284+34*outer+14*s+11*sin(2*a+s)
      const compression=(i===3||i===4||i===5||i===7)?innerElbow*(
        7.3*valley(bend,19)+4.7*valley(d-324-24*outer-10*s+12*front,13)):0
      // The gravity crease falls from the sleeve crown into the long
      // axis of the arm. Keep both sleeve and turned cuff on this line.
      const tensionLine=outer-.49+.0017*(d-151)+.21*front+.065*s
      const fluteBias=(4.2*gauss(tensionLine-.18,.21)-4.75*gauss(tensionLine,.14))*
        gauss(d-134,i===2?38:109)*[0,0,.37,.95,.84,.93,.46,.80][i]
      const bunch=(i===5||i===7)?gauss(d-317,51)*(
        5.6*valley(d-315-19*front-33*outer-s*7,16)+
        3.45*valley(d-346+29*outer+s*5,11)):0
      const folds=seam*(tuck*(i===0?1:.53)+flute+fluteBias+bunch+compression+(1.6*sin(7*a+d*.014)+.65*cos(13*a+.006*d))+
        (i===2?
          press*(4.2*sin(turn*.159+s)+2.7*cos(turn*.073+a+.6*s))+
          tension*(cos(.103*turn+.7*a)*3.3+2.8*sin(.078*turn+a*2)):
        press*(valley(turn-last+56-20*outer,17)*5.7+
          valley(armBias-last+89,14)*3.9+1.95*cos(.09*turn+2.7*a+.6*s))+
        tension*(valley(armBias-310,15)*4.1+valley(turn-279+23*outer,18)*2.5)))
      const u=(a-PI/2)*(i===2?195/PI:i===3?225/PI:65)+(i===3?3*sin(2*a+d*.009)*seam:0)
      const rake=gauss(d+43,32)*(7+1.1*outer)
      const y=1438-d-rake-(2*cos(a*3)*gauss(d-last,35)+2.4*front)*seam
      const ao=.99-.20*max(0,-outer)*smooth(d,0,110)-.24*max(0,-folds/9)
      const armhole=1-gauss(d-first,5)
      return [cx+s*(outer*(width+offset+folds)*armhole-(nip+foreEase)*(.5+.5*outer)),y,cz+front*(depth+offset+folds)*armhole,u,y-(i===4?50:0)+(i===3?4*sin(a+.26*s)*seam:0),ao]
    }
    patch('双片袖 · '+arm.side,fabric,40,Math.ceil((last-first)/6.4),
      (u,v)=>sleeve(PI*(u*2-1),mix(first,last,v)),arm,s<0)
    const cuff=[[241,293,9],null,[102,116,2],[507,562,4],[505,565,4],[339,393,9],[544,564,2],[325,383,5]][i]
    const [a,b,w]=cuff
    const band=(u,v)=>{
      const angle=PI*(u*2-1),y=mix(a,b,v),lip=(1-v)**4+v**4
      const extra=(i===0||i===5)?8*(1-v):0
      const flare=i===0?17*max(0,cos(angle))**4*(1-v):
        i===5?8.2*gauss(angle-.18*s,.53)*(1-v):i===7?3.7*gauss(angle+.5,.67)*(1-v):0
      const p=sleeve(angle,y,w-1.3*lip+extra+sin(PI*v)+flare)
      p[1]+=(i===0||i===5)?7*cos(angle):0
      if(i===0){p[3]=p[1];p[4]=u*450}
      if(i===5||i===7){
        p[1]+=(i===5?4.3:2.7)*sin(2*angle-.52*s)+2.1*cos(3*angle+v*.34+s)
        p[5]*=.98-.14*gauss(v-.09,.09)-.1*gauss(v-.94,.12)
      }
      return p
    }
    patch('翻折袖口 · '+arm.side,i===4?white:i===6?fabric:trim,40,12,band,arm,s<0)
    for(const v of [0,1]){
      patch('袖口翻边',i===4?white:i===6?fabric:trim,40,3,(u,k)=>{
        const p=band(u,v),d=PI*(u*2-1)
        p[0]-=s*cos(d)*(w+4)*k;p[2]-=sin(d)*(w+4)*k;p[1]+=k*(v?2:-2)
        p[5]=1-.55*k
        return p
      },arm)
    }
    if(i===4){
      // Roll the cotton rib over the cut and sew a tapered lining against
      // the wrist. The thumb side needs a deeper return.
      patch('罗纹袖里',white,40,9,(u,k)=>{
        const p=band(u,1),d=PI*(u*2-1)
        const end=sleeve(d,552,-15)
        const t=smooth(k,0,1)
        p[0]=mix(p[0]-s*cos(d)*8,end[0],t)
        p[2]=mix(p[2]-sin(d)*8,end[2],t)
        p[1]+=2+18*k
        p[5]=.48-.35*t
        return p
      },arm,s>0)
    }
    if(i===5)for(const off of [-.29,0,.29]){
      // The tape turns towards the rear over the round of the deltoid,
      // following the arm all the way down to the rolled-up sleeve.
      patch('运动夹克 · 织带',black,4,72,(u,v)=>{
        const d=mix(first+6,a,v)
        const bias=-.165-.12*gauss(d-75,127)+.09*sin(v*PI*1.29+s*.4)
        return sleeve(off+bias+.174*(u-.5),d,2.2)
      },arm,s<0)
    }
    if(i===6){
      for(let j=0;j<3;j++){
        const p=sleeve(-.71,539-j*14,2)
        oval('西服袖扣',gum,p,5.4,5.4,4.9,arm)
      }
    }else if(i===3||i===7)oval('袖扣',gum,band(.401,.48),5,5,5,arm)
  }
  // Underlayers have their own edges. The lining does not close the V of
  // the neckline, so a pendant sits on the sternum rather than the fabric.
  const under=[
    [[1265,137,117,95],[1401,148,108,96,0],[1468,109,83,78,48],[1500,66,64,70,52]],
    null,null,
    [[987,138,99,97],[1050,160,111,111],[1240,159,111,102],[1385,159,111,95],[1433,137,95,83,0],[1465,123,81,77,61],[1495,77,61,67,59]],
    null,
    [[913,185,145,150,12],[975,177,132,137,1],[1038,151,108,103],[1192,149,111,106,0],[1350,145,112,97,45],[1436,125,94,85,56],[1496,69,64,67,52]],
    [[1044,139,104,97],[1146,125,94,89],[1251,126,115,92,0],[1328,143,119,94,23],[1400,136,99,87,41],[1461,121,79,75,49],[1497,70,59,69,52]],
    null
  ][i]
  if(under)panel('内搭',under,i===3?white:trim,'inner',0,29,42)
  if(i===2){
    const vest=[[1128,134,99,94],[1183,138,106,97],[1284,163,135,106],[1310,165,136,105,0],[1360,161,122,100,31],[1412,150,109,92,67],[1454,141,88,84,83],[1479,129,78,75,88],[1494,86,68,72,81]]
    // The back of the vest terminates below the plaid yoke.
    for(const s of [-1,1]){
      const vestPoint=(u,v,extra=0)=>{
        const roof=1494-185*smooth(u,.22,.61)
        const p=shell(vest,s,u,mix(1128,roof,v),2+extra,'inner')
        p[5]*=1-.18*gauss(v-.02,.026)-.17*gauss(u,.023)
        return p
      }
      patch('针织背心',black,48,49,vestPoint,null,s<0)
      patch('罗纹收腰',black,47,5,(u,v)=>vestPoint(u,.039*v,1+sin(v*PI)),null,s<0)
      thread('背心领口包边',gum,along(45,t=>vestPoint(0,t,1.2)),1.7)
    }
    for(let j=0;j<3;j++)oval('包边纽扣',nickel,front(vest,0,1165+j*65,3),5,5,3)
  }
  if(i===6){
    panel('丝缎腰衬',[[989,137,102,98],[1017,142,105,99],[1067,135,101,97],[1092,133,99,95]],swatch('linen',0xb58698),'inner',0,27,9)
    // Pair of bias-cut flaps. Follow the side panel all the way round,
    // including the slight lift of the jacket above the left hip.
    for(const s of [-1,1]){
      function flap(u,v){
        const round=(u**12+(1-u)**12)*v**5
        const y=1090+u*12-v*43+round*7
        const p=shell(cuts,s,.068+.292*u,y,2.5+v*3+1.1*sin(PI*u))
        p[5]*=.87+.13*sin(PI*v)
        return p
      }
      patch('斜盖袋',fabric,24,9,flap,null,s>0)
      thread('嵌线',gum,along(24,t=>flap(t,.021)),1.6)
      thread('盖袋压线',gum,along(24,t=>flap(t,.941)),.6)
    }
  }
  if(i===5){
    panel('松紧腰口',[[985,170,126,131],[1007,171,126,129],[1035,168,121,122]],fabric,'inner',2,34,12)
    for(const s of [-1,1])thread('内衬弧形卷边',plain(0x91accb,.78),
      along(50,u=>shell(under,s,u,915,1.3,'inner')),1.7)
  }

  // Stitched front edges and the roll line of the shirt collar.
  function facing(rows,s,begin,end,width,mat,lift=2,mode='body'){
    return patch('门襟',mat,6,44,(u,v)=>{
      const y=mix(begin,end,v),[,w,,,cut,delta]=section(rows,y)
      const x=s*min(w-1,cut+u*width)+delta
      const p=front(rows,x,y,lift+1.1*sin(PI*u),mode)
      if(i===6&&rows===cuts)p[1]+=gauss(y-1065,69)*s*37*sqrt(max(0,1-(x/w)**2))
      return [...p,u*width,y,.78+.22*sin(PI*u)]
    },null,s<0)
  }
  if(i!==1){
    const row=(i===6||i===5)?under:cuts
    // A folded facing catches a broader highlight than the shirt body.
    const col=i===6?white:i===5?blue:i===7?swatch('poplin',0x313134):trim
    const facingWool=i===6?swatch('suit',0x363438):fabric
    const start=[1310,0,1343,864,1381,1192,1253,1315][i]
    for(const s of [-1,1]){
      if(i!==0)facing(row,s,start,1481,14,col,2,row===under?'inner':'body')
      if(i===0||i===5||i===6)facing(cuts,s,[1291,0,0,0,0,1112,942][i],1488,i===5?5:12,fabric,2)
      const scale=[.995,1,.94,1,.84,.89,.76,1.03][i]
      const point=[1408,0,1398,1406,1414,1401,1403,1382][i]
      // At the notch, the tip turns outward. The horizontal back run keeps
      // its own stripe orientation, continuous with both front returns.
      const inside=[[s*38,1431,104],[s*47,1463,80],[s*54,1501,47],[s*56,1520,20],
        [s*56,1527,-15],[s*44,1529,-44],[s*25,1530,-59],[0,1530,-65]]
      const outside=[[s*119*scale,point,82],[s*104*scale,1447,82],[s*89*scale,1474,66],[s*81*scale,1487,29],
        [s*80*scale,1489,-21],[s*65*scale,1491,-57],[s*40*scale,1490,-77],[0,1490,-82]]
      if(i===7){
        inside[0]=[s*45,1406,109]
        inside[1]=[s*61,1458,94]
        inside[2]=[s*59,1501,48]
        outside[0]=[s*112,1388,91]
        outside[1]=[s*99,1442,83]
        outside[2]=[s*85,1481,70]
        outside[3]=[s*78,1498,29]
        outside[4]=[s*77,1496,-21]
      }
      if(f)for(const p of [...inside,...outside]){p[0]*=.96;p[1]-=4}
      const spline=arr=>new T.CatmullRomCurve3(arr.map(p=>new T.Vector3(...p)))
      const inner=spline(inside),outer=spline(outside)
      function lapel(u,v){
        const a=inner.getPoint(v),b=outer.getPoint(v),p=a.lerp(b,u)
        const tension=i===0?sin(2*PI*u+s*1.25+v*28)*gauss(v-.24,.21)*1.7:
          gauss(v-.13,.22)*sin(PI*u+7*v+s*1.32)*[0,0,1.4,2.3,1.55,1.85,.94,1.27][i]
        const puff=sin(u*PI)*(5+tension),roll=sin(PI*(.55-v))
        const tuck=1-smooth(v,.13,.31)
        if(i===7){
          // Seat the open poplin collar directly on the cut front. The
          // undercollar overlaps the placket and rolls over the shoulder.
          const turn=smooth(v,.207,.30)
          const [,,,,opening]=section(cuts,p.y)
          const x=s*mix(max(abs(p.x),opening+2),abs(p.x),turn)
          const facing=1-smooth(abs(x)-opening,11,19)
          const ease=1-smooth(v,.12,.27)
          const rise=2.7+2.2*facing+1.6*sin(PI*u)*ease
          const seat=front(cuts,x,p.y,rise)[2]
          const y=p.y+turn*puff*.42
          const z=mix(seat,p.z+2.1*sin(u*PI)*roll,turn)
          return [x,y,z,58*u,v*216,.80+.20*u]
        }
        const seat=front(cuts,p.x,p.y,6+3*sin(u*PI))[2]
        const fold=i===0?.86*sin(PI*u)*sin(v*31+4.1*u)+1.4*gauss(u-.22,.13)*gauss(v-.18,.16):0
        // Carry the break line above both layers through the turn.
        const z=i===0?mix(max(seat+3.4,p.z+1.8),p.z,smooth(v,.224,.453))+fold:
          max(mix(p.z,seat,tuck),seat-190*smooth(v,.24,.40))
        return [p.x+s*puff*cos(roll*PI*.5),p.y+puff*.48,z+puff*roll,i===0?v*216:58*u,i===0?u*58:v*216,.84+.16*u]
      }
      patch('翻领',col,i===0?24:18,i===0?78:52,lapel,null,s<0)
      if(i!==1){
        // Fold the underside over a radiused hem, with continuous stripe coordinates.
        const turn=(u,v,h)=>{
          const [x,y,z,a,b]=lapel(u,v)
          const t=smooth(v,.19,.55)
          return [x-s*h*.91,y-h*(.58+.52*t),z-h*(1.25-1.55*t),a,b,.69+.15*u]
        }
        patch('领底',col,18,i===0?64:52,(u,v)=>turn(u,v,1),null,s>0)
        for(const side of [0,1])patch('领边',col,4,i===0?64:52,(w,v)=>{
          const p=turn(side,v,w)
          p[0]+=s*(2*side-1)*.5*sin(PI*w)
          return p
        },null,side===1?s>0:s<0)
        patch('翻折',col,24,3,(u,v)=>turn(u,0,v),null,s>0)
        if(i===7){
          // A narrow, dark seam allowance joins the underside to the
          // placket. The tip doubles back into the shirt, closing the welt.
          patch('领座',col,4,26,(w,v)=>{
            const p=turn(0,.297*v,1)
            const q=shell(cuts,s,.007,p[1]-1)
            return [mix(p[0],q[0],w),mix(p[1],q[1],w),mix(p[2],q[2]-1,w),w*7,v*72,.64]
          },null,s>0)
          patch('领角内折',col,24,3,(u,w)=>{
            const [x,y,z]=turn(u,0,1)
            return [x-s*w*1.5,y+1.5*w,z-5*w,u*62,w*5,.64]
          },null,s>0)
        }
      }
      const piping=plain(i===0||i===4||i===6?0xdedbd8:i===5?0x9bb3cf:i===3?0x89867c:i===7?0x424044:0x382830,.85)
      thread('沿边压线',piping,along(i===0?72:24,v=>lapel(.989,v)),i===0?.41:.85)
      thread('领尖',piping,along(16,u=>lapel(u,0)),i===0?.46:.8)
      if(i===5||i===6){
        const notchLapel=(u,v)=>{
          // Tuck the top of the track jacket under the blue shirt collar.
          const tuck=i===5?smooth(v,.87,1):0
          const y=mix(i===5?1119:1155,i===5?1498:1477,v)-22*tuck
          const [,w,,,a]=section(cuts,y)
          const flare=i===5?mix(8,36,smooth(v,.68,1)):mix(7,77,smooth(v,.015,.73))*(1-.49*smooth(v,.76,1))
          const notch=i===6?27*max(0,1-abs(v-.82)/.042):0
          const x=s*(a+u*(flare-notch))
          const p=front(cuts,s*min(w*.97,abs(x)),min(y,1464),4+3*sin(PI*u))
          // The blazer's roll flattens as it reaches the fastening.
          const spring=smooth(y,1190,1365)
          const roll=i===6?mix(-1.6-2.2*sin(PI*u),4+sin(PI*u)*7.6+3.4*gauss(u-.94,.09),spring):0
          return [x,y,p[2]-smooth(y,1450,1498)*24+roll-8*tuck,x,y,.72+.27*u]
        }
        patch(i===5?'立式风领':'驳领',facingWool,14,72,notchLapel,null,s<0)
        if(i===6){
          // Return the facing to the cut edge of the jacket front.
          patch('驳领折边',facingWool,3,46,(u,v)=>{
            const [x,y,z]=notchLapel(0,v*.67)
            const q=shell(cuts,s,.002,y)
            return [mix(x,q[0],u),mix(y,q[1],u),mix(z,q[2]-.8,u),u*7,y,.67]
          },null,s>0)
          thread('驳领滚边',plain(0x444145,.87),along(68,v=>notchLapel(.988,v)),1.3)
        }
      }
    }
    if(i===7||i===6||i===3||i===5){
      const buttonY=i===7?[1049,1135,1222,1306]:i===3?[911,998,1085,1172,1259,1346]:i===6?[1152]:[1300,1395]
      if(i===7)facing(cuts,1,1014,1318,14,fabric)
      for(const y of buttonY){
        const x=i===3?-(section(cuts,y)[4]+9):i===5?-(section(under,y)[4]+8):0
        const p=front(i===5?under:cuts,x,y,5)
        const d=i===6?9:5
        oval('纽扣',i===7?gum:nickel,p,d,d,2.4)
        if(!low)for(const dx of [-1.4,1.4])oval('扣眼',gum,[p[0]+dx,p[1],p[2]+2.1],.7,.9,.5)
      }
    }
  }
  if(i===1){
    const edge=swatch('linen',0xdfe4d3)
    // Two gathered bias strips turn over the bare shoulder rather than
    // terminating on the frontal edge of the bodice.
    for(const s of [-1,1]){
      function flounce(u,v){
        const a=PI*v
        const t=sin(a),curl=sin(v*29*PI+u*2.4-s*.3)
        const gather=smooth(u,.36,.96)*(.6+.4*t)
        const x=s*(89+17*t+u*(53+14*t)+curl*5*gather+sin(v*13)*2)
        const y=1341+152*t-14*u*u*t+curl*12.6*gather*t
        const z=cos(a)*(89+8*t-40*u+10*curl*gather)+5*t
        return [x,y,z,u*60,v*390,.87+gather*curl*.09]
      }
      patch('抽褶肩带',fabric,11,96,flounce,null,s<0)
      for(const inset of [.09,.69,.98])patch('荷叶边 · 肩带',edge,3,78,(u,v)=>{
        const p=flounce(inset+.043*(u-.5),v)
        p[1]+=1.1*sin(PI*v);p[2]+=1.1*cos(PI*v)
        return p
      },null,s<0)
    }
    for(const s of [-1,1])for(const [y,width] of [[1202,9],[1337,24],[1358,13],[786,8]]){
      patch(y>1250?'领缘抽褶':'抽绳包边',y===1358?edge:fabric,93,6,(u,v)=>{
        const h=y+width*v+sin(u*52)*1.4
        const p=shell(cuts,s,u,h,3+(y>1250?2.55:.5)*sin(u*43*PI+v*1.2))
        if(y>1250)p[1]+=4*sin(PI*27*u)*v
        return p
      },null,s<0)
    }
    const threadMat=plain(0xbec4a7,.79)
    for(const s of [-1,1]){
      thread('束带蝴蝶结',threadMat,[[0,1207,118],[30*s,1217,116],[45*s,1208,114],[33*s,1200,117],[0,1207,118]],2.4)
      thread('束带垂尾',threadMat,[[0,1207,118],[15*s,1192,122],[26*s,1155,124],[(37+s*6)*s,1125+s*10,126]],1.9)
    }
  }
  if(i===3){
    const steel=plain(0xc6c5c7,.29,.62),padding=plain(0x232329,.62),inlay=plain(0x45464a,.38,.45)
    const flex=plain(0x29282a,.54)
    // The two lengths of cable lie on the cotton T-shirt under the flannel.
    thread('耳机 · 插头',inlay,[[-46,1393,121],[-42,1381,119]],2.7)
    const wire=[[ -42,1381,119],[-31,1364,119]]
    for(let n=0;n<=45;n++){
      const h=1347-n*7.37,x=-27+13*sin(n*.146)+n*.53
      wire.push(front(under,x,h,3.0,'inner'))
    }
    thread('耳机 · 耳机线',flex,wire,1.42)
    // The spring band runs behind the collar. Its terminal sections meet
    // the two sliders at the same attachment coordinates.
    function bridge(a,radius=0,h=0){
      // Rest on the back yoke below the collar, rising towards the
      // shoulders before tipping down over the clavicles to the sliders.
      const front=smooth(abs(a),1.1,2.24)
      return [sin(a)*(91+6*front+radius),1476+10*sin(a)**2-18*front+3*sin(a)+h,-cos(a)*(86+15*front+radius)]
    }
    patch('耳机 · 头梁',padding,14,57,(u,v)=>{
      const theta=2*PI*u
      return bridge((v-.5)*4.48,4.7*sin(theta),7.6*cos(theta))
    })
    for(const height of [-5.6,5.6])thread('耳机 · 头梁包边',inlay,along(32,t=>bridge((t-.5)*4.48,3.2,height)),1.1)
    for(const s of [-1,1]){
      const center=new T.Vector3(52*s,1420,116)
      thread('耳机 · 伸缩节',steel,[bridge(s*2.17),bridge(s*2.24),[s*74,1457,88],[s*66,1442,112]],5)
      oval('耳机 · 头梁套管',padding,bridge(s*2.24),9,11,8)
      const axis=new T.Vector3(s*.76,-.02,.65).normalize()
      // Lathed cushion, anodised shell, recess and inset disc.
      for(const [name,mat,path] of [
        ['耳垫',padding,[[-25,19],[-26,28],[-23,35],[-17,38],[-8,38],[-4,36],[-5,18],[-18,16],[-25,19]]],
        ['外罩',steel,[[-6,0],[-6,36],[-5,39],[2,39],[9,36],[13,29],[14,24],[14,0]]],
        ['阻尼圈',gum,[[13,0],[13,25],[15,26],[17,25],[17,18],[16,0]]],
        ['调节片',inlay,[[15,0],[16,18],[18,18],[19,16],[19,0]]]
      ]){
        const g=new T.LatheGeometry(path.map(([a,b])=>new T.Vector2(b/1000,a/1000)),low?20:44)
        g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),axis))
        g.translate(...vec(center.toArray()).toArray())
        mesh('耳机 · '+name,g,mat)
      }
    }
  }
  // Necklace curves are generated from the actual sternum section.
  function chain(hang,mat,radius){
    const chainPoint=t=>{
      const a=(t-.5)*PI*2
      const y=1515-hang*max(0,cos(a))**(i===6||i===2?.85:2.4)
      const [x,,z]=dermis(a,y)
      const dx=cos(a)>0?min(10,gauss(a,.8)*8):6
      if(cos(a)>.01){
        const [,w]=section(neck,y),xx=sin(a)*(f?52:59)
        const frontZ=dermis(asin(min(.995,max(-.995,xx/w))),y)[2]
        return [mix(x,xx,smooth(cos(a),.01,.4)),y,mix(z,frontZ,smooth(cos(a),.01,.4))+radius+4]
      }
      return [x+sin(a)*(radius+dx),y,z+cos(a)*(radius+4)]
    }
    if(i===0){
      // Interleaved oblong cable links, spaced by arc length. One draw, one material.
      const path=new T.CatmullRomCurve3(along(124,chainPoint).slice(0,-1).map(vec),true)
      const loops=2*Math.round(path.getLength()/.0065),segments=low?8:12,sections=low?4:6
      const pos=[],indices=[],axis=new T.Vector3(),cross=new T.Vector3(),radial=new T.Vector3()
      const step=path.getLength()/loops
      for(let k=0;k<loops;k++){
        const p=path.getPointAt(k/loops),tangent=path.getTangentAt(k/loops)
        axis.set(p.x,0,p.z).normalize()
        cross.crossVectors(tangent,axis).normalize()
        axis.crossVectors(cross,tangent).applyAxisAngle(tangent,k%2?1.23:-.34)
        cross.crossVectors(tangent,axis)
        const start=pos.length/3
        for(let j=0;j<segments;j++){
          const a=2*PI*j/segments,x=cos(a),y=sin(a)
          const center=p.clone().addScaledVector(tangent,step*.66*x).addScaledVector(axis,.00122*y)
          radial.copy(tangent).multiplyScalar(.00122*x).addScaledVector(axis,step*.66*y).normalize()
          for(let m=0;m<sections;m++){
            const b=m*PI*2/sections
            const v=center.clone().addScaledVector(radial,.00043*cos(b)).addScaledVector(cross,.00043*sin(b))
            pos.push(...v.toArray())
            const n=start+j*sections,u=start+((j+1)%segments)*sections,next=(m+1)%sections
            indices.push(n+m,u+m,n+next,n+next,u+m,u+next)
          }
        }
      }
      const links=new T.BufferGeometry()
      links.setAttribute('position',new T.Float32BufferAttribute(pos,3))
      links.setIndex(indices);links.computeVertexNormals()
      mesh('项链 · 交织银环',links,plain(0xe9e4da,.245,.82))
    }else thread('项链',mat,along(56,chainPoint).slice(0,-1),radius,null,true)
    return chainPoint
  }
  if(i===0||i===2||i===5){
    const cp=chain(i===0?78:i===2?65:186,i===0?nickel:gum,i===0?1.27:2.6)
    const [x,y,z]=cp(.5)
    if(i!==0){
      oval('吊坠扣环',nickel,[x,y-4,z+3],4,6,4)
      if(i===2){
        // A lenticular heart-shaped locket, extruded on the curved loop.
        patch('心形坠',nickel,36,10,(u,v)=>{
          const a=u*PI*2
          return [x+15*pow(sin(a),3)*v,y-22+v*(13*cos(a)-5*cos(2*a)-2*cos(3*a)-cos(4*a)),z+4+sqrt(1-v*v)*6+v*cos(a)*3]
        })
      }else{
        oval('吊坠 · 包银',nickel,[x,y-21,z+4],15,20,6)
        oval('吊坠 · 石芯',plain(0x6f998e,.31),[x,y-21,z+8],12.2,17,4.1)
      }
    }
  }
  if(i===6){
    const gold=plain(0xc7ac82,.36,.46)
    for(let j=0;j<3;j++){
      const cp=chain(37+12*j,gold,1.23)
      const curve=new T.CatmullRomCurve3(along(71,cp).slice(0,-1).map(vec),true)
      const n=Math.ceil(curve.getLength()/.009),pts=curve.getSpacedPoints(n).slice(0,-1)
      const lat=low?4:7,lon=low?6:10
      const unit=new T.SphereGeometry(.0042,lon,lat),src=unit.attributes.position
      const positions=[],triangles=[]
      for(const p of pts){
        const offset=positions.length/3
        for(let k=0;k<src.count;k++)positions.push(p.x+src.getX(k),p.y+src.getY(k),p.z+src.getZ(k))
        for(const k of unit.index.array)triangles.push(offset+k)
      }
      const beads=new T.BufferGeometry()
      beads.setAttribute('position',new T.Float32BufferAttribute(positions,3))
      beads.setIndex(triangles)
      beads.computeVertexNormals()
      mesh('珍珠颈链',beads,pearl)
      unit.dispose()
    }
    thread('垂饰',gold,[[0,1454,75],[0,1420,91],[0,1395,98],[0,1382,101]],1.05)
    oval('坠珠',pearl,[0,1379,101],5,8,5)
    for(const s of [-1,1])patch('斜袋盖',fabric,12,7,(u,v)=>{
      const x=s*(108+38*u),y=1032+(1-u)*14+29*v
      return [...front(cuts,x,y,4+2*(1-v)),x,y,.8+.2*v]
    },null,s<0)
  }
  if(i===5){
    const tape=plain(0xd4b869,.77),zip=plain(0xb49753,.37,.31)
    for(const s of [-1,1])thread('拉链边',tape,along(27,u=>{
      const y=mix(1116,1470,u),x=s*section(cuts,y)[4]
      return front(cuts,x,y,4)
    }),1.6)
    thread('拉链',zip,[[0,995,125],[0,1034,127],[0,1072,132],[0,1119,124]],1.4)
    oval('拉头',zip,[0,1114,126],5,11,3)
  }
}
