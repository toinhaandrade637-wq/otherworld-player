/* EP07 V49 island portrait, garment, hair and hardware pass.
 * Based on the user-owned EP02 V18 cast. The original metrical skeleton,
 * live grasp, observation and shoe anchors remain in their own joint frames.
 * EP07 adapter follows the native cast IIFE. Original source SHA-256:
 * aae0617030d59b7580f0502db866fb06a579ed4b9583d5d3a8523cea365284b7
 */
/* EP02 / players & residents.  Metres, Y up, local +Z is the actor's gaze.
   All rigid parts are baked into indexed, vertex-coloured meshes per joint.
   The top-level transform belongs to the stage, never to the pose controller. */
(function (global) {
  'use strict';
  const PI = Math.PI, TAU = PI * 2, sin = Math.sin, cos = Math.cos;
  const mix = (a, b, k) => a + (b - a) * k;
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const shape = (x, p) => Math.sign(x) * Math.pow(Math.abs(x), p);
  // Guest and street extras are addressable but do not join the original roster.
  const HEIGHT = Object.freeze(Object.defineProperties({lin:1.75, zhou:1.66, cheng:1.62, ji:1.83, chen:1.80, aye:1.79, granny:1.55, mechanic:1.595, dyer:1.595, kid:1.19, pupil:1.64}, {
    xu:{value:1.68}, porter:{value:1.70}, school:{value:1.40}
  }));
  const BIB = Object.freeze({lin:1, aye:2, zhou:3, chen:4, cheng:5, ji:6});
  const piping=0xce2939, silver=0xd4dee3, graphite=0x232932;
  //                complexion / hair / shell / trousers / facing / shoe / shoulder / seed
  const COSTUME = {
    lin:      ['林序',   0xe8b898,0x20262d,0x788691,0x394652,0xc6d1d6,0x3a4551, .164, .1],
    zhou:     ['周之之', 0xf0bb9b,0x382720,0xf0e4d0,0xb99a7d,0xdab896,0xe6d4bd, .150,4.4],
    cheng:    ['程希',   0xeec0a6,0x1d1b24,0x211f29,0x28242f,0x992038,0x221e26, .149,1.5],
    ji:       ['纪衡',   0xdf9d72,0xb72922,0xa33422,0x552f2b,0xd57934,0x9b3525, .190,2.7],
    chen:     ['陈默',   0xe3ae8d,0x161d27,0x182b43,0x191f2c,0x38618a,0x172337, .171,5.9],
    aye:      ['阿野',   0xbd7850,0x231d1e,0x211f24,0x252428,0xb51f2c,0x181a20, .178,3.5],
    xu:       ['徐主任', 0xdca889,0x211f22,0x191b21,0x15161c,0xe4e1d9,0x16171a, .159, .3],
    granny:   ['老太太', 0xd59779,0x89807b,0x814459,0x403b44,0xe3bb87,0x4f383f, .156,1.8],
    dyer:     ['茶铺住户',0xd7996a,0x432a22,0x437c76,0x4b3642,0xd79251,0x482816, .164,3.5],
    mechanic: ['修泵婆婆',0xca8a61,0x978f88,0x376693,0x384958,0x93b5c0,0x513b2d, .164,4.1],
    kid:      ['孩子',   0xf5b88c,0x302423,0xf4e5b8,0x376574,0xbc752f,0x89542e, .147, .8],
    pupil:    ['学徒',   0xd6966f,0x292122,0x4c769d,0x35465b,0x98b4bd,0x624b3a, .160,2.1],
    porter:   ['码头工人',0xbb7755,0x342a28,0xede8d7,0x474c50,0x999487,0x29393f, .182,3.9],
    school:   ['小学生', 0xe3a783,0x251f21,0xeee8d6,0x3c506e,0x466787,0x2f485c, .150,1.3]
  };
  const ink = 0x202831, strap = 0x28353f, brass = 0xc98d4e, metal = 0xb6c0be, ivory = 0xf3ebdb;

  function createCast(K) {
    const T = K.T, V = T.Vector3, M = T.Matrix4, Q = T.Quaternion;
    const colors = new Map(), stock = new Map();
    // Small local-metre woven normal relief, not painted-on noise or glossy plastic.
    // A tile describes actual cloth warp/weft; geometric tailoring supplies its silhouette.
    const weaveSize=128, weaveBytes=new Uint8Array(weaveSize*weaveSize*4);
    for(let y=0;y<weaveSize;y++)for(let x=0;x<weaveSize;x++){
      const u=x/weaveSize*8*TAU,v=y/weaveSize*8*TAU;
      // Twill relief: one yarn crosses over the other in each staggered
      // intersection, producing cloth's oblique weave, not circular noise.
      const crossover=.5+.5*cos((u-v)*.5);
      const warp=Math.pow(.5+.5*cos(u+.14*cos(v)),2.1);
      const weft=Math.pow(.5+.5*cos(v+.12*cos(u)),2.1);
      const thread=.64*Math.max(warp*(.51+.49*crossover),weft*(1-.49*crossover));
      const nap=.028*sin(x*2.13+y*1.77)*sin(y*1.91-x*.83);
      const value=Math.round(112+80*(thread+nap));
      const i=4*(y*weaveSize+x);weaveBytes[i]=weaveBytes[i+1]=weaveBytes[i+2]=value;weaveBytes[i+3]=255;
    }
    const weave=new T.DataTexture(weaveBytes,weaveSize,weaveSize,T.RGBAFormat,T.UnsignedByteType);
    weave.wrapS=weave.wrapT=T.RepeatWrapping;weave.magFilter=T.LinearFilter;weave.minFilter=T.LinearMipmapLinearFilter;weave.generateMipmaps=true;weave.needsUpdate=true;
    const cloth = new T.MeshPhysicalMaterial({color:0xffffff,vertexColors:true,roughness:.87,metalness:0,side:T.DoubleSide,bumpMap:weave,bumpScale:.00055,sheen:.28,sheenColor:0xffffff,sheenRoughness:.87});
    const skinMat=new T.MeshPhysicalMaterial({color:0xffffff,vertexColors:true,roughness:.67,metalness:0,clearcoat:.055,clearcoatRoughness:.44,side:T.DoubleSide});
    skinMat.userData.ep07Skin=true;
    const strandSize=128,strandBytes=new Uint8Array(strandSize*strandSize*4);
    for(let y=0;y<strandSize;y++)for(let x=0;x<strandSize;x++){
      const u=x/strandSize*TAU,v=y/strandSize*TAU;
      const phase=u+.0019*sin(v)+.0011*sin(2*v+.3);
      const h=Math.round(128+28*cos(12*phase)+9*cos(23*phase+.4)+4*cos(37*phase-.7));
      const i=4*(y*strandSize+x);strandBytes[i]=strandBytes[i+1]=strandBytes[i+2]=h;strandBytes[i+3]=255;
    }
    const strandMap=new T.DataTexture(strandBytes,strandSize,strandSize,T.RGBAFormat,T.UnsignedByteType);
    strandMap.wrapS=strandMap.wrapT=T.RepeatWrapping;strandMap.magFilter=T.LinearFilter;strandMap.minFilter=T.LinearMipmapLinearFilter;
    strandMap.generateMipmaps=true;strandMap.repeat.set(2.4,.68);strandMap.needsUpdate=true;
    const hairMat=new T.MeshStandardMaterial({color:0xffffff,vertexColors:true,roughness:.69,metalness:0,side:T.DoubleSide,bumpMap:strandMap,bumpScale:.000085});
    hairMat.userData.ep07Hair=true;
    const shoeMat=new T.MeshStandardMaterial({color:0xffffff,vertexColors:true,roughness:.81,metalness:0,side:T.DoubleSide});
    // Silver wire and machined trim get a separate highlight from cloth and skin.
    const hardware = new T.MeshStandardMaterial({color:0xffffff, vertexColors:true, roughness:.31, metalness:.44, side:T.DoubleSide});
    const lamps = [0x273639, 0x5fddff, 0xffca51, 0xff3025].map(color => new T.MeshBasicMaterial({color, toneMapped:false}));
    const color = c => {
      if (!colors.has(c)) colors.set(c, new T.Color(c));
      return colors.get(c);
    };
    const tint = (c, f) => color(c).clone().multiplyScalar(f).getHex();
    // A loft row is [height, halfWidth, halfDepth, offsetX, offsetZ, value].
    // Adjacent profiles share their vertices; seams and hems have their own normals.
    class Part {
      constructor() { this.p = []; this.c = []; this.i = []; this.s = []; this.skinColor = null; }
      v(x,y,z,c,k=1) {
        const q = color(c), i = this.p.length/3;
        this.p.push(x,y,z); this.c.push(q.r*k,q.g*k,q.b*k); this.s.push(c===this.skinColor||this.skinVariants?.has(c)?1:0); return i;
      }
      link(a,b,n) {
        for (let j=0; j<n; j++) {
          const m=(j+1)%n;
          this.i.push(a+j,a+m,b+j, a+m,b+m,b+j);
        }
      }
      end(a,n,rev) {
        for (let j=1;j<n-1;j++) {
          if (rev) this.i.push(a,a+j+1,a+j); else this.i.push(a,a+j,a+j+1);
        }
      }
      loft(rows,c,n=12,p=1,ends=true) {
        let old;
        for (let k=0; k<rows.length; k++) {
          const [y,w,d,x=0,z=0,l=1]=rows[k], start=this.p.length/3;
          for (let j=0; j<n; j++) {
            const a=j*TAU/n;
            this.v(x+w*shape(sin(a),p), y, z+d*shape(cos(a),p), c, l);
          }
          if (k) this.link(old,start,n); else if (ends) this.end(start,n,true);
          old=start;
        }
        if (ends) this.end(old,n,false);
      }
      // Low-poly ellipsoids are used only for small soft details, not body segments.
      oval(x,y,z,w,h,d,c,n=8,r=5) {
        const rows=[];
        for (let j=0; j<=r; j++) {
          const a=(j/r-.5)*3.08, b=cos(a);
          rows.push([y+h*sin(a),w*b,d*b,x,z,.9+.1*sin(a)]);
        }
        this.loft(rows,c,n,1,false);
      }
      tab(x,y,z,w,h,d,c,b=.002) {
        const a=w*.5,t=h*.5,u=d*.5, f=Math.min(b,t*.7,a*.5,u*.8);
        this.loft([[y-t,a-f,u-f,x,z,.78],[y-t+f,a,u,x,z],[y+t-f,a,u,x,z],[y+t,a-f,u-f,x,z,1.1]], c,8,.22);
      }
      patch(points,c,k=1) {
        const a=this.p.length/3;
        for (const p of points) this.v(p[0],p[1],p[2],c,k);
        this.end(a,points.length,false);
      }
      ribbon(path,half,c,axis=0) {
        for (let j=0; j<path.length; j++) {
          const p=path[j], a=this.p.length/3, w=p[3] || half;
          for (const f of [-1,1]) this.v(p[0]+(axis===0?w*f:0),p[1]+(axis===1?w*f:0),p[2]+(axis===2?w*f:0),c,f>0?.95:1);
          if (j) this.i.push(a-2,a-1,a, a-1,a+1,a);
        }
      }
      // Radius may be overridden at a path vertex. Parallel-transport the section.
      tube(points,r,c,n=5,closedEnds=false,hairFlow=false) {
        const d=new V(),u=new V(),v=new V(); let prev;
        for (let j=0; j<points.length; j++) {
          const a=points[Math.max(0,j-1)],b=points[Math.min(j+1,points.length-1)],p=points[j];
          d.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize();
          if (!j) { if (Math.abs(d.y)<.82) u.set(0,1,0); else u.set(1,0,0); }
          u.addScaledVector(d,-u.dot(d)).normalize();
          if (u.lengthSq()<.1) u.set(0,0,1).cross(d).normalize();
          v.crossVectors(d,u);
          const first=this.p.length/3, rad=p[3]===undefined?r:p[3];
          for (let i=0;i<n;i++) {
            const a=TAU*i/n,t=j/Math.max(1,points.length-1);
            // Broad coherent longitudinal locks plus smaller connected channels.
            // Transport follows the sculpted strand direction, not world-space noise.
            const phase=a+.42*sin(t*PI)+.21*t;
            const lock=cos(5*phase+.43*sin(3*phase)),rib=cos(9*phase-.37*sin(2*phase));
            const fade=clamp(rad/.012,0,1)*(.65+.35*sin(PI*t));
            const dr=hairFlow?fade*Math.min(.00115,rad*.065)*(.72*lock+.28*rib):0;
            const x=(rad+dr)*cos(a),y=(rad+dr)*sin(a);
            const tone=hairFlow?1+fade*(.075*lock+.025*rib):1;
            this.v(p[0]+u.x*x+v.x*y, p[1]+u.y*x+v.y*y, p[2]+u.z*x+v.z*y, c,tone);
          }
          if (j) this.link(prev,first,n); else if (closedEnds) this.end(first,n,true);
          prev=first;
        }
        if (closedEnds) this.end(prev,n,false);
      }
      hairTube(points,r,c,n=8,closedEnds=false) {
        if(points.length<3||r<.004)return this.tube(points,r,c,n,closedEnds);
        const curve=new T.CatmullRomCurve3(points.map(p=>new V(p[0],p[1],p[2])),false,'centripetal');
        const sampled=[];
        for(let k=0;k<=(points.length-1)*3;k++){
          const t=k/3,j=Math.min(points.length-2,Math.floor(t)),f=t-j;
          const q=curve.getPoint(t/(points.length-1));
          sampled.push([q.x,q.y,q.z,mix(points[j][3]??r,points[j+1][3]??r,f)]);
        }
        // Slightly rounded cross-section, no flyaway additions or new silhouettes.
        return this.tube(sampled,r,c,Math.max(24,n),closedEnds,true);
      }
      shellLoft(rows,c,n,p,join) {
        if(!join)return this.loft(rows,c,n,p);
        // Store original shell profile only. Distinct cuffs, badges, skin and
        // all other local detail keep their original geometry and transforms.
        this.shell={rows,c,n,p};
      }
      geometry() {
        const geo=new T.BufferGeometry();
        const uv=[];
        // Cylindrical textile coordinates are measured in metres. A small seam
        // at the back of a garment is less visible than stretched x/z noise.
        for(let i=0;i<this.p.length;i+=3){const x=this.p[i],y=this.p[i+1],z=this.p[i+2];uv.push((Math.atan2(x,z)/TAU)*Math.max(.18,TAU*Math.hypot(x,z))/.032,y/.032);}
        geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
        geo.setAttribute('epSkin',new T.Float32BufferAttribute(this.s,1));
        const folds=new Float32Array(this.s.length);
        if(this.waist){
          for(let i=this.waist[0];i<this.waist[1];i++){
            const x=this.p[3*i],y=this.p[3*i+1];
            folds[i]=(.22+.60*Math.abs(x)/.17)*Math.exp(-(((y-.149)/.090)**2));
          }
        }
        geo.setAttribute('epFold',new T.BufferAttribute(folds,1));
        geo.setAttribute('position',new T.Float32BufferAttribute(this.p,3));
        geo.setAttribute('color',new T.Float32BufferAttribute(this.c,3));
        if(this.blink) {
          const motion=new Float32Array(this.p.length);
          for(const [idx,dY,dZ,t] of this.blink) {
            motion[3*idx+1]=dY*(1-t);
            motion[3*idx+2]=dZ*(1-t*t);
          }
          geo.morphTargetsRelative=true;
          geo.morphAttributes.position=[new T.Float32BufferAttribute(motion,3)];
        }
        geo.setIndex(this.i); geo.computeVertexNormals(); geo.computeBoundingSphere(); if(this.shell)geo.userData.jointShell=this.shell;
        return geo;
      }
    }
    function mesh(parent,key,draw,material=cloth) {
      if (!stock.has(key)) { const b=new Part(); draw(b); stock.set(key,b.geometry()); }
      const obj=new T.Mesh(stock.get(key),material);
      obj.name=key; obj.castShadow=material.isMeshStandardMaterial; obj.receiveShadow=material.isMeshStandardMaterial;
      parent.add(obj); return obj;
    }
    // Local sections along the face. Jaw, orbital shelf, cheek and chin are distinct.
    const skull=[
      [0,.015,.018,0,.047,.81],[.008,.039,.037,0,.033,.88],[.027,.055,.057,0,.019,.94],
      [.052,.067,.074,0,.006,1],[.080,.075,.082,0,.003,1.03],[.095,.077,.084,0,.001,1],
      [.107,.077,.0835,0,.000,.94],[.119,.078,.088,0,.000,1.01],[.148,.080,.092,0,-.003],
      [.176,.077,.088,0,-.006],[.202,.061,.071,0,-.009],[.218,.038,.046,0,-.010],[.225,.009,.013,0,-.01]
    ];
    // EP07 V49. The eye and ear sockets remain in the original rig's local
    // metres. Sculpt the bridge, ala, chin and cheeks on one continuous mesh.
    // A reduced chin-to-crown distance gives a seven-head standing silhouette.
    function islandPortrait(b,o) {
      const {id,skin,hair,girl}=o;
      const strong=id==='aye'||id==='ji', jaw=strong?1.07:id==='cheng'?.89:id==='zhou'?.95:id==='chen'?.98:1;
      const bridge=id==='lin'?1.09:girl?.92:1;
      const sections=[
        [.015,.006,.012,.040],[.017,.022,.022,.043],[.023,.033,.036,.035],
        [.035,.047,.052,.022],[.050,.059,.069,.009],[.064,.066,.078,.003],
        [.080,.071,.082,.001],[.093,.073,.083,.000],[.106,.074,.083,.000],
        [.119,.075,.086,.000],[.144,.076,.091,-.004],[.172,.072,.087,-.007],
        [.200,.058,.068,-.010],[.218,.037,.044,-.010],[.224,.008,.013,-.010]
      ];
      function section(y){
        let k=1;while(k<sections.length-1&&y>sections[k][0])k++;
        const a=sections[k-1],z=sections[k],u=clamp((y-a[0])/(z[0]-a[0]),0,1);
        const contour=i=>{
          const m=(j)=>{const l=sections[Math.max(0,j-1)],r=sections[Math.min(sections.length-1,j+1)];
            return (r[i]-l[i])/(r[0]-l[0]);};
          return mix(a[i],z[i],u*u*(3-2*u))+(z[0]-a[0])*u*(1-u)*((1-u)*m(k-1)-u*m(k));
        };
        // Recess the unseen skull beneath the asymmetrical crown.
        const inset=1-.20*clamp((y-.153)/.052,0,1);
        return [contour(1)*mix(jaw,1,clamp((y-.042)/.039,0,1))*inset,contour(2)*inset,contour(3)];
      }
      const bell=(x,y)=>Math.exp(-x*x-y*y);
      function relief(x,y){
        x=Math.abs(x);
        return .0036*bell((x-.043)/.018,(y-.085)/.014)   // malar plane
              -.00145*bell((x-.033)/.021,(y-.105)/.010)   // orbit
              +.0023*bell((x-.030)/.024,(y-.121)/.009)
              +.0028*bell(x/.020,(y-.028)/.008)
              +.0028*bell(x/.023,(y-.048)/.012)
              -.0014*bell(x/.011,(y-.037)/.004)
              +.0016*bell((x-.004)/.003,(y-.057)/.007)
              +bridge*(.0105*bell(x/.010,(y-.090)/.025)+.0116*bell(x/.010,(y-.073)/.009)
                      +.0065*bell((x-.0105)/.0055,(y-.070)/.005)+.0033*bell(x/.004,(y-.065)/.005));
      }
      function front(x,y) {
        const [w,d,z]=section(y);
        return z+d*Math.pow(Math.max(0,1-Math.pow(Math.abs(x)/w,2.38)),1/2.38)+relief(x,y);
      }
      // Concentrate samples in the centre of the face. The rear is covered by hair.
      const n=76,steps=56,levels=[.015,.017,.019,.022,.026,.030,.034,.037,.040,.043,.046,.049,.052,.055,.058,.061,.063,.065,.067,.069,.071,.073,.075,.077,.080,.083,.087,.091,.095,.098,.101,.104,.107,.110,.113,.116,.120,.125,.131,.139,.149,.162,.176,.190,.202,.211,.218,.224];
      let prev;
      for(const y of levels){
        const [w,d,z]=section(y),first=b.p.length/3;
        for(let j=0;j<n;j++){
          const a=(j<=steps?j/steps:1+(j-steps)/(n-steps))*PI-PI/2;
          const x=w*sin(a),q=Math.pow(Math.max(0,1-Math.pow(Math.abs(sin(a)),2.38)),1/2.38);
          const v=j<=steps?z+d*q+relief(x,y):z-d*q;
          const ax=Math.abs(x),ambient=j<=steps?
            1-.22*bell((ax-.033)/.024,(y-.108)/.012)-.17*bell(ax/.016,(y-.064)/.004)
             -.12*bell(ax/.022,(y-.039)/.004)-.12*bell(ax/.064,(y-.155)/.020):.9;
          b.v(x,y,v,skin,ambient);
        }
        if(prev===undefined)b.end(first,n,true);else b.link(prev,first,n);
        prev=first;
      }
      b.end(prev,n,false);
      const crease=tint(skin,.59),lash=tint(hair,.38),brow=id==='ji'?0x60231b:tint(hair,.84);
      const moves=[];
      for(const s of [-1,1]){
        b.oval(s*.0735,.086,-.004,.0108,.024,.014,skin,12,7);
        b.oval(s*.080,.088,.000,.0055,.014,.009,crease,10,5);
        b.tube([[s*.080,.071,.005,.0017],[s*.083,.084,.008],[s*.082,.102,.006],[s*.078,.105,.001,.0007]],.0023,skin,6);
        if(id==='zhou')b.oval(s*.077,.065,.001,.003,.004,.0028,ivory,8,5);
        const nose=[[.004,.066,.00035],[.007,.0666,.001],[.010,.0674,.0009],[.0116,.0685,.0002]];
        b.tube(nose.map(([x,y,r])=>[s*x,y,front(x,y)+.00015,r]),.0006,tint(skin,.21),6);
        const dy=id==='cheng'?.0022:id==='chen'?-.0005:girl?.0014:.0006;
        const half=girl?.0154:.0148,aperture=id==='chen'?.0042:girl?.0057:.005;
        const ey=.105,ex=.032;
        const lids=u=>{
          const x=ex+u*half,curve=Math.max(0,1-u*u),base=ey+u*dy;
          const hi=base+aperture*curve*(1-.25*u),lo=base-aperture*.71*curve;
          const z=front(x,base)+.00060+.00253*curve;
          return [x,hi,lo,z,curve];
        };
        // Sclera follows the orbital curvature. Iris and pupil are cropped
        // against the same two eyelid arcs, including in three-quarter view.
        const N=20;
        function eyeBand(r,colour,offset,tone){
          let a;
          for(let j=0;j<=N;j++){
            const u=(j/N*2-1)*Math.min(1,r/half),[x,hi,lo,z]=lids(u);
            const h=Math.sqrt(Math.max(0,r*r-(x-ex)**2)),height=ey+.00055;
            const i=b.p.length/3;
            for(let k=0;k<4;k++){
              const y=mix(Math.max(lo,height-h),Math.min(hi,height+h),k/3);
              b.v(s*x,y,z+offset-.0004*((y-ey)/aperture)**2,colour,tone[k]);
            }
            if(j)for(let k=0;k<3;k++){
              const l=a+k,m=i+k;
              if(s>0)b.i.push(l,m,m+1,l,m+1,l+1);else b.i.push(l,m+1,m,l,l+1,m+1);
            }
            a=i;
          }
        }
        eyeBand(.018,0xded2c6,0,[.77,1,.92,.54]);
        eyeBand(.0059,0x211a19,.0002,[.72,1,1,.68]);
        eyeBand(.0052,0x57392b,.00036,[.88,1.22,.83,.41]);
        eyeBand(.0032,0x171315,.00053,[.82,.95,.88,.78]);
        b.oval(s*ex-.0016,ey+.0016,lids(-s*.0016/half)[3]+.00068,.00075,.00068,.00018,0xf4ead7,7,3);
        // Fleshy margins fill the space between the eyeball and bone. Only the
        // upper margin and its fine lash edge move. No scaling of the iris.
        const upper=[],lower=[],fold=[];
        for(let j=0;j<=N;j++){
          const u=j/N*2-1,[x,hi,lo,z,c]=lids(u);
          upper.push([s*x,hi,z+.0009,.0002+(girl?.00095:.00073)*c]);
          lower.push([s*x,lo,z+.00035,.00016+.00042*c]);
          fold.push([s*x,hi+.0038*c,front(x,hi+.0038*c)+.00125*c,.0001+.00022*c]);
          for(const sign of [-1,1]){
            const i=b.p.length/3;
            for(let k=0;k<=3;k++){
              const t=k/3,edge=sign>0?hi:lo,y=edge+sign*(.002+.0085*c)*t;
              const home=front(x,y)-.00015,depth=mix(z+.0006,home,1-(1-t)**2)+.00035*c*sin(t*PI);
              const idx=b.v(s*x,y,depth,skin,k===0?.72:k===1?.93:.98);
              if(sign>0)moves.push([idx,mix(lo,hi,.018)-hi,z+.0014-depth,t]);
            }
            if(!j)continue;
            for(let k=0;k<3;k++){
              const l=i-8+k,m=i+k;
              if(s*sign>0)b.i.push(l,m,m+1,l,m+1,l+1);else b.i.push(l,m+1,m,l,l+1,m+1);
            }
          }
        }
        b.tube(lower,.00065,crease,5);
        b.tube(fold,.00035,tint(skin,.53),4);
        const start=b.p.length/3;
        b.tube(upper,.00091,lash,6);
        for(let j=0;j<=N;j++){
          const [,hi,lo]=lids(j/N*2-1);
          for(let k=0;k<6;k++)moves.push([start+6*j+k,(lo-hi)*.982,.0008,0]);
        }
        const arch=[],browPitch=id==='chen'?-.002:id==='aye'?.0018:id==='lin'?.0011:0;
        for(let j=0;j<=13;j++){
          const t=j/13,x=.015+.039*t,y=.119+browPitch*(t*2-1)+.0034*sin(t*PI*.81)+(girl?.003:0)+(id==='cheng'?-s*.0014:0)-.0048*t*t*t*t;
          arch.push([s*x,y,front(x,y)+.00028,(.00015+(strong?.0028:.00215)*Math.pow(sin(PI*(.12+.88*t)),.77))]);
        }
        b.tube(arch,.0018,brow,7);
        for(let j=0;j<10;j++){
          const p=arch[j],q=arch[j+2];
          b.tube([[p[0],p[1]-p[3],p[2],.00026],[(p[0]+q[0])*.5,q[1],q[2]+q[3],.00029],[q[0],q[1]+q[3]*1.17,q[2],.00005]],.00024,tint(brow,1.6),3);
        }
      }
      b.blink=moves;
      const lip=girl?0xaa6057:tint(skin,.56),lowerLip=girl?0xc97e72:tint(skin,.89);
      const smile=id==='ji'?.0017:id==='zhou'?.0016:id==='chen'?-.001:0;
      const line=[];
      for(let j=0;j<=26;j++){
        const u=j/13-1,x=u*(girl?.0205:.0224),c=1-u*u,y=.0477+smile*u*u+.00034*cos(u*PI*1.68)*c;
        const cupid=.0035*c*(1-.46*bell(u/.23,0));
        const start=b.p.length/3;
        for(let k=-3;k<=3;k++){
          const v=k/3,h=y+(v<0?.004*c:cupid)*v;
          b.v(x,h,front(x,h)+.00025+c*(.0019+.0007*sin(Math.abs(v)*PI)-.0018*v*v),k>0?lip:lowerLip,k===0?.39:k<0?1:.86);
          if(j&&k>-3){const p=start+k+3;b.i.push(p-8,p-1,p,p-8,p,p-7);}
        }
        line.push([x,y,front(x,y)+.00048+c*.00186,.00017+.00027*c]);
      }
      b.tube(line,.00045,0x552e2a,5);
      if(id==='aye'){
        const scar=[[-.054,.087,.0003],[-.045,.079,.001],[-.041,.074,.00082],[-.031,.070,.0002]];
        b.tube(scar.map(([x,y,r])=>[x,y,front(x,y)+.00026,r]),.001,0xdf9975,6);
      }
    }
    function face(b,o) {
      if(o.player)return islandPortrait(b,o);
      const {id,skin,hair,girl,old,kid}=o;
      const blush=tint(skin,.77), mouth=old?0x844f44:girl?0xa45651:0x844939, lid=old?0x604941:0x3c2e2d;
      const jaw=(id==='ji'||id==='chen'||id==='mechanic')?1.065:girl?.942:1;
      b.loft(skull.map((p,i)=>[p[0],p[1]*(i<4?jaw:1),...p.slice(2)]),skin,o.player?40:24,.82);
      const ey=.105+(kid?-.004:0), inv=girl?.0015:0;
      for (const s of [-1,1]) {
        b.oval(s*.076,.086,-.005,.011,.026,.014,skin,8,4);
        b.oval(s*.083,.087,-.000,.005,.015,.009,blush,6,3);
        if(id==='zhou'||id==='xu') b.oval(s*.080,.065,.001,.0036,.0045,.0035,id==='xu'?silver:ivory,6,3);
        // The inner and outer corners wrap the orbital plane; fine dark upper lid.
        const live=o.player, upper=live?(id==='chen'?.005:.0069):.0045;
        const tilt=id==='cheng'?.003:id==='chen'?-.001:inv, eye=live?.0064:.0046;
        const corner=[s*.015,ey-.001,.0847], out=[s*.051,ey+tilt,.0714];
        b.patch([corner,[s*.026,ey+upper,.0848],[s*.039,ey+upper,.0817],out,[s*.038,ey-upper*.71,.082],[s*.028,ey-upper*.80,.0842]],0xfff2e3);
        b.oval(s*.032,ey+.0006,.0838,eye,eye,.0022,0x442c26,16,7);
        b.oval(s*.032,ey+.001,.0856,eye*.57,eye*.72,.0013,0x191820,12,6);
        b.oval(s*.032-.0021,ey+.003,.0871,eye*.22,eye*.22,.0006,0xfffcf2,6,3);
        b.tube([corner,[s*.026,ey+upper,.0856],[s*.037,ey+upper+.0006,.0838],[s*.046,ey+upper*.58,.078],[s*.053,ey+tilt,.071,.00025]],girl?.00155:.00123,lid,7);
        if(o.player){
          const warm=tint(skin,.78);
          b.tube([[s*.017,ey-.001,.0848,.00025],[s*.027,ey-upper*.72,.0845,.00065],[s*.038,ey-upper*.66,.0822,.0007],[s*.049,ey+tilt*.47,.074,.00022]],.00065,warm,5);
          // Small crease inside an existing orbital envelope, no painted circles.
          b.tube([[s*.021,ey-.009,.082,.0002],[s*.033,ey-.010,.0828,.00045],[s*.044,ey-.006,.0784,.00018]],.00045,tint(skin,.88),4);
        }
        const lifted=(id==='zhou'&&s===1)||(id==='cheng'&&s===-1), arch=lifted?.005:id==='ji'?.003:0;
        const firm=id==='aye'||id==='lin', brow=firm?.0031:.00255;
        b.tube([[s*.018,ey+(firm?.014:.017),.0877,brow*.70],[s*.033,ey+.019+arch,.0858,brow],[s*.045,ey+.019+arch,.0817,brow*.84],[s*.055,ey+.0146+arch,.074,.00045]],.002,old?0x665351:id==='ji'?0x742a20:tint(hair,.72),5);
        if(id==='xu') b.tube([[s*.029,.093,.084,.0003],[s*.042,.093,.080,.0009],[s*.052,.096,.073,.0002]],.0007,blush,4);
        if (old) {
          b.tube([[s*.024,.094,.084,.00025],[s*.034,.092,.082],[s*.048,.094,.076,.00015]],.00078,blush,4);
          b.tube([[s*.018,.067,.086],[s*.025,.055,.080],[s*.028,.042,.076,.0002]],.00076,blush,4);
        }
      }
      // Narrow bridge and softly projecting nasal tip rather than a separate button.
      b.loft([[.064,.005,.005,0,.083,.82],[.068,.011,.008,0,.087,.94],[.073,.009,.0105,0,.089,1.03],[.087,.006,.008,0,.0865],[.110,.005,.004,0,.0825],[.121,.004,.002,0,.085]],skin,8,.86);
      for (const s of [-1,1]) b.tube([[s*.006,.067,.093],[s*.009,.067,.092]],.00081,0x804c3a,4);
      const smile=id==='ji'?.005:id==='zhou'?.003:id==='chen'?-.002:0;
      b.tube([[-.019,.046+smile,.078,.0004],[-.010,.045,.081,.0012],[0,.0456,.082,.0015],[.010,.045,.081,.0012],[.019,.046+smile+(id==='aye'?.003:0),.078,.0004]],.001,mouth,5);
      if(id==='aye') {
        // A healed pale seam, well below the right eye, with a darker lip.
        b.tube([[-.054,.087,.068,.0004],[-.045,.079,.075,.0020],[-.041,.074,.077,.0017],[-.031,.070,.081,.0004]],.0016,0x90563c,5);
        b.tube([[-.053,.087,.069,.0003],[-.044,.080,.076,.0014],[-.041,.075,.078,.0012],[-.030,.071,.082,.0003]],.0014,0xe3ac82,5);
      }
      b.tube([[-.012,.042,.080,.0005],[0,.0418,.0812,.0015],[.012,.042,.080,.0005]],.001,tint(skin,.80),4);
    }
    // The pump fitter reads through the lower half of the lens; the eyes stay
    // visible through an open rim. The bent temple goes all the way to the ear.
    function readingGlasses(b) {
      const bronze=0x82522d;
      for(const s of [-1,1]){
        const ring=[];
        for(let i=0;i<=20;i++){
          const a=TAU*i/20,x=.0355+.0295*shape(cos(a),.8);
          ring.push([s*x,.099+.0173*shape(sin(a),.87),.106-.159*x+.002*sin(a)]);
        }
        b.tube(ring,.00245,bronze,6);
        b.tube([[s*.011,.112,.105],[s*.022,.116,.105],[s*.044,.116,.102],[s*.058,.112,.099]],.0012,0xe6bd79,5);
        b.tube([[s*.063,.106,.097],[s*.073,.109,.082],[s*.085,.107,.032],[s*.085,.108,-.003],[s*.082,.09,-.016]],.0022,bronze,6);
        b.tab(s*.065,.107,.096,.009,.006,.006,brass,.001);
        b.tube([[s*.083,.095,-.013],[s*.088,.052,-.018],[s*.085,.017,-.054],[s*.055,.008,-.094],[0,.013,-.103]],.0016,0x5c4030,5);
      }
      b.tube([[-.009,.103,.105],[0,.108,.107],[.009,.103,.105]],.0024,bronze,6);
    }
    function frames(b,id) {
      const lin=id==='lin', antique=id==='granny', rim=antique?0xb27c47:silver;
      const round=lin?.53:antique?.98:.78;
      for(const s of [-1,1]) {
        const ring=[];
        for(let i=0;i<=20;i++) {
          const a=i*TAU/20, x=.035+.028*shape(cos(a),round);
          ring.push([s*x,.104+.017*shape(sin(a),round),.099-.128*x]);
        }
        b.tube(ring,lin?.00127:.00175,rim,7);
        if(lin){
          b.tube([[s*.007,.102,.098],[s*.009,.100,.096],[s*.011,.095,.094],[s*.011,.094,.089]],.0009,metal,6);
          b.oval(s*.012,.094,.090,.002,.0048,.0018,0xab8d75,8,4);
          b.tube([[s*.065,.107,.091],[s*.065,.115,.091]],.00185,graphite,7,true);
        }
        b.tube([[s*.062,.111,.091],[s*.070,.111,.086],[s*.083,.112,.033],[s*.084,.110,.002],[s*.081,.096,-.014]],.0021,rim,6);
        b.tab(s*.064,.111,.092,.008,.006,.005,antique?brass:0xf6fcff,.001);
        if(!antique) b.tube([[s*.012,.117,.098,.0003],[s*.035,.121,.096,.0013],[s*.055,.120,.093,.0003]],.001,0xffffff,4);
      }
      b.tube([[-.008,.108,.098],[0,.112,.100],[.008,.108,.098]],.002,rim,6);
    }
    function headset(b) {
      const shell=0x111822, casing=0x293d55, blue=0x5e9aca;
      const hoop=[];
      for(let j=0;j<=18;j++) {
        const a=PI*j/18;
        hoop.push([.101*cos(a),.114+.116*sin(a),-.016]);
      }
      b.tube(hoop,.007,shell,8,true);
      b.tube(hoop.map(p=>[p[0],p[1],-.009]),.0026,blue,5);
      for(const s of [-1,1]) {
        b.oval(s*.093,.088,-.003,.019,.050,.044,shell,14,7);
        b.tab(s*.105,.132,-.010,.012,.052,.019,metal,.003);
        b.tab(s*.109,.125,-.010,.013,.035,.024,casing,.003);
        b.tube([[s*.101,.088,-.003],[s*.116,.088,-.003]],.041,casing,12,true);
        b.tube([[s*.116,.088,-.003],[s*.120,.088,-.003]],.034,blue,12,true);
        b.tube([[s*.120,.088,-.003],[s*.124,.088,-.003]],.030,shell,12,true);
        for(let k=-1;k<=1;k++) b.tab(s*.125,.088+.008*k,-.003,.003,.003,.023,0x52769a,.0005);
        for(let k=0;k<9;k++){
          const angle=k*TAU/9;
          b.tube([[s*.123,.088+.024*cos(angle),-.003+.024*sin(angle)],[s*.1248,.088+.024*cos(angle),-.003+.024*sin(angle)]],.00125,metal,6,true);
        }
        b.tube([[s*.099,.145,-.010],[s*.111,.133,.020],[s*.114,.092,.036]],.003,blue,5,true);
      }
    }
    function gearClip(b) {
      // A notched gunmetal wheel fitted to a double red hairpin, clear of the eye.
      for(const y of [.142,.151]) b.tube([[.050,y,.092],[.071,y+.007,.080],[.089,y+.020,.051]],.0033,0xa21a33,6,true);
      const x=.071,y=.150,z=.083;
      b.tube([[x,y,z-.005],[x,y,z+.003]],.017,0x444753,12,true);
      for(let j=0;j<10;j++) {
        const a=j*TAU/10;
        b.tube([[x+.014*sin(a),y+.014*cos(a),z],[x+.021*sin(a),y+.021*cos(a),z]],.0034,0x9fa3ae,4,true);
      }
      b.tube([[x,y,z+.003],[x,y,z+.006]],.013,0xadb3bf,12,true);
      b.tube([[x,y,z+.006],[x,y,z+.009]],.009,0x742137,10,true);
      b.tab(x,y,z+.010,.008,.008,.004,silver,.001);
    }
    // Unlike the swept fringes of the team, these cuts have a continuous lower
    // edge. The crown is always .237 above the chin, including the outer curls.
    function localHair(b,{id,hair}) {
      const bowl=id==='kid',curly=id==='mechanic',fade=id==='pupil';
      const n=28,dark=tint(hair,.63),light=tint(hair,1.57);
      function cut(a) {
        const f=cos(a),s=sin(a);
        if(bowl)return .087+.047*clamp((f-.06)*2,0,1)+.002*sin(5*a);
        if(fade)return .058+.097*clamp((f+.09)*1.76,0,1)+.004*s;
        return .048+.112*clamp((f+.081)*1.5,0,1)+.007*sin(5*a);
      }
      function scalp(a,t) {
        const y=mix(cut(a),.237,t),k=clamp((y-.149)/.088,0,1);
        const d=fade?Math.pow(1-k**3.1,.36):Math.sqrt(1-k*k);
        const bevel=.91+.09*clamp(t*12,0,1),wave=curly?1+.055*cos(a*11+11*t):1;
        const radius=Math.max(.008,d*bevel*wave);
        return [(bowl?.098:fade?.085:.094)*shape(sin(a),.89)*radius,y,-.006+(bowl?.112:fade?.099:.11)*shape(cos(a),.92)*radius];
      }
      for(let j=0;j<=8;j++){
        const start=b.p.length/3,t=[0,.053,.11,.25,.5,.71,.854,.967,1][j];
        for(let i=0;i<n;i++)b.v(...scalp(TAU*i/n,t),j?hair:dark,.84+.23*t+.062*cos(i*7));
        if(j)b.link(start-n,start,n);else b.end(start,n,true);
        if(j===8)b.end(start,n,false);
      }
      if(curly){
        // Staggered S-curls tucked into the scalp, not a single swept bun.
        for(let row=0;row<3;row++){
          const count=[14,12,9][row];
          for(let j=0;j<count;j++){
            const a=(j+.39*row)*TAU/count,t=[.072,.401,.693][row],p=scalp(a,t);
            const r=.022+.003*sin(7*j+row),h=Math.min(.235-p[1],r*1.12);
            b.oval(...p,r,h,r*.97,j%3?hair:tint(hair,1.24),7,4);
            const q=[];
            for(let k=0;k<=6;k++){
              const v=k*.763+.21*j,l=.018*(1-.067*k),u=l*cos(v);
              q.push([p[0]+.018*sin(a)+u*cos(a),p[1]+l*sin(v),p[2]+.018*cos(a)-u*sin(a),k%6?.0027:.0007]);
            }
            if(cos(a)>-.41)b.tube(q,.002,j%2?light:dark,4);
          }
        }
      }else{
        for(let j=0;j<(bowl?24:18);j++){
          const a=TAU*j/(bowl?24:18),path=[];
          for(let k=0;k<4;k++){
            const t=(fade?.13:.074)+k*(fade?.184:.218),p=scalp(a+.057*t,t);
            path.push([p[0]*1.012,p[1],p[2]*1.012,k%3?.00155:.00035]);
          }
          b.tube(path,.001,j%4?light:dark,4);
        }
        if(fade)for(const s of [-1,1])b.tube([[s*.078,.133,.03,.009],[s*.082,.105,.025,.006],[s*.079,.09,.023,.002]],.006,hair,6);
      }
    }
    // Layered, tapered locks. A strand bundle follows the scalp meridian,
    // then leaves it at a parting-dependent angle. Ridges and pigment follow
    // that curve in object space. No translucent cards or per-frame sorting.
    function islandHair(b,o) {
      const {id,hair}=o,zhou=id==='zhou',bob=id==='cheng',red=id==='ji',crop=id==='aye',wolf=id==='chen';
      const direction=id==='lin'?1:-1;
      const pigment=tint(hair,red?.61:1),part=zhou?-.12:id==='lin'?-.55:.36;
      const smooth=x=>{const t=clamp(x,0,1);return t*t*(3-2*t);};
      function surface(a,t,longer=0,raised=0) {
        const sweep=(zhou||bob?.30:.54)*Math.tanh(4*sin(a-part));
        const side=smooth((.75-cos(a))/.45),back=smooth((-.05-cos(a))/.8);
        const fringe=crop?.162+.013*cos(3*a):zhou?.134+.044*bellPart(a):boyEdge(a);
        function bellPart(q){return Math.exp(-Math.pow(sin(q+.12)/.38,2));}
        function boyEdge(q){
          if(red)return .154+.021*sin(3*q)+.006*cos(9*q);
          if(bob)return .140+.005*cos(9*q)+.012*sin(2*q);
          if(wolf)return .141-.009*sin(4*q)+.008*cos(5*q);
          return .151+.018*sin(3*q+.6)+.006*cos(6*q);
        }
        const bottom=mix(fringe,bob?.014:zhou?-.041:wolf?.056-.117*back:crop?.084:.066,side);
        const y0=bottom+.003*sin(9*a)+.002*sin(17*a)-longer;
        const s=sin(t*PI*.5),y=mix(y0,.237,s);
        // Narrow short hair towards the occiput, drawing the brow back into
        // the forehead and keeping all edges inside the silver lenses.
        const r=Math.sqrt(Math.max(.0001,1-(Math.max(0,y-.132)/.105)**2));
        const v=a-sweep*t+direction*(red?.57:bob?.12:crop?.16:zhou?.034:.41)*sin(PI*t)*cos(a);
        const crest=(crop?.009:red?.022:id==='lin'?.010:0)*Math.pow(Math.max(0,cos(v)),4)*sin(PI*t);
        const tuck=(bob||zhou?1:.83+.17*smooth((y-.046)/.071));
        const baseR=crop?.079:zhou?.088:red?.091:.084;
        const depth=crop?.098:red?.105:.102;
        const outward=crest+raised+.0017*sin(15*v+4*t)+.0009*sin(29*a-3*t);
        const tilt=(!zhou&&!bob?-.005:0)*smooth((.07-y)/.04);
        const w=r*(baseR*tuck+outward+tilt),d=r*(depth*tuck+outward+tilt);
        const wave=bob?.006*smooth((.067-y)/.05):zhou?.0038*sin(64*y):0;
        const x=shape(sin(v),.952)*(w+wave)+t*(red?-.014:id==='lin'?.008:crop?.005:.003);
        const z=-.010+shape(cos(v),.965)*(d+wave)-back*(wolf?.053:.021)*smooth((.065-y)/.12);
        return [x,y,z];
      }
      const n=80;
      for(let j=0;j<=15;j++){
        const start=b.p.length/3,t=j/15;
        for(let i=0;i<n;i++){
          const a=i*TAU/n,base=surface(a,t,0,-.0018);
          b.v(...base,pigment,.51+t*.35+.079*sin(14*a+2*t));
        }
        if(j)b.link(start-n,start,n);
        if(j===15)b.end(start,n,false);
      }
      // Underturn at the hairline closes the shell even from deck-level shots.
      const core=b.p.length/3;
      for(let i=0;i<n;i++){
        const a=i*TAU/n,[x,y,z]=surface(a,0,0,-.0018);
        b.v(.75*x,y+.018,.78*z,pigment,.44);
      }
      b.link(core,0,n);
      for(let j=0;j<94;j++){
        const a=TAU*(j+.19*sin(j*7.9))/94;
        const front=smooth((cos(a)-.36)/.50);
        const strand=j%4===0;
        const width=(strand?.019:.071)*(.91+.20*sin(j*8.7));
        const height=(strand?.0038:.0032)+.0017*sin(j*3.41);
        const longer=(crop?.005:zhou?.013:.010)*(.63+.35*sin(j*1.7));
        const tone=(strand?1.12:1.00)+.23*sin(j*1.24);
        const steps=strand?7:10;
        for(let k=0;k<=steps;k++){
          const u=k/steps,t=(strand?.65:.96)*u;
          const w=width*(.026+.97*smooth(u/(front>.6?.18:.13)));
          const a0=a+(1-u)**3*(.034*sin(8*a)+front*direction*(zhou?.015:crop?.032:.110));
          const start=b.p.length/3;
          for(let l=-2;l<=2;l++){
            const v=l/2,raised=height*(1-v*v*.79)*(.21+.79*sin((.13+.87*u)*PI));
            const p=surface(a0+w*v,t,longer,raised);
            if((crop||red)&&strand){
              const flick=(1-u)**3*(crop?.007:.010);
              p[0]+=sin(a)*flick;
              p[1]+=flick*(1.2+sin(j));
              p[2]+=cos(a)*flick;
            }
            const val=tone*(.96+.095*cos(v*PI)+.12*sin(j+u*3.4))*(1-.23*u);
            b.v(...p,pigment,val);
            if(k&&l>-2){
              const ix=start+l+2;
              b.i.push(ix-6,ix-5,ix,ix-6,ix,ix-1);
            }
          }
        }
      }
      if(zhou)b.hairTube([[.068,.128,.073],[.084,.154,.057]],.0025,0xb58b63,5,true);
    }
    function coiffure(b,o) {
      if(o.player)return islandHair(b,o);
      const {id,hair,old}=o;
      if(id==='mechanic'||id==='pupil'||id==='kid')return localHair(b,o);
      const streak=tint(hair,1.16),glint=tint(hair,1.27),dark=tint(hair,.88);
      const bob=id==='cheng', waves=id==='zhou', shag=id==='ji', cropped=id==='aye'||id==='chen'||id==='porter';
      const volume=shag?.007:bob||waves?.004:id==='xu'?-.004:0;
      const edge = a => {
        const f=cos(a), side=sin(a);
        let y=.058+.095*clamp((f+.04)*1.52,0,1);
        if (f>.52) y+=(cropped?.008:0)+.008*side-.008*cos(3*a+.8);
        if (bob && f<.48) y=.024+.017*cos(a*2+.4);
        if (waves && f<.55) y=-.051+.011*cos(a*4+.2);
        if (id==='xu') y=.068+.098*clamp((f+.03)*1.42,0,1)+.006*side;
        if (id==='lin' && f<.40) y=.058+.009*sin(a*5);
        if (id==='aye' && f<-.5) y+=.014;
        if (id==='chen' && f<-.24) y=.028+.013*cos(5*a);
        return y;
      };
      const ringPoint = (a,t) => {
        const low=edge(a), y=low+(.237-low)*sin(t*PI*.5);
        const width=Math.sqrt(Math.max(.0009,1-Math.pow(Math.max(0,(y-.137)/.100),2)));
        const nape=(!bob&&!waves&&y<.091)?(.81+.19*clamp((y-.045)/.046,0,1)):1;
        const r=width*nape*(1+.021*sin(a*5+2*t));
        return [(bob?.004:0)*t+.004*sin(t*PI)+(.090+volume)*r*shape(sin(a),.91),y,-.008+(.108+volume)*r*shape(cos(a),.91)];
      };
      const n=o.player?88:28, rings=o.player?18:8;
      for (let j=0;j<=rings;j++) {
        const a0=b.p.length/3,t=j/rings;
        for (let i=0;i<n;i++) {
          const a=i*TAU/n, p=ringPoint(a,t);
          // Taper flow near the crown. Individual channels deliberately vary in width
          // and turn with the original side part instead of making a regular comb.
          const flow=a+(waves?.27:.43)*sin(t*PI)+.09*t*sin(a*2+.3);
          const broad=cos(17*flow+.91*sin(3*flow)+.47*sin(7*flow));
          const fine=cos(33*flow+.61*sin(5*flow)+.4*sin(11*flow));
          const fade=(o.player?1:0)*Math.pow(Math.max(0,cos(t*PI*.5)),.63);
          const relief=fade*(.00135*broad+.00045*fine);
          p[0]+=relief*sin(a);p[2]+=relief*cos(a);
          const tone=1+fade*(.095*broad+.035*fine);
          b.v(p[0],p[1],p[2],hair,(.92+.11*t)*(o.player?tone:1+.031*cos(i*4)));
        }
        if (j) b.link(a0-n,a0,n);
        if (j===rings) b.end(a0,n,false);
      }
      // Directional microrelief replaces interpenetrating bright wire rings.
      // Macro hair shape remains the original cap and directional locks.
      // Side-swept locks, tapered at their ends. Residents have individual headwear.
      for (const s of [-1,1]) {
        const z = bob?.027:.026;
        b.hairTube([[s*.071,.175,.042,.013],[s*.077,.143,.039,.014],[s*.077,.115,z,.008],[s*.074,bob?.041:.082,.019,.002]],.011,hair,6);
      }
      if(id==='xu') {
        // Hair swept to a pinned chignon; no loose tail, even upside down.
        b.oval(0,.139,-.115,.049,.048,.047,hair,16,8);
        for(let k=0;k<4;k++) {
          const turn=[];
          for(let j=0;j<=12;j++) {
            const a=TAU*j/12+k*.27, r=.046-.008*k;
            turn.push([sin(a)*r,.139+cos(a)*r,-.124-.010*k]);
          }
          b.hairTube(turn,.004,k%2?dark:streak,5);
        }
        for(const s of [-1,1]) {
          b.hairTube([[-.024,.178,.076,.003],[s*.033,.169,.084,.008],[s*.069,.145,.057,.010],[s*.081,.117,-.002,.009],[s*.051,.110,-.083,.003]],.007,hair,7);
          b.hairTube([[s*.060,.126,.061,.001],[s*.074,.117,.042,.002],[s*.081,.110,.002,.0004]],.001,0x645753,4);
        }
      } else if (old) {
        b.oval(0,.163,-.113,.057,.054,.050,streak,12,6);
        b.oval(0,.161,-.090,.048,.040,.036,hair,8,4);
        for (const s of [-1,1]) b.hairTube([[s*.006,.177,.077,.004],[s*.036,.162,.081,.012],[s*.068,.144,.048,.013],[s*.080,.104,.009,.004]],.009,streak,6);
        b.hairTube([[-.056,.151,-.135],[.07,.181,-.119]],.0038,brass,6,true);
        b.oval(.07,.181,-.119,.008,.008,.009,0xb95c43,7,4);
      } else if (waves) {
        for(const s of [-1,1]) {
          b.hairTube([[s*.010,.211,.051,.011],[s*.042,.187,.077,.018],[s*.068,.143,.057,.020],[s*.079,.078,.039,.020],[s*.084,.014,.032,.027],[s*.078,-.041,.018,.011]],.02,hair,8);
          b.hairTube([[s*.006,.217,.052,.0005],[s*.041,.198,.079,.0021],[s*.067,.156,.072,.0016],[s*.089,.110,.048,.0003]],.001,streak,4);
        }
        b.hairTube([[.068,.128,.073],[.084,.154,.057]],.0025,0xb58b63,5,true);
      } else if (id==='aye') {
        for(let j=0;j<15;j++) {
          const a=j*TAU/15, x=.065*sin(a),z=.080*cos(a);
          b.hairTube([[x*.72,.180,z*.73,.015],[x,.197,z,.012],[x*1.17+.009,.221+.009*cos(3*a),z*1.17,.0006]],.014,j%3?hair:streak,6);
        }
      } else {
        const count=shag?7:cropped?5:4, dir=id==='lin'?1:-1;
        for (let j=0;j<count;j++) {
          const f=j/(count-1), x=dir*(f-.5)*.135;
          const y=shag?.135+.012*sin(j*3):cropped?.147+.013*f:.132+.021*f;
          const z=.094-.030*Math.pow(f*2-1,2);
          b.hairTube([[x*.42-dir*.026,.211,.050,.008],[x*.69-dir*.017,.185,z-.005,.019],[x-dir*.006,.161,z,.014],[x+dir*.012,y,z-.003,.0007]],.016,j%3?hair:streak,6);
        }
        if (shag) {
          for (let j=0;j<6;j++) {
            const a=j*1.05;
            b.hairTube([[.043*cos(a),.180,.047*sin(a),.015],[.071*cos(a+.24),.205,.060*sin(a+.24),.020],[.094*cos(a+.45),.203+.017*sin(a),.082*sin(a+.45),.001]],.018,j%2?hair:streak,6);
          }
        }
        if(id==='lin') {
          b.hairTube([[-.049,.203,.062,.008],[-.028,.182,.093,.014],[.020,.163,.098,.013],[.058,.136,.078,.002]],.011,hair,7);
          b.hairTube([[-.049,.206,.063,.0006],[-.025,.191,.093,.002],[.022,.172,.106,.0015],[.060,.139,.080,.0003]],.001,streak,4);
        }
        if(id==='chen') {
          // Long, layered wolf cut, tapering behind the ear cups to the nape.
          for(let k=-3;k<=3;k++) {
            const q=k/3,x=q*.066, len=.108-.046*Math.abs(q)+.011*cos(3*k);
            b.hairTube([[x*.78,.139,-.084,.021],[x,.079,-.084,.025],[x*.97,.014,-.085,.024],[x*1.16,-len*.55,-.098,.018],[x*1.38+.011,-len,-.135,.001]],.018,k%2?hair:streak,8);
            b.hairTube([[x,.107,-.107,.0003],[x,.033,-.112,.002],[x*1.15,-len*.55,-.116,.002],[x*1.38+.011,-len,-.136,.0002]],.001,0x394454,4);
          }
          for(const s of [-1,1]) b.hairTube([[s*.05,.070,-.052,.020],[s*.070,.030,-.058,.022],[s*.082,-.004,-.069,.016],[s*.108,-.042,-.091,.001]],.015,hair,7);
        }
        if (bob) {
          for(const s of [-1,1]) for(let i=0;i<3;i++) {
            const z=.048-i*.029, y=.021+.012*i;
            b.hairTube([[s*.075,.145,z,.016],[s*.078,.088,z,.020],[s*.089,y,z,.013],[s*.114,y+.009,z,.0006]],.014,hair,7);
          }
        }
      }
      if (!old) b.hairTube([[-.024,.217,.051,.0003],[-.01,.210,.067,.0018],[.018,.195,.082,.0005]],.001,glint,4);
    }
    // Stitched numerals: local +Z is the front; reverse the X basis on the back.
    // Drawing the strokes here keeps every bib in the cached jacket mesh.
    const digits=[
      [[-1,-.72],[-1,.72],[-.62,1],[.62,1],[1,.72],[1,-.72],[.62,-1],[-.62,-1],[-1,-.72]],
      [[-.76,.59],[.14,1],[.14,-1]],
      [[-1,.62],[-.71,1],[.68,1],[1,.72],[1,.21],[-1,-.64],[-1,-1],[1,-1]],
      [[-1,1],[1,1],[1,.34],[.46,.02],[1,-.23],[1,-.71],[.68,-1],[-1,-1]],
      [[.68,-1],[.68,1],[-1,-.22],[1,-.22]],
      [[1,1],[-1,1],[-1,.06],[.64,.06],[1,-.22],[1,-.71],[.68,-1],[-1,-1]],
      [[.84,1],[-.48,1],[-1,.63],[-1,-.72],[-.64,-1],[.66,-1],[1,-.72],[1,-.20],[.64,.08],[-1,.08]]
    ];
    function bib(b,number,face,depth) {
      const z=.003+face*depth, y=.323;
      b.tab(0,y,z,.137,.097,.004,0x242931,.001);
      for(const s of [-1,1]) {
        for(let k=0;k<19;k++){
          const x=(k-9)*.0068;
          b.tube([[x-.002,y+s*.043,z+face*.0025],[x+.002,y+s*.043,z+face*.0025]],.00055,0x505358,4,true);
        }
      }
      b.tab(0,y-.044,z+face*.0028,.130,.003,.001,piping,.0005);
      for(const [i,n] of [0,number].entries()) {
        const stroke=digits[n].map(([u,v])=>[face*((i-.5)*.054+u*.016),y+.002+v*.030,z+face*.00265]);
        b.tube(stroke,.0034,0xdedbcf,6,true);
      }
    }
    function wardrobe(b,o) {
      const {id,skin,coat,trim,shoulder,shoulderY:y,neckY,girl}=o;
      const heavy=id==='ji', light=id==='zhou', formal=id==='xu';
      const waist=girl?.126:heavy?.159:id==='chen'?.135:.145;
      const w=shoulder+.007, d=heavy?.127:.113, hem=formal?-.044:.019;
      const shadow=tint(coat,.61), edge=tint(coat,1.28);
      const rows=[[hem,.155,.107,0,.002,.87],[hem+.017,.158,.109,0,.002],[.088,.149,.103,0,.002],
        [.165,waist,.094,0,0],[.201,waist+.003,.097,0,.001,.9],[.231,waist+.007,.101,0,.002],
        [.274,w-.017,d,0,.003],[.372,w-.010,d,0,.003],[y-.062,w+.003,d-.006,0,0],
        [y-.015,w,.094,0,-.005],[y+.016,w-.028,.077,0,-.005],[y+.041,.065,.056,0,0]];
      b.loft([[y,.054,.050,0,.005,.78],[y+.035,.047,.045,0,.006],[neckY+.026,.041,.042,0,.006],[neckY+.056,.044,.046,0,.006]],skin,14);
      if(o.player){
        // Real shell relief: shallower than the sewn piping, strongest around the
        // compressed waist, disappearing at the hem/shoulder and front/back bibs.
        // Nonnegative relief avoids newly crossing the repaired inner waistband.
        const dense=[];
        for(let k=0;k<rows.length-1;k++){
          const a=rows[k],z=rows[k+1],steps=Math.max(1,Math.ceil((z[0]-a[0])/.031));
          for(let j=0;j<steps;j++){const t=j/steps;dense.push(Array.from({length:6},(_,i)=>mix(a[i]??(i===5?1:0),z[i]??(i===5?1:0),t)));}
        }dense.push(rows[rows.length-1]);
        const n=36;let last=0;b.waist=[b.p.length/3,0];
        for(let k=0;k<dense.length;k++){
          const [h,w,depth,x=0,z=0,l=1]=dense[k],a0=b.p.length/3;
          const hBand=Math.exp(-Math.pow((h-.142)/.092,2))*sin(PI*clamp((h-hem)/.095,0,1)*.5);
          for(let j=0;j<n;j++){
            const a=j*TAU/n,side=Math.pow(Math.abs(sin(a)),1.7);
            const f=.5+.5*cos(7*a-45*h+.8*sin(3*a+9*h));
            const r=hBand*side*.0018*f;
            b.v(x+w*shape(sin(a),.8)+r*sin(a),h,z+depth*shape(cos(a),.8)+r*cos(a),coat,l*(1-hBand*side*.035*(1-f)));
          }
          if(k)b.link(last,a0,n);else b.end(a0,n,true);last=a0;
        }b.end(last,n,false);b.waist[1]=b.p.length/3;
      }else b.loft(rows,coat,24,.8);
      // Sample the same superellipse as the tailoring, including the deeper chest on Ji.
      function seam(x,h,side=1,lift=.002) {
        let i=1;
        while(i<rows.length-1&&h>rows[i][0]) i++;
        const a=rows[i-1],v=rows[i],t=clamp((h-a[0])/(v[0]-a[0]),0,1);
        const width=mix(a[1],v[1],t), depth=mix(a[2],v[2],t), z=mix(a[4],v[4],t);
        const contour=Math.pow(Math.max(0,1-Math.pow(Math.abs(x)/width,2.5)),.4);
        return [x,h,z+side*(depth*contour+lift)];
      }
      if(formal) {
        // OP02: a pressed black officer jacket, ivory inset and silver service bar.
        b.loft([[y+.011,.063,.060,0,.003],[y+.053,.056,.053,0,.005]],trim,16,.86,false);
        b.ribbon([seam(0,.335),[0,.415,.119,.035],[0,.471,.106,.054],[0,y+.035,.074,.045]],.002,trim);
        for(const s of [-1,1]) {
          b.patch([[0,.250,.119],[s*.105,.433,.102],[s*.076,.448,.105],[s*.049,y+.034,.076]],0x333742);
          b.patch([[s*.080,.444,.104],[s*.119,.470,.077],[s*.054,y+.036,.066],[s*.038,y+.003,.094]],0x262b33);
          b.tube([[0,.251,.120],[s*.105,.433,.104],[s*.076,.448,.108],[s*.049,y+.033,.078]],.0016,0x515661,4);
          b.tube([seam(s*.065,.101),seam(s*.129,.117)],.004,0x353b45,5);
        }
        b.tube([seam(0,hem+.01),seam(0,.091),seam(0,.164),seam(0,.234),[0,.25,.119]],.0024,0x393d45,5);
        for(let i=0;i<3;i++) b.oval(...seam(.005,.078+.071*i),.006,.006,.004,metal,8,4);
        b.tab(.085,.371,.109,.044,.010,.005,silver,.001);
        return;
      }
      // Thread loops follow this garment's actual seam surface, with deterministic
      // 4 mm stitches. They are geometry only at close range and share the jacket draw.
      function stitches(points,colour){
        for(let j=1;j<points.length;j++){
          const a=points[j-1],c=points[j],L=Math.hypot(c[0]-a[0],c[1]-a[1],c[2]-a[2]),steps=Math.max(1,Math.floor(L/.007));
          for(let k=0;k<steps;k++){
            const t=k/steps,u=Math.min(1,t+.0037/Math.max(L,.00001));
            const A=a.map((q,i)=>mix(q,c[i],t)),B=a.map((q,i)=>mix(q,c[i],u));
            b.tube([A,B],.00054,colour,4,true);
          }
        }
      }
      // Common race cut: ribbed waist, two-tone shoulder yoke, side tapes and fine red piping.
      b.loft([[hem-.002,.157,.109,0,.002],[hem+.017,.160,.111,0,.002]],shadow,20,.8,false);
      b.loft([[y+.012,.070,.065,0,.002],[y+.041,.064,.059,0,.003],[y+.048,.059,.055,0,.004]],id==='cheng'?coat:trim,16,.85,false);
      for(const f of [1,-1]) {
        for(const s of [-1,1]) {
          const stripe=[[.111,.036],[.102,.091],[waist-.039,.165],[waist-.035,.222],
            [w-.066,.274],[w-.057,.372],[w-.040,y-.062],[w-.045,y-.014],[.072,y+.017]];
          const path=stripe.map(([u,h])=>seam(s*u,h,f));
          b.ribbon(path,.012,shadow);
          b.tube(stripe.map(([u,h])=>seam(s*u,h,f,.005)),.0027,piping,7,true);
          if(o.player)stitches(stripe.map(([u,h])=>seam(s*(u+.014),h,f,.0028)),tint(coat,.74));
          const panel=[[.057,y+.028],[.074,y+.012],[.115,y-.015],[w-.036,y-.034],[w-.025,y-.061]];
          // A topstitched flat band follows both edges of the jacket. Round
          // steel-like hoses at the shoulder made the old suit read as armour.
          const width=heavy?.013:.008;
          for(let j=0;j<panel.length;j++){
            const [u,h]=panel[j],ix=b.p.length/3;
            for(let k=-1;k<=1;k++)b.v(...seam(s*(u+width*k),h,f,k===0?.0048:.0033),trim,k===0?1:.79);
            if(j)for(let k=0;k<2;k++){
              const l=ix+k;
              if(s*f>0)b.i.push(l-3,l,l+1,l-3,l+1,l-2);else b.i.push(l-3,l+1,l,l-3,l-2,l+1);
            }
          }
          stitches(panel.map(([u,h])=>seam(s*(u+width*.61),h,f,.0053)),tint(trim,.72));
          b.tube([[.032,.171],[.070,.166],[waist-.017,.177]].map(([u,h],k)=>[...seam(s*u,h,f),[.0003,.003,.0005][k]]),.002,edge,4);
        }
        bib(b,BIB[id],f,d);
      }
      b.tube([.037,.087,.165,.201,.231,.272].map(h=>seam(0,h)),.003,shadow,5);
      b.tube([.374,y-.062,y-.015,y+.016,y+.041].map(h=>seam(0,h)),.003,shadow,5);
      const zip=seam(0,y-.045,1,.005);
      b.tab(...zip,.012,.012,.006,graphite,.0014);
      b.tube([[-.004,zip[1],zip[2]+.003],[-.004,zip[1]-.019,zip[2]+.010],
              [.004,zip[1]-.019,zip[2]+.010],[.004,zip[1],zip[2]+.003]],.00165,metal,6,true);
      if(o.player) {
        // Concealed zipper teeth, cloth binding and hem topstitching.
        for(const f of [1,-1]) for(const side of [-1,1]){
          const line=[.04,.09,.16,.20,.231,.274].map(h=>seam(side*.007,h,f,.003));
          stitches(line,tint(coat,.68));
        }
        for(let j=0;j<26;j++){const h=.045+.0083*j,p=seam(0,h,1,.0038);b.tab(p[0],p[1],p[2],.005,.0023,.0018,tint(trim,.74),.0005);}
      }
      for(const s of [-1,1]) {
        b.tube([seam(s*.037,.078),seam(s*.072,.098),seam(s*.104,.131)],.004,light?trim:shadow,5);
        b.tube([seam(s*.043,.086),seam(s*.073,.103),seam(s*.102,.132)],.0015,edge,4);
      }
      personalKit(b,o,seam);
    }
    function zhouHairDrape(b,o) {
      const {hair}=o;
      for(const s of [-1,1]){
          for(let k=0;k<12;k++){
            const i=(k-5.5)/5.5,r=.0033+.0013*cos(k*3);
            b.tube([[s*(.079+.016*i),.585,.039,.001],[s*(.102+.023*i),.527,.067,r],
                    [s*(.095+.021*i),.457,.129-.017*i*i,r*1.15],[s*(.108+.019*i),.397,.126-.016*i*i,r*.84],
                    [s*(.091+.023*i),.358+.012*cos(k),.118+.005*i,.00011]],r,tint(hair,1+.26*sin(k*8.4)),6);
          }
          b.hairTube([[s*.081,.591,-.026,.015],[s*.093,.516,-.063,.039],[s*.111,.446,-.093,.035],[s*.096,.393,-.118,.032],[s*.108,.306,-.103,.022],[s*.090,.255,-.111,.001]],.028,hair,8);
          b.hairTube([[s*.082,.581,.035,.012],[s*.106,.516,.058,.025],[s*.096,.455,.107,.023],[s*.108,.395,.107,.020],[s*.089,.361,.115,.001]],.02,hair,8);
          b.hairTube([[s*.096,.527,.079,.0003],[s*.096,.455,.129,.0028],[s*.109,.395,.126,.002],[s*.090,.364,.118,.0004]],.002,tint(hair,1.25),4);
      }
    }
    function personalKit(b,o,at) {
      const {id,coat,trim,hair,shoulderY:y}=o;
      if(id==='zhou') {
        // Sand knit under a short ecru shell. Keep the folds clear of both bibs.
        b.loft([[-.024,.166,.115,0,.002],[-.012,.164,.113,0,.002],[.025,.155,.106,0,.002]],trim,20,.82);
        b.loft([[.011,.164,.114,0,.003],[.040,.161,.112,0,.003]],0xf9efdd,20,.82,false);
        b.loft([[y-.014,.091,.076],[y+.009,.082,.078],[y+.030,.076,.067],[y+.045,.066,.062]],0xfff4de,18,.9,false);
        for(const s of [-1,1]) {
          b.tube([[s*.067,y+.028,-.034,.019],[s*.078,y+.016,.032,.022],[s*.052,y-.028,.091,.018],[s*.016,y-.048,.110,.009]],.012,trim,8,true);

        }
      } else if(id==='cheng') {
        // Mandarin standing collar, asymmetric red binding and three frog closures.
        b.loft([[y+.002,.074,.069,0,.002],[y+.019,.070,.064,0,.002],[y+.048,.061,.059,0,.003]],coat,16,.82,false);
        b.loft([[y+.042,.064,.061,0,.003],[y+.049,.062,.060,0,.003]],trim,16,.82,false);
        b.tube([[0,y+.048,.065],[0,y+.014,.084],at(.025,.466,1,.007),at(.048,.430,1,.007),at(.068,.381,1,.007)],.004,trim,6);
        for(let j=0;j<3;j++) {
          const x=.025+.017*j,h=.465-.034*j;
          for(const s of [-1,1]) b.tube([at(x,h,1,.010),at(x+s*.014,h+.004,1,.010),at(x+s*.021,h,1,.009),at(x+s*.012,h-.004,1,.010),at(x,h,1,.010)],.0024,piping,5);
          b.oval(...at(x,h,1,.013),.005,.005,.004,silver,6,3);
        }
        b.loft([[.053,.157,.111],[.075,.155,.109],[.091,.153,.107]],0x16151a,18,.8,false);
        b.tab(-.058,.075,.109,.042,.028,.010,metal,.003);
        b.tab(-.058,.075,.116,.026,.015,.006,trim,.001);
      } else if(id==='chen') {
        b.loft([[y-.025,.087,.075],[y+.022,.079,.071],[y+.044,.071,.065]],0x111a28,16,.86,false);
        for(const s of [-1,1]) {
          const line=[at(s*.127,.238),at(s*.126,.318),at(s*.131,.403),at(s*.104,.463),[s*.097,y+.020,.048],[s*.105,y+.023,-.036],at(s*.125,.421,-1),at(s*.109,.289,-1)];
          b.ribbon(line,.014,0x101a24);
          b.tube(line,.0027,trim,5);
          b.tab(s*.122,.382,.096,.032,.028,.012,metal);
          b.tab(s*.122,.382,.104,.022,.016,.006,strap);
        }
      } else if(id==='ji') {
        for(const s of [-1,1]) {
          for(let j=0;j<=8;j++){
            const t=j/8,x=mix(.045,.146,t),h=.409+.019*t,ix=b.p.length/3;
            b.v(...at(s*x,h,1,.004),trim,.75);
            b.v(...at(s*x,h+.017,1,.004),trim);
            if(j)b.i.push(ix-2,ix,ix+1,ix-2,ix+1,ix-1);
          }
          b.tube([at(s*.050,.398),at(s*.108,.403),at(s*.155,.416)],.003,0xf29c55,5);
        }
      } else if(id==='lin') {
        for(const s of [-1,1]) {
          b.patch([at(s*.009,.484,1,.006),at(s*.052,.443,1,.007),at(s*.078,.497,1,.008),[s*.044,y+.042,.054]],trim);
          b.tube([at(s*.008,.483,1,.008),at(s*.052,.443,1,.010),at(s*.076,.497,1,.010)],.002,0x526270,4);
        }
      } else if(id==='aye') {
        for(const s of [-1,1]) {
          b.ribbon([at(s*.079,.420,1,.005),at(s*.107,.436,1,.005),at(s*.153,.451,1,.006)],.005,trim,1);
          b.tube([at(s*.105,.406),at(s*.149,.425)],.003,trim,5);
        }
      }
    }
    // Local garments use the original chest/shoulder frame, in unscaled metres.
    // Stitches follow the same superelliptic loft rather than a flat front card.
    function shell(b,rows,colour,power=.8) {
      b.loft(rows,colour,18,power);
      return (x,y,s=1,raise=.003)=>{
        const stop=rows.findIndex(r=>r[0]>=y),j=stop<0?rows.length-1:Math.max(1,stop),a=rows[j-1],d=rows[j];
        const t=clamp((y-a[0])/(d[0]-a[0]),0,1),w=mix(a[1],d[1],t),depth=mix(a[2],d[2],t);
        const f=Math.max(0,1-Math.pow(Math.abs(x)/w,2/power));
        return [x,y,mix(a[4]||0,d[4]||0,t)+s*(depth*Math.pow(f,power/2)+raise)];
      };
    }
    function neck(b,{shoulderY:y,neckY:n,skin}){
      b.loft([[y-.038,.072,.061,0,.005,.77],[y+.031,.049,.051,0,.008],[n+.016,.041,.046,0,.011],[n+.056,.043,.043,0,.008]],skin,12);
    }
    function vest(b,o){
      const {id,skin,coat,trim,shoulder,shoulderY:y}=o, dock=id==='porter';
      const w=shoulder-.006,shade=tint(coat,.65),lit=tint(coat,1.17);
      neck(b,o);
      // Exposed shoulders and the opening above the scoop belong to the skin.
      b.loft([[y-.149,w-.01,.09],[y-.066,w+.006,.096],[y-.005,w+.005,.081],[y+.026,w-.021,.07],[y+.046,.058,.051]],skin,16,.85);
      const at=shell(b,[[-.03,.181,.121,0,.002,.75],[-.014,.18,.12,0,.001],[.048,.173,.117,0,.003],[.096,.16,.107,0,.005,.93],
        [.178,.148,.093],[.208,.158,.098,0,.003],[y-.152,w+.016,.113,0,.004],[y-.104,w+.009,.111,0,.005],
        [y-.074,w-.016,.109,0,.005],[y-.047,w-.041,.107,0,.004],[y-.029,w-.056,.105,0,.003]],coat);
      for(const s of [-1,1]){
        const strap=[[s*.098,y-.113,.096,.039],[s*.094,y-.046,.091,.038],[s*.102,y+.008,.074,.033],
          [s*(w-.071),y+.048,.029,.031],[s*.094,y+.048,-.017,.031],[s*.102,y+.008,-.074,.032],[s*.093,y-.039,-.095,.039],[s*.095,y-.109,-.09,.043]];
        b.ribbon(strap,.039,coat);
        const outer=strap.map(p=>[p[0]+s*p[3],p[1],p[2]]);
        b.tube([at(s*(w+.006),y-.134),...outer,at(s*(w+.006),y-.136,-1)],.0045,trim,5);
        const scoop=strap.slice(1,6).map(p=>[p[0]-s*p[3],p[1],p[2]]);
        b.tube([[0,y-.031,.11],[s*.036,y-.034,.106],...scoop,[s*.047,y+.002,-.083],[0,y-.031,-.109]],.0048,trim,5);
        b.tube([at(s*.022,.056),at(s*.091,.071),at(s*.136,.092)],.0025,shade,5);
        b.tube([at(s*.073,.094),at(s*.099,.096),at(s*.128,.112)],.0018,lit,4);
      }
      b.loft([[-.027,.182,.122,0,.002],[-.01,.181,.121,0,.001]],shade,18,.8,false);
      if(dock){
        // A folded checked sweat towel over the left shoulder, held by a brass pin.
        const rag=[[.117,.213,.122,.038],[.116,.324,.129,.04],[.122,y-.055,.106,.039],[.12,y+.018,.076,.04],
          [.119,y+.058,.012,.039],[.115,y+.04,-.061,.039],[.119,y-.046,-.106,.038],[.123,.196,-.106,.036]];
        b.ribbon(rag,.039,0xc9d4cc);
        for(const dx of [-.027,.021])b.tube(rag.map(q=>[q[0]+dx,q[1],q[2]]),.0025,0x436975,4);
        for(const h of [.235,.249])b.tube([[.079,h,.124],[.115,h,.126],[.154,h,.124]],.003,0x436975,5);
        b.oval(.112,y-.048,.11,.008,.008,.006,brass,7,4);
      }else{
        const x=-.069,h=.255;
        b.patch([at(x-.036,h-.029),at(x+.036,h-.029),at(x+.036,h+.026),at(x-.036,h+.026)],0xdfc48c);
        b.tube([at(x-.036,h+.024,1,.006),at(x,h+.011,1,.007),at(x+.036,h+.024,1,.006)],.004,trim,4);
        b.oval(...at(x,h+.011,1,.009),.007,.007,.003,0x844931,6,3);
      }
    }
    function toolBelt(b,at){
      const leather=0x673b26,edge=0xb57b49,steel=0xb6c2bc;
      b.loft([[.019,.181,.133,0,.003],[.075,.177,.13,0,.003]],leather,16,.81,false);
      b.tab(0,.047,.143,.053,.042,.009,brass);b.tab(0,.047,.149,.038,.027,.008,leather);
      for(const s of [-1,1])b.tab(s*.058,.048,.133,.017,.073,.019,edge);
      // 26 cm adjustable wrench. The thumb wheel is captive in the lower jaw;
      // the shank runs behind the leather keeper, not across either palm target.
      const x=-.125,z=.138;
      b.tab(x,.021,z,.026,.198,.014,steel,.003);
      b.tab(x,.018,z+.008,.012,.146,.003,0x465963,.001);
      b.tab(x,.134,z,.058,.049,.024,steel,.004);
      b.tab(x-.023,.161,z,.018,.056,.024,metal,.004);
      b.tab(x+.018,.164,z,.02,.028,.023,0x95a4a8);
      b.tab(x+.009,.152,z+.01,.037,.013,.012,steel);
      b.tab(x,.129,z+.012,.039,.018,.006,0x263b42);
      for(let j=0;j<5;j++) b.tab(x+(j-2)*.006,.129,z+.017,.004,.014,.006,brass,.001);
      const loop=[];for(let i=0;i<=12;i++)loop.push([x+.012*sin(i*TAU/12),-.079+.013*cos(i*TAU/12),z]);
      b.tube(loop,.004,steel,6);b.tab(x,.048,z+.009,.055,.043,.02,leather);
      for(const s of [-1,1])b.oval(x+s*.018,.049,z+.02,.004,.004,.003,brass,6,3);
      b.tube([[x,-.084,z],[-.102,-.124,.14],[-.063,-.129,.148],[-.039,-.102,.151],[-.042,-.031,.152],[-.057,.034,.145]],.004,0xce954d,6);
      b.tube([[-.057,.023,.145],[-.066,.021,.158],[-.073,.034,.157],[-.061,.049,.151]],.004,brass,6);
      // Enamel mug clipped to the back of the belt; the blue lip remains visible
      // without occupying either hand in the exchange at the pump.
      const mx=.133,mz=-.126;
      b.loft([[-.034,.047,.047,mx,mz],[-.03,.053,.053,mx,mz],[.074,.054,.054,mx,mz],[.079,.05,.05,mx,mz],[.068,.046,.046,mx,mz],[-.024,.044,.044,mx,mz]],ivory,14,1,false);
      b.loft([[.071,.055,.055,mx,mz],[.08,.055,.055,mx,mz]],0x275789,14,1,false);
      b.tube([[.088,.063,mz],[.063,.061,mz],[.061,.021,mz],[.091,.013,mz]],.006,ivory,6);
      b.tube([at(.074,.095,-1),[.073,.067,-.148],[.073,.047,-.135],[.076,.048,-.119]],.005,brass,6);
    }
    function satchel(b,y){
      // The bag, its cross-body web, both tools and both ends of the short
      // tether are part of the jacket mesh. An undershirt change removes all of it.
      const canvas=0x908358,flap=0xb2a06d,edge=0x544931,belt=0x655739;
      const web=[[-.105,y-.003,-.088],[-.112,y+.029,-.037],[-.117,y+.035,.004],[-.104,y+.021,.082],
        [-.093,y-.047,.126],[-.052,.378,.141],[.006,.311,.143],[.063,.242,.138],[.117,.166,.121],[.158,.114,.084],[.171,.073,.028]];
      b.ribbon(web,.019,belt);
      for(const s of [-1,1])b.tube(web.map(([x,h,z])=>[x+s*.016,h,z+.0015]),.0017,flap,4);
      b.ribbon([web[0],[-.06,.393,-.121],[.013,.306,-.124],[.077,.224,-.119],[.154,.112,-.122],[.184,.081,-.157]],.019,belt);
      b.tab(.172,-.027,-.09,.116,.205,.231,canvas,.018);
      b.tab(.181,.057,-.088,.119,.061,.237,flap,.011);
      for(const s of [-1,1]){
        const z=-.09+.067*s;
        b.tab(.239,.009,z,.012,.078,.024,belt);
        b.tab(.246,-.002,z,.008,.028,.033,brass);b.tab(.251,-.003,z,.006,.016,.019,edge);
        b.tab(.172,.078,-.09+.107*s,.052,.043,.024,edge);
      }
      b.tab(.233,-.074,-.085,.015,.073,.161,flap,.007);
      b.tube([[.239,-.123,-.193],[.238,-.127,-.087],[.238,-.123,.015],[.238,.047,.017]],.004,edge,5);
      b.tube([[.157,.117,.082],[.132,.102,.113],[.161,.052,.087],[.202,.021,.062],[.221,.048,.028],[.218,.112,-.013]],.0046,0xcf9953,6);
      b.tube([[.157,.122,.086],[.163,.115,.079],[.159,.106,.084],[.151,.113,.089],[.157,.122,.086]],.003,brass,5);
      for(const s of [-1,1]){
        const z=-.063+s*.042;
        b.tube([[.195,.068,z],[.205,.144,z],[.205,.16,z]],.011,s===1?0x863b29:0x304c54,7,true);
        b.tube([[.205,.103,z],[.206,.112,z]],.012,metal,7,true);
      }
      b.tab(.209,.12,-.018,.026,.015,.019,brass);
      b.tab(.11,.193,.125,.041,.034,.009,brass);b.tab(.11,.193,.13,.029,.018,.003,belt);
    }
    function workshop(b,o){
      const {id,coat,trim,shoulderY:y}=o,apprentice=id==='pupil',lo=apprentice?-.068:-.027;
      const dark=tint(coat,.57),lit=tint(coat,1.29),w=apprentice?.194:.183;
      neck(b,o);
      const at=shell(b,[[lo,.17,.118,0,.004,.76],[lo+.026,w-.008,.121,0,.004],
        [.049,.174,.123,0,.002],[.103,.172,.119,0,.003],[.127,w-.011,.117,0,.002,.82],
        [.166,w-.012,.119,0,.002],[.244,w-.011,.116,0,.003],[.35,w-.004,.12,0,.001],
        [y-.042,w,.11,0,.003],[y+.012,w-.016,.094],[y+.034,.112,.071],[y+.044,.072,.058]],coat);
      b.loft([[lo+.003,.175,.12,0,.005],[lo+.021,w-.006,.123,0,.005]],dark,16,.79,false);
      // The open placket reveals the cotton singlet, including its rolled neck.
      const edges=apprentice?[[.007,lo+.019],[.025,.102],[.037,.21],[.056,.342],[.064,y-.045],[.052,y+.024]]:
        [[.003,lo+.024],[.003,.113],[.003,.216],[.003,.362],[.022,y-.037],[.047,y+.024]];
      for(let j=1;j<edges.length;j++){
        const [u,h]=edges[j-1],[v,t]=edges[j];
        const facing=apprentice?ivory:dark;
        // Split across the chest centre and shoulder roll, otherwise a single
        // four-point patch can disappear through the convex jacket beneath it.
        for(const s of [-1,1])for(let i=0;i<3;i++){
          const a=i/3,beta=(i+1)/3,low=mix(h,t,a),high=mix(h,t,beta);
          b.patch([at(0,low,1,.009),at(s*mix(u,v,a),low,1,.009),at(s*mix(u,v,beta),high,1,.009),at(0,high,1,.009)],facing);
        }
      }
      for(const s of [-1,1]){
        const line=edges.map(([x,h])=>at(s*x,h,1,.01));b.tube(line,.0047,dark,6);
        const collar=[at(s*.077,y+.029,1,.015),at(s*.124,y-.024,1,.013),at(s*.082,y-.11,1,.021),at(s*(apprentice?.058:.016),y-.059,1,.02)];
        b.patch(collar,lit);b.tube(collar,.0027,trim,4);
        const cx=s*.106,h=.301;
        const corner=(a,d,n=.009)=>at(cx+a*s,h+d,1,n);
        b.patch([corner(-.043,-.053),corner(.039,-.041),corner(.044,.042),corner(-.043,.042)],tint(coat,.85));
        b.patch([corner(-.044,.019,.014),corner(.004,.005,.017),corner(.045,.019,.015),corner(.045,.043,.014),corner(-.044,.043,.014)],lit);
        b.tube([corner(-.043,.018,.016),corner(.006,.004,.017),corner(.044,.018,.016)],.0019,trim,4);
        b.oval(...corner(0,.017,.018),.006,.006,.004,brass,6,3);
        b.tube([at(s*.158,.175),at(s*.107,.155),at(s*.061,.144)],.0035,dark,4);
        b.tube([at(s*.154,.166),at(s*.105,.149),at(s*.059,.14)],.0016,lit,4);
      }
      if(apprentice){
        b.tube([at(-.058,y+.011,1,.014),at(-.044,y-.027,1,.018),at(0,y-.043,1,.018),at(.044,y-.027,1,.018),at(.058,y+.011,1,.014)],.006,0xfffbef,6);
        satchel(b,y);
      }else{
        for(const h of [.12,.19,.26,.33,.397])b.oval(...at(0,h,1,.014),.008,.008,.005,brass,7,4);
        b.tab(.106,.367,.109,.078,.023,.01,0xded8c3);
        for(let j=0;j<3;j++)b.tab(.086+.018*j,.367,.116,.01,.011,.003,0x39536d,.001);
        toolBelt(b,at);
      }
    }
    function satchelSchool(b,o) {
      const y=o.shoulderY,web=0x665136,canvas=0x6f7547,leather=0x71412b,c=0xb72821;
      // A stiff canvas book bag with two separately buckled leather straps.
      b.tab(0,.256,-.174,.322,.353,.142,canvas,.027);
      b.tab(0,.144,-.253,.276,.119,.045,0x858353,.014);
      b.tab(0,.374,-.225,.335,.139,.074,0x959265,.023);
      b.tube([[-.066,.429,-.181],[-.054,.463,-.17],[.055,.463,-.17],[.066,.429,-.181]],.008,web,6);
      for(const s of [-1,1]){
        const x=.088*s;
        b.tab(x,.287,-.267,.035,.21,.016,leather);
        b.tab(x,.264,-.281,.05,.05,.009,brass);b.tab(x,.264,-.288,.035,.036,.01,web);
        b.tab(x,.269,-.293,.007,.026,.005,brass);
        b.ribbon([[s*.129,.114,-.154],[s*.159,.193,-.022],[s*.14,.253,.081],[s*.116,.341,.112],[s*.104,y-.013,.097],
          [s*.107,y+.029,.048],[s*.107,y+.035,-.024],[s*.104,y-.018,-.127],[s*.11,.371,-.16]],.017,web);
        b.tab(s*.115,.345,.119,.041,.027,.007,brass);b.tab(s*.115,.345,.125,.029,.014,.005,web);
        b.patch([[s*.082,y+.024,.069],[s*.097,y-.028,.102],[s*.062,y-.077,.122],[s*.016,y-.038,.12]],ivory);
        b.tube([[s*.052,y+.03,-.014],[s*.061,y+.013,.059],[s*.043,y-.029,.105],[0,y-.071,.136]],.014,c,7);
      }
      b.patch([[-.006,y-.065,.142],[-.015,.275,.139],[-.067,.223,.126],[-.056,.343,.125]],c);
      b.patch([[.005,y-.06,.141],[.061,.334,.125],[.049,.269,.133],[.016,.309,.132]],0xd73a27);
      b.oval(0,y-.073,.141,.021,.019,.014,0xd13a2a,9,5);
    }
    function calico(b,o){
      const {coat,trim,shoulderY:y}=o,edge=0x4c2939;
      neck(b,o);
      const at=shell(b,[[-.076,.193,.135,0,.004,.8],[-.059,.19,.134,0,.004],[.028,.18,.126],[.102,.163,.11,0,.002],
        [.177,.162,.109],[.207,.161,.108,0,.002,.89],[.29,.174,.116,0,.004],[.38,.177,.114,0,.001],
        [y-.024,.169,.096],[y+.01,.157,.081],[y+.024,.123,.066],[y+.047,.067,.055]],coat);
      b.loft([[y+.018,.079,.068],[y+.037,.069,.061],[y+.067,.057,.057]],edge,14,.84,false);
      b.loft([[y+.059,.06,.06],[y+.067,.059,.059]],trim,14,.84,false);
      b.loft([[-.074,.194,.136,0,.004],[-.06,.192,.135,0,.004]],edge,18,.8,false);
      // Tiny block-printed plum sprigs on both sides of the curved cotton coat.
      for(const face of [-1,1])for(let i=0;i<7;i++)for(let j=0;j<4;j++){
        const x=(j-1.5)*.063+(i%2?.018:-.009),h=-.025+i*.067+.008*sin(i*5+j);
        if(face===1&&x>.045&&h<.392)continue;
        const place=(u,v)=>at(x+u,h+v,face,.003);
        for(let k=0;k<5;k++){
          const a=k*TAU/5+i*.74,dx=.009*sin(a),dy=.009*cos(a);
          b.patch([place(0,0),place(.57*dx-.47*dy,.57*dy+.47*dx),place(1.32*dx,1.32*dy),place(.58*dx+.45*dy,.58*dy-.45*dx)],(i+j)%3?0xe6b48f:0xe3d7a3);
        }
        b.patch([place(.004,-.007),place(.009,-.016),place(.023,-.016),place(.013,-.009)],0x96a48a);
      }
      const seam=[[-.033,y+.044],[-.02,.493],[.044,.427],[.096,.371],[.102,.29],[.105,.207],[.11,.102],[.115,-.06]];
      b.tube(seam.map(([x,h])=>at(x,h,1,.009)),.0062,edge,6);
      b.tube(seam.map(([x,h])=>at(x-.004,h,1,.014)),.0023,trim,5);
      for(const [x,h] of [[.019,.451],[.096,.364],[.102,.277],[.105,.191],[.11,.105]]){
        for(const s of [-1,1])b.tube([[0,0],[.019*s,.008],[.029*s,.003],[.02*s,-.005],[0,0]].map(([u,v])=>at(x+u,h+v,1,.013)),.0036,trim,5);
        b.oval(...at(x,h,1,.015),.0082,.007,.006,0xe8cd97,7,4);
      }
    }
    function torso(b,o) {
      if(o.player||o.id==='xu') return wardrobe(b,o);
      if(o.id==='granny')return calico(b,o);
      if(o.id==='kid'||o.id==='porter')return vest(b,o);
      if(o.id==='pupil'||o.id==='mechanic')return workshop(b,o);
      const {id,skin,coat,trim,shoulder,neckY,shoulderY}=o;
      const w=shoulder+.010, waist=.147, y=shoulderY;
      const lower=.009;
      const light=tint(coat,1.35), shade=tint(coat,.59), collar=shade;
      const front=.114;
      // Tailored shell: ribbed hem, waist suppression, shoulder yoke, narrow neckline.
      b.loft([[lower,.154,.098,0,.006,.83],[lower+.023,.158,.103,0,.006],[.093,.157,.104,0,.003],[.119,.151,.102,0,.001,.88],
        [.151,waist,.093,0,0],[.195,waist+.002,.095,0,0],[.222,waist+.009,.101,0,0,.90],[.256,waist+.003,.099,0,.004],
        [y-.137,w-.010,front-.006,0,.004],[y-.059,w+.005,.107,0,-.001,1.04],[y-.007,w,.092,0,-.006],[y+.022,w-.034,.075,0,-.005,1.06],[y+.049,.073,.058,0,-.002]],coat,16,.80);
      b.loft([[lower,.155,.099,0,.006],[lower+.013,.159,.104,0,.006]],shade,16,.80,false);
      b.loft([[y+.006,.053,.051,0,.005,.75],[y+.044,.048,.048,0,.009],[neckY+.027,.040,.042,0,.006],[neckY+.067,.044,.046,0,.006]],skin,12);
      b.loft([[y+.018,.070,.063,0,.005],[y+.044,.066,.059,0,.004],[y+.06,.061,.055,0,.005]],trim,14,.89,false);
      b.patch([[-.059,y+.029,.065],[0,y-.093,.121],[.059,y+.029,.065],[0,y+.043,.076]],trim);
      for (const s of [-1,1]) {
        b.patch([[s*.007,y-.09,.124],[s*.046,y-.019,.112],[s*.083,y+.009,.082],[s*.040,y+.049,.060]],collar);
        b.tube([[s*.010,y-.092,.125],[s*.046,y-.017,.114],[s*.081,y+.011,.084]],.0027,light,4);
        const seam=[[s*.137,.047,.071],[s*.105,.119,.087],[s*.117,.175,.073]];
        b.tube(seam,.005,shade,5);
        b.tube(seam.map(p=>[p[0]-s*.005,p[1]+.003,p[2]+.003]),.0017,light,4);
        // Folded side seam and slight compression creases above the belt.
        b.tube([[s*.125,.115,.071,.0007],[s*.083,.135,.097,.0035],[s*.032,.134,.101,.0004]],.002,shade,4);
        b.tube([[s*.130,.202,.065,.0008],[s*.105,.215,.084,.003],[s*.060,.219,.097,.0005]],.002,light,4);
      }
      b.tube([[0,lower+.019,.114],[0,.105,.110],[0,.149,.098],[0,.201,.101],[0,.253,.108],[0,y-.13,.122],[0,y-.09,.121]],.0038,shade,5);
      b.tab(.004,y-.113,.124,.010,.027,.006,metal,.001);
      if (id==='school')return satchelSchool(b,o);
      if (id==='dyer') {
        const apron=0x334b60;
        b.patch([[-.128,.089,.115],[.128,.089,.115],[.106,.323,.119],[-.106,.323,.119]],apron);
        for(const s of [-1,1]) {
          b.ribbon([[s*.089,.292,.124],[s*.097,y-.074,.116],[s*.112,y+.010,.084],[s*.104,y+.035,.016],[s*.102,y+.022,-.064],[s*.09,.308,-.121],[s*.078,.085,-.114]],.015,apron);
          b.tab(s*.089,.304,.126,.019,.021,.005,brass);
        }
        b.tab(0,.211,.123,.134,.09,.012,tint(apron,1.26),.004);
        b.tab(0,.244,.131,.136,.013,.005,trim,.001);
        b.loft([[.044,.163,.115],[.093,.160,.112]],0x664133,14,.76,false);
        b.tab(.120,.051,.084,.089,.131,.042,0x835538,.006);
        for(const s of [-1,1]) {
          b.tube([[.123+s*.019,.071,.090],[.120+s*.024,.173,.088]],.007,metal,6,true);
          b.tab(.120+s*.024,.167,.088,.024,.028,.014,brass);
        }
      }
    }
    function trousers(b,o,s,upper) {
      const {pants,player,old,thigh,shin,id}=o, seam=tint(pants,.6), light=tint(pants,1.3);
      if(id==='kid'||id==='school'){
        if(upper){
          const h=-thigh+(id==='kid'?.124:.074);
          b.loft([[-thigh-.033,.032,.039],[-thigh-.007,.052,.055],[-thigh+.043,.054,.059],[h+.062,.067,.068]],o.skin,12);
          b.loft([[h,.074,.077,0,0,.75],[h+.017,.08,.084],[h+.059,.078,.08],[-.125,.083,.093],[-.028,.079,.093],[.035,.069,.081]],pants,12,.83);
          b.loft([[h+.007,.079,.084],[h+.028,.081,.086]],light,12,.83,false);
          b.tube([[s*.077,.003,.018],[s*.083,-.116,.01],[s*.078,h+.019,.004]],.0026,light,4);
          b.tube([[-s*.039,-.06,.089],[s*.024,-.079,.091],[s*.069,-.102,.06]],.0027,seam,4);
        }else{
          b.loft([[-shin-.013,.031,.036],[-shin+.061,.031,.035],[-.239,.038,.043,0,-.006],[-.151,.051,.059,0,-.01],[-.088,.05,.056],[-.031,.046,.052],[.012,.052,.054],[.034,.04,.043]],o.skin,12);
          if(id==='school'){
            b.loft([[-shin,.036,.04],[-.197,.045,.054,0,-.01],[-.161,.052,.065,0,-.01]],ivory,12);
            b.loft([[-.187,.049,.062,0,-.01],[-.174,.052,.066,0,-.01]],o.trim,12,1,false);
          }
        }
        return;
      }
      const wide=(id==='ji'||id==='pupil'||id==='porter'||old)?1.085:1;
      if (upper) {
        b.shellLoft([[-thigh-.034,.038,.046,0,0,.87],[-thigh-.013,.057,.063,0,.000],[-thigh+.020,.060,.065,0,0],[-thigh+.043,.061,.062,0,.004,.93],[-thigh+.065,.059,.063,0,.001],[-.232,.066*wide,.075*wide,0,0],[-.145,.073*wide,.084*wide,0,0],[-.066,.077*wide,.092*wide,0,-.002],[.012,.074,.091,0,-.002],[.051,.059,.073,0,0]],pants,12,.86,player);
        b.tube([[s*.074,.011,.005],[s*.078*wide,-.100,0],[s*.068*wide,-.219,0],[s*.062,-thigh+(player?.094:.069),.002],[s*.057,-thigh+(player?.082:0),.008]],.0026,player?piping:light,6);
        if(player)for(let j=0;j<17;j++){
          const t=j/17,h=mix(-.025,-thigh+.09,t),x=s*mix(.076*wide,.062,t);
          b.tube([[x,h,.003],[x,h-.006,.0035]],.0006,tint(pants,1.09),4,true);
        }
        b.tube([[-s*.022,-.064,.094],[s*.030,-.091,.086],[s*.062,-.110,.062]],.0025,seam,4);
        if(!player)b.tube([[-s*.044,-thigh+.08,.045,.0004],[s*.011,-thigh+.068,.065,.0028],[s*.043,-thigh+.058,.049,.00025]],.002,light,4);
        if (id==='ji'||id==='mechanic'||id==='pupil') {
          b.tab(s*.069,-.197,.016,.028,.120,.095,seam,.008);
          b.tab(s*.081,-.164,.016,.016,.043,.104,light,.004);
          b.tab(s*.090,-.168,.016,.004,.013,.013,metal,.001);
        }
        if (id==='chen') b.tube([[0,.019,.093],[0,-.092,.090],[0,-.222,.077],[0,-thigh+.104,.069],[0,-thigh+.082,.066]],.0018,light,4);
      } else {
        const short=id==='porter', hem=-shin+(short?.084:id==='chen'?.001:.024);
        b.loft([[-shin-.006,.034,.039,0,0],[hem+.029,.039,.047,0,-.004]],ivory,10);
        if(id==='chen') {
          b.shellLoft([[hem,.049,.056],[hem+.017,.051,.060],[-.178,.056,.064,0,-.009],[-.058,.056,.066,0,-.001],[.012,.059,.066],[.035,.045,.049]],pants,14,.83,player);
          b.tube([[0,hem,.059],[0,-.19,.058],[0,-.092,.065],[0,-.082,.068]],.0018,light,4);
          return;
        }
        if(id==='ji') b.loft([[hem,.054,.065],[hem+.016,.064,.074],[hem+.034,.059,.071,.005,0,.88],[hem+.054,.061,.072],[hem+.069,.057,.067,-.004,0,.88],[-.188,.068,.073,0,-.006],[-.071,.059,.064]],pants,12,.83,false);
        b.shellLoft([[hem,.044,.052,0,-.003,.8],[hem+.014,.049,.058,0,-.005],[hem+.032,.050,.054,0,-.003,.92],[hem+.048,.048,.054,0,-.004],[-.214,.051*wide,.060*wide,0,-.010],[-.145,.056*wide,.066*wide,0,-.011],[-.078,.055,.065,0,-.004],[-.045,.054,.060,0,.002,.85],[-.029,.059,.066,0,.001],[.006,.058,.063,0,0],[.034,.047,.053,0,.001]],pants,12,.88,player);
        b.loft([[hem-.002,.046,.055,0,-.003],[hem+.023,.051,.059,0,-.004]],short?light:seam,12,.88,false);
        b.tube([[s*.047,hem+.019,.002],[s*.051,-.222,0],[s*.056,-.155,0],[s*.055,-.08,.006]],.0017,light,4);
        if(!player)b.tube([[-s*.046,-.064,.039,.0003],[s*.011,-.054,.065,.003],[s*.046,-.042,.042,.0005]],.002,seam,4);
        b.tube([[-s*.044,hem+.055,.025,.00045],[0,hem+.041,.054,.0026],[s*.041,hem+.035,.028,.0003]],.002,light,4);
      }
    }
    function boot(b,o,s,slipper) {
      const {id,shoe,player,trim}=o;
      if(id==='aye'&&!slipper) {
        // The compression sock stays attached when the right slide comes off.
        b.loft([[-.054,.045,.108,0,.055,.8],[-.042,.051,.118,0,.058],[-.022,.048,.107,0,.053],[.006,.039,.066,0,.011],[.034,.035,.042,0,-.002]],0x343339,12,.73);
        b.tube([[-.043,-.023,.144],[0,-.014,.152],[.043,-.022,.143]],.0015,0x65656a,4);
        return;
      }
      // Sole and toe radii match the contact envelope in pose().
      b.loft([[-.076,.050,.122,0,.060,.72],[-.070,.056,.129,0,.060],[-.061,.056,.130,0,.060]],0x17191e,14,.60);
      const midsole=id==='xu'?shoe:slipper||id==='cheng'||id==='ji'||id==='chen'?trim:ivory;
      b.loft([[-.062,.057,.130,0,.060],[-.052,.057,.131,0,.060],[-.046,.055,.127,0,.060]],midsole,22,.60);
      // Moulded sole grooves on the sidewall, not below the existing contact sole.
      if(player)for(const side of [-1,1])for(let j=0;j<10;j++){
        const z=-.035+j*.020,base=clamp(1-Math.pow(Math.abs((z-.060)/.130),3.33),0,1),x=side*.056*Math.pow(base,.3);
        b.tube([[x,-.068,z],[x,-.064,z+.005]],.00065,0x30343b,4,true);
      }
      if(id==='kid'){
        // Keep the *existing* outsole. Only the upper changes to an open woven
        // summer sandal, with a separate toe box, heel strap and outer buckle.
        b.loft([[-.048,.052,.118,0,.058],[-.035,.052,.119,0,.058],[-.016,.046,.101,0,.043],[.001,.039,.066,0,.007],[.027,.035,.044,0,-.003]],o.skin,12,.79);
        for(let j=0;j<4;j++)b.oval(s*(.031-.021*j),-.028,.155+.003*j,.012,.012,.018,o.skin,6,3);
        for(const [z,h] of [[.066,.017],[.119,.002]]){
          const arc=[[-.055,-.04],[-.049,-.009],[-.029,h-.001],[0,h+.004],[.029,h-.001],[.049,-.009],[.055,-.04]];
          const path=arc.map(([x,v])=>[x,v,z+.011*s*x/.055]);b.ribbon(path,.014,shoe,2);
          for(const f of [-1,1])b.tube(path.map(([x,v,z])=>[x,v,z+f*.014]),.0025,trim,4);
        }
        b.ribbon([[-.052,-.035,.053],[-.048,.009,.011],[-.044,.01,-.039],[0,.012,-.061],[.044,.01,-.039],[.048,.009,.011],[.052,-.035,.053]],.013,shoe,1);
        b.tab(s*.051,.009,.022,.009,.023,.031,brass);b.tab(s*.056,.009,.022,.004,.014,.022,shoe,.001);
        return;
      }
      if(slipper) {
        // One broad arched strap; exposed toe and open heel distinguish a sport slide.
        b.loft([[-.056,.060,.138,0,.063],[-.044,.063,.142,0,.063],[-.036,.060,.136,0,.063]],shoe,16,.68);
        b.loft([[-.056,.061,.138,0,.063],[-.050,.063,.140,0,.063]],piping,16,.68,false);
        const section=[[-.059,-.036],[-.055,-.006],[-.037,.017],[0,.026],[.037,.017],[.055,-.006],[.059,-.036]];
        const arch=t=>section.map(([x,h])=>[x,h-(h+.036)*.40*t,.046+.081*t]);
        const rear=arch(0), front=arch(1);
        for(let j=1;j<section.length;j++) b.patch([rear[j-1],rear[j],front[j],front[j-1]],shoe);
        for(const t of [0,.80,1]) b.tube(arch(t),t===.80?.005:.0028,trim,6,true);
        b.patch([[-.024,.021,.061],[-.013,.021,.061],[.017,.016,.090],[.006,.017,.090]],piping);
        return;
      }
      if(id==='xu') {
        b.loft([[-.048,.056,.128,0,.060],[-.034,.054,.126,0,.060],[-.012,.049,.114,0,.057],[.002,.048,.079,0,.026],[.026,.044,.057,0,-.004]],shoe,14,.75);
        b.tube([[-.048,-.018,.102],[-.042,-.008,.131],[0,-.003,.154],[.042,-.008,.131],[.048,-.018,.102]],.0024,tint(shoe,1.8),5);
        return;
      }
      if(id==='cheng') {
        b.loft([[.006,.053,.077,0,.012],[.039,.054,.065],[.098,.055,.063],[.133,.057,.065]],shoe,14,.78);
        for(const y of [.064,.115]) {
          b.loft([[y,.058,.066],[y+.012,.058,.066]],trim,14,.8,false);
          b.tab(s*.056,y+.005,.011,.008,.022,.026,metal,.002);
          b.tab(s*.061,y+.005,.011,.003,.009,.014,graphite,.001);
        }
      }
      b.loft([[-.048,.055,.128,0,.060,.8],[-.033,.054,.126,0,.060],[-.013,.052,.118,0,.054],[.003,.048,.097,0,.035],[.025,.044,.067,0,.009],[.051,.042,.052,0,-.003]],shoe,14,.64);
      b.loft([[.033,.045,.058,0,0],[.045,.045,.055,0,-.002],[.053,.042,.051,0,-.003]],tint(shoe,.6),12,.72,false);
      b.patch([[s*.054,-.042,.010],[s*.055,-.038,.071],[s*.051,-.006,.114],[s*.045,.010,.075]],tint(shoe,1.41));
      b.patch([[s*.054,-.041,-.004],[s*.045,.013,-.027],[s*.041,.031,-.023],[s*.053,-.013,.039]],tint(shoe,.6));
      b.tube([[-.044,-.014,.135],[-.027,-.004,.142],[0,-.001,.144],[.028,-.004,.142],[.044,-.014,.135]],.0023,tint(shoe,1.5),4);
      for (let j=0;j<3;j++) {
        const y=.027-.010*j, z=.076+.017*j;
        b.tube([[-.029,y-.003,z],[0,y+.004,z+.006],[.029,y-.003,z]],.003,player?trim:ivory,5);
        if(player) b.tube([[-.027,y-.004,z],[0,y-.001,z+.011],[.027,y-.013,z+.017]],.0028,id==='chen'?0x9fb5c7:trim,5);
      }
      b.tab(0,.019,-.059,.023,.051,.010,player?trim:brass);
    }
    function sleeve(b,o,s,upper) {
      const {coat,trim,player,arm,fore,skin,id}=o;
      const shade=tint(coat,.66), lighter=tint(coat,1.31), rolled=id==='mechanic'||id==='pupil';
      const short=id==='aye';
      if(id==='kid'||id==='porter'||id==='school'){
        const k=id==='porter'?1.13:id==='kid'?.935:1;
        if(upper){
          b.loft([[-arm-.025,.027,.03],[-arm-.001,.042*k,.04*k],[-arm+.064,.039*k,.043*k],[-.137,.045*k,.049*k],[-.056,.051*k,.056*k],[.005,.052*k,.059*k],[.035,.038*k,.042*k,-s*.009,0],[.045,.022,.025,-s*.018,0]],skin,12);
          if(id==='school'){
            b.loft([[-.177,.062,.067],[-.151,.059,.063],[-.052,.064,.069],[.013,.057,.065],[.038,.038,.045,-s*.008]],coat,12,.89);
            b.loft([[-.178,.063,.068],[-.159,.062,.067]],trim,12,.89,false);
          }
        }else{
          b.loft([[-fore-.013,.025,.022],[-fore+.045,.029*k,.028*k],[-.112,.04*k,.043*k],[-.036,.043*k,.045*k],[-.008,.042*k,.042*k],[.022,.034,.034]],skin,11);
        }
        return;
      }
      if(upper&&rolled){
        const r=id==='pupil'?1.12:1;
        b.loft([[-arm-.026,.045,.049],[-arm+.005,.059*r,.062*r],[-arm+.039,.055*r,.058*r,0,.004,.81],[-.221,.065*r,.071*r],[-.196,.062*r,.068*r,0,0,.91],[-.127,.068*r,.071*r],[-.029,.074*r,.077*r],[.013,.059,.069],[.048,.041,.049,-s*.012],[.052,.019,.024,-s*.024]],coat,12,.88);
        b.tube([[s*.067,.004,.017],[s*.071,-.099,.022],[s*.066,-.218,.019],[s*.057,-.286,.017]],.0027,lighter,5);
        b.tube([[-s*.038,-.199,.048],[s*.016,-.181,.074],[s*.053,-.171,.052]],.0032,shade,4);
        return;
      }
      if(upper&&short) {
        b.loft([[-arm-.027,.023,.026],[-arm-.010,.036,.038],[-arm+.020,.036,.040],[-.218,.039,.045],[-.134,.044,.049],[-.076,.046,.052],[.006,.045,.050],[.026,.023,.034,-s*.007,0]],skin,12);
        // Shorter race sleeve reveals the pale skin once protected by training tees.
        b.loft([[-.214,.041,.046],[-.175,.044,.050],[-.115,.047,.052]],0xe2a77d,12,1,false);
        b.loft([[-.148,.057,.064],[-.126,.058,.065],[-.074,.066,.070],[.001,.059,.063],[.025,.044,.049,-s*.010,0],[.032,.023,.037,-s*.010,0]],coat,12,.93);
        b.loft([[-.150,.058,.065],[-.132,.059,.067]],trim,12,.93,false);
        b.tube([[s*.054,.004,.016],[s*.064,-.071,.021],[s*.052,-.14,.030]],.004,piping,5);
        if(s<0) b.tube([[s*.038,-.235,.019,.0003],[s*.032,-.248,.027,.0022],[s*.016,-.274,.038,.0018],[s*.011,-.281,.039,.0003]],.002,0xe2b38d,5);
        return;
      }
      if (upper) {
        b.shellLoft([[-arm-.029,.039,.043],[-arm+.004,.050,.057],[-arm+.026,.048,.052,0,.003,.9],[-arm+.048,.051,.056,0,.003],[-.161,.053,.060],[-.098,.058,.067],[-.035,.061,.071],[.004,.055,.064],[.014,.044,.051,-s*.021,0],[.025,.024,.043,-s*.043,0]],coat,12,.92,player);
        if(player) {
          b.loft([[-.130,.058,.066],[-.111,.060,.069]],trim,12,.92,false);
          b.loft([[-.140,.057,.065],[-.135,.058,.066]],piping,12,.92,false);
          if(id==='ji') b.loft([[-.11,.061,.069],[-.058,.073,.081],[.002,.069,.073],[.016,.044,.051,-s*.020,0],[.026,.025,.044,-s*.041,0]],trim,14,.91);
        } else {
          b.loft([[-.142,.057,.065],[-.107,.060,.068]],shade,12,.92,false);
          b.loft([[-.113,.0605,.0685],[-.108,.061,.069]],lighter,12,.92,false);
        }
        b.tube([[s*.049,.003,.028],[s*.056,-.049,.031],[s*.051,-.102,.033]],.0021,lighter,4);
        if(!player)b.tube([[-s*.041,-arm+.075,.031,.0005],[s*.009,-arm+.053,.059,.0035],[s*.042,-arm+.042,.032,.0003]],.002,shade,4);
      } else {
        const hem=rolled?-.105:-fore+(id==='lin'?.080:.055);
        const skinRows=[[-fore-.013,.025,.022],[-fore+.038,.029,.027],[-.143,.034,.037],[-.066,.039,.044],[0,.037,.041],[.017,.025,.028]];
        if(player&&!short){
          const cut=hem+.026,keep=skinRows.filter(r=>r[0]<cut),a=keep[keep.length-1],b0=skinRows[keep.length],f=(cut-a[0])/(b0[0]-a[0]);
          keep.push([cut,mix(a[1],b0[1],f),mix(a[2],b0[2],f)]);b.loft(keep,skin,10);
        }else b.loft(skinRows,skin,10);
        if(!short) {
          b.shellLoft([[hem,.037,.042],[hem+.018,.042,.047],[hem+.036,.040,.045,0,.002,.88],[Math.max(-.109,hem+.048),.045,.05,0,.003],[-.044,.049,.055],[.001,.049,.053],[.025,.034,.044]],coat,10,1,player);
          b.loft([[hem-.008,.038,.042],[hem-.002,.043,.047],[hem+.015,.044,.048],[hem+.024,.042,.046]],rolled?lighter:shade,10,.94,false);
          if(!player)b.tube([[s*.038,-.038,.035,.0003],[0,-.045,.056,.0033],[-s*.036,-.068,.037,.0005]],.002,shade,4);
          const cuffBase=-fore+(s===1?.058:.012);
          if(!rolled) b.loft([[cuffBase,.037,.041],[hem+.004,.038,.043]],id==='ji'?coat:trim,10,.89,false);
          if(player) b.loft([[hem+.006,.045,.049],[hem+.011,.045,.049]],piping,12,.92,false);
        }
        if(id==='aye'&&s<0) {
          b.loft([[-fore+.014,.030,.028],[-fore+.043,.031,.030]],0xe2a77d,12,.96,false);
          b.tube([[.019,-.085,.038,.0002],[.008,-.105,.041,.0022],[-.005,-.113,.040,.002],[-.021,-.143,.031,.0003]],.002,0xe5b394,5);
        }
        if(id==='cheng'&&s<0) {
          b.loft([[-.199,.047,.052],[-.178,.048,.053],[-.148,.046,.051]],graphite,12,.82,false);
          b.tab(0,-.173,.053,.050,.052,.010,metal,.004);
          b.tab(0,-.173,.060,.038,.040,.006,0x292933,.003);
          b.tube([[0,-.173,.062],[0,-.173,.069]],.015,trim,8,true);
          b.tab(0,-.173,.070,.015,.006,.003,silver,.001);
        }
        if (player && s===1) {
          b.loft([[-fore+.001,.034,.033],[-fore+.006,.039,.037],[-fore+.052,.039,.037],[-fore+.056,.034,.032]],ink,12,.90);
          for(const y of [-fore+.006,-fore+.048]) b.loft([[y,.040,.038],[y+.005,.040,.038]],metal,12,.9,false);
          b.tab(.000,-fore+.029,.037,.034,.041,.010,strap,.003);
        }
      }
    }
    function palm(b,o,s) {
      const c=o.skin;
      b.loft([[-.098,.031,.013,0,.001],[-.089,.038,.017,0,0],[-.067,.040,.019,0,0],[-.039,.035,.021,0,0],[-.009,.027,.020,0,0],[.015,.025,.021,0,0]],c,18,.79);
      b.tube([[-s*.019,-.032,-.003,.018],[-s*.035,-.052,-.009,.015],[-s*.046,-.069,-.016,.012],[-s*.051,-.089,-.023,.009],[-s*.048,-.093,-.027,.005]],.011,c,11,true);
      // The index stays independent from the curled set for the six-way gesture.
      b.tube([[-s*.028,-.088,0,.0104],[-s*.029,-.121,.000,.0097],[-s*.030,-.146,-.001,.0083],[-s*.030,-.162,-.004,.0075],[-s*.030,-.166,-.005,.004 ]],.008,c,11,true);
      if(o.player) {
        const nail=tint(c,1.10),crease=tint(c,.85);
        b.oval(-s*.030,-.154,.0019,.0046,.007,.0009,nail,10,5);
        b.oval(-s*.049,-.085,-.017,.0035,.0057,.0008,nail,9,4);
        b.tube([[-s*.033,-.080,.013],[-s*.017,-.074,.017],[s*.009,-.073,.018]],.0006,crease,5);
      }
    }
    function fingers(b,o,s) {
      for(let i=0;i<3;i++) {
        const x=s*(-.009+.018*i), y=[-.082,-.074,-.059][i];
        b.tube([[x,.006,.000,.010],[x,y*.45,.000,.0095],[x,y*.70,-.002,.0087],[x,y*.95,-.005,.0075],[x,y,-.007,.0035 ]],.009,o.skin,10,true);
        if(o.player){const nail=tint(o.skin,1.09),crease=tint(o.skin,.87);
          b.oval(x,y+.009,-.001,.0049,.006,.0011,nail,9,4);
          b.tube([[x-.004,y*.47,.008],[x,y*.50,.009],[x+.004,y*.49,.008]],.00048,crease,4);
        }
      }
    }
    // Pose solver state is reused for every limb. All coordinates below are in the
    // actor's unscaled local frame; solving never queries or modifies the world root.
    const axis=new V(), side=new V(), bend=new V(), joint=new V(), tip=new V(), ny=new V(), nz=new V(), basis=new M();
    const wristOffset=new V(0,-.065,-.019), tmp=new V(), desired=new V(), elbow=new V();
    const foreDir=new V(), inward=new V(), handQ=new Q(), targetQ=new Q(), upperOrigin=new V();
    function orient(obj,p,q,x) {
      ny.subVectors(p,q).normalize(); nz.crossVectors(x,ny).normalize();
      obj.position.copy(p); obj.quaternion.setFromRotationMatrix(basis.makeBasis(x,ny,nz));
    }
    function solve(upper,lower,origin,want,pole,l1,l2,isArm) {
      axis.subVectors(want,origin);
      const len=axis.length(), d=clamp(len,Math.abs(l1-l2)+.0001,l1+l2-.00015);
      if (len<.0001) axis.set(0,-1,0); else axis.multiplyScalar(1/len);
      tip.copy(origin).addScaledVector(axis,d);
      bend.copy(pole).addScaledVector(axis,-pole.dot(axis));
      if(bend.lengthSq()<.00005) {
        if(Math.abs(axis.z)<.8) bend.set(0,0,1); else bend.set(0,-1,0);
        bend.addScaledVector(axis,-bend.dot(axis));
      }
      bend.normalize();
      const a=(l1*l1-l2*l2+d*d)/(2*d);
      joint.copy(origin).addScaledVector(axis,a).addScaledVector(bend,Math.sqrt(Math.max(0,l1*l1-a*a)));
      side.crossVectors(bend,axis).normalize(); if(isArm) side.negate();
      orient(upper,origin,joint,side); orient(lower,joint,tip,side);
    }
    function alignPalm(q,dx,dy,dz,nx,ny0,nz0) {
      foreDir.set(-dx,-dy,-dz).normalize(); inward.set(-nx,-ny0,-nz0).normalize();
      side.crossVectors(foreDir,inward);
      if(side.lengthSq()<.0001) side.set(1,0,0); else side.normalize();
      nz.crossVectors(side,foreDir).normalize();
      q.setFromRotationMatrix(basis.makeBasis(side,foreDir,nz));
    }
    function jointShell(model,upper,lower,length,name) {
      const src=g=>g.children.find(m=>m.isMesh&&m.geometry.userData.jointShell);
      const up=src(upper),lo=src(lower);
      if(!up||!lo)return null;
      const U=up.geometry.userData.jointShell,L=lo.geometry.userData.jointShell;
      const blend=name.includes('trousers')?.100:.086,n=16;
      const radius=(S,y)=>{
        const r=S.rows;let i=1;while(i<r.length-1&&y>r[i][0])i++;
        const a=r[i-1],b=r[i],t=clamp((y-a[0])/(b[0]-a[0]),0,1);
        return Array.from({length:6},(_,k)=>mix(a[k]??(k===5?1:0),b[k]??(k===5?1:0),t));
      };
      const rings=[];
      for(const r of [...U.rows].reverse())if(r[0]>-length+blend)rings.push({type:0,r});
      const r0=radius(U,-length+blend),r1=radius(L,-blend);
      // 9 rows on a tangent-continuous quadratic fairing, including both joins.
      for(let i=0;i<=8;i++)rings.push({type:1,t:i/8,r:r0.map((v,k)=>mix(v,r1[k],i/8))});
      for(const r of [...L.rows].reverse())if(r[0]<-blend)rings.push({type:2,r});
      const compression=new Float32Array(rings.length*n);
      const pos=new Float32Array(rings.length*n*3),col=new Float32Array(pos.length),uv=new Float32Array(rings.length*n*2),indices=[];
      const hue=color(U.c);
      for(let j=0;j<rings.length;j++)for(let k=0;k<n;k++){
        const i=j*n+k,r=rings[j].r,l=r[5]??1;
        col[3*i]=hue.r*l;col[3*i+1]=hue.g*l;col[3*i+2]=hue.b*l;
        uv[2*i]=(k/n-.5)*TAU*Math.max(r[1],r[2])/.032;
        const at=rings[j],h=at.type===1?mix(-length+blend,-length-blend,at.t):r[0]-(at.type===2?length:0);
        uv[2*i+1]=h/.032;
        compression[i]=.13+.87*Math.exp(-(((h+length)/blend)**2));
        if(j){const a=(j-1)*n+k,b=(j-1)*n+(k+1)%n,c=j*n+k,d=j*n+(k+1)%n;indices.push(a,c,b,b,c,d);}
      }
      // End caps are ONLY at the original garment's proximal/distal limits,
      // never duplicated around the elbow/knee.
      for(let k=1;k<n-1;k++)indices.push(0,k,k+1,(rings.length-1)*n,(rings.length-1)*n+k+1,(rings.length-1)*n+k);
      const geo=new T.BufferGeometry();
      geo.setAttribute('epFold',new T.BufferAttribute(compression,1));
      geo.setAttribute('position',new T.BufferAttribute(pos,3).setUsage(T.DynamicDrawUsage));geo.setAttribute('color',new T.BufferAttribute(col,3));geo.setAttribute('uv',new T.BufferAttribute(uv,2));geo.setAttribute('epSkin',new T.BufferAttribute(new Float32Array(pos.length/3),1));geo.setIndex(indices);
      const mesh=new T.Mesh(geo,cloth);mesh.name=name;mesh.castShadow=mesh.receiveShadow=true;mesh.frustumCulled=true;
      // Dynamic shell is the ONLY main clothing skin in this chain, not a covering.
      model.add(mesh);mesh.userData={jointShell:true,rings:rings.length,radial:n};
      const J=new V(),A=new V(),B=new V(),C=new V(),d1=new V(),d2=new V(),tangent=new V(),xaxis=new V(),zaxis=new V(),center=new V(),point=new V(),normal=new V(),corner=new V();
      const ringCenters=rings.map(()=>new V()),radialPoint=new V(),otherDelta=new V();
      // These rest profiles are immutable. All joint bending and contact tests
      // below still use the current pose, including the inner elbow compression.
      const profiles=rings.map(o=>{
        const power=mix(U.p,L.p,o.type===1?o.t:o.type===2?1:0);
        return Array.from({length:n},(_,k)=>{
          const a=TAU*k/n;
          return [o.r[1]*shape(sin(a),power),o.r[2]*shape(cos(a),power),Math.abs(cos(a))];
        });
      });
      const lastUp=new V(),lastLo=new V(),qUp=upper.quaternion.clone(),qLo=lower.quaternion.clone();
      let lastVersion=-1;
      function update(){
        if(lastVersion===geo.attributes.position.version&&lastUp.equals(upper.position)&&lastLo.equals(lower.position)&&
           qUp.equals(upper.quaternion)&&qLo.equals(lower.quaternion))return;
        J.copy(lower.position);
        A.set(0,-length+blend,0).applyQuaternion(upper.quaternion).add(upper.position);
        B.copy(J);C.set(0,-blend,0).applyQuaternion(lower.quaternion).add(lower.position);
        d2.copy(A).add(C).addScaledVector(B,-2).multiplyScalar(2);
        for(let j=0;j<rings.length;j++){
          const o=rings[j],r=o.r;
          let bendLimit=Infinity,inside=0;
          if(o.type===1){
            const t=o.t,u=1-t;
            center.copy(A).multiplyScalar(u*u).addScaledVector(B,2*u*t).addScaledVector(C,t*t);
            d1.copy(B).sub(A).multiplyScalar(2*u).addScaledVector(corner.copy(C).sub(B),2*t);
            const speed=d1.length();tangent.copy(d1).normalize().negate();xaxis.set(1,0,0).applyQuaternion(upper.quaternion);zaxis.crossVectors(xaxis,tangent).normalize();
            const kappa=normal.crossVectors(d1,d2).length()/Math.max(1e-8,speed*speed*speed);
            // Limit only the concave side at deep joint compression; convex
            // fabric stays at its original radius. Avoid offset-curve cusps.
            bendLimit=.80/Math.max(.0001,kappa);inside=Math.sign(d2.dot(zaxis));
            center.addScaledVector(xaxis,r[3]||0).addScaledVector(zaxis,r[4]||0);
          }else{
            const g=o.type===0?upper:lower;center.set(r[3]||0,r[0],r[4]||0).applyQuaternion(g.quaternion).add(g.position);
            xaxis.set(1,0,0).applyQuaternion(g.quaternion);zaxis.set(0,0,1).applyQuaternion(g.quaternion);
          }
          for(let k=0;k<n;k++){
            const pr=profiles[j][k],x=pr[0];
            let z=pr[1];
            if(o.type===1&&z*inside>0)z=inside*Math.min(Math.abs(z),bendLimit*pr[2]+.002);
            point.copy(center).addScaledVector(xaxis,x).addScaledVector(zaxis,z);
            const i=(j*n+k)*3;pos[i]=point.x;pos[i+1]=point.y;pos[i+2]=point.z;
          }
          ringCenters[j].copy(center);
        }
        // At deep bends the two straight sections themselves may touch well
        // beyond the rounded elbow. Compress only radial vectors approaching a
        // non-adjacent centreline section to the local bisector; distinct
        // rings cannot protrude into one another's inboard territory.
        for(let j=0;j<rings.length;j++)for(let k=0;k<n;k++){
          const i=(j*n+k)*3,center=ringCenters[j];radialPoint.set(pos[i],pos[i+1],pos[i+2]).sub(center);
          let f=1;
          for(let q=0;q<rings.length;q++){
            if(Math.abs(q-j)<2)continue;
            otherDelta.subVectors(ringCenters[q],center);
            const dot=radialPoint.dot(otherDelta);
            if(dot<=1e-8)continue;
            f=Math.min(f,.92*otherDelta.lengthSq()/(2*dot));
          }
          if(f<1){radialPoint.multiplyScalar(Math.max(.12,f)).add(center);pos[i]=radialPoint.x;pos[i+1]=radialPoint.y;pos[i+2]=radialPoint.z;}
        }
        geo.attributes.position.needsUpdate=true;geo.computeVertexNormals();geo.computeBoundingSphere();
        lastUp.copy(upper.position);lastLo.copy(lower.position);qUp.copy(upper.quaternion);qLo.copy(lower.quaternion);
        lastVersion=geo.attributes.position.version;
      }
      return update;
    }
    function makeActor(parent,id) {
      if(!Object.prototype.hasOwnProperty.call(COSTUME,id)) throw new Error('Unknown EP02 actor: '+id);
      const [name,skin,hair,coat,pants,trim,shoe,shoulder,phase]=COSTUME[id];
      const east=id==='lin'||id==='cheng'||id==='ji', west=id==='zhou'||id==='chen'||id==='aye';
      const player=east||west, girl=id==='cheng'||id==='zhou'||id==='xu'||id==='dyer', old=id==='granny'||id==='mechanic', kid=id==='kid';
      // Preserve the original 6.5-head rig transform. The new face starts
      // 15 mm above this old modelling origin, measuring 7.0 heads to the crown.
      const height=HEIGHT[id], scale=height/1.76, baseHead=kid?1.235:id==='school'?1.115:girl?1.025:1;
      const headScale=player?1.76/(6.5*.237):baseHead, hipY=kid?.893:.935;
      const neckY=1.76-.237*headScale-hipY, shoulderY=1.76-.237*baseHead-hipY-(kid?.100:.089);
      const thigh=(hipY-.075)*.504, shin=(hipY-.075)*.496;
      const arm=kid?.293:.312, fore=kid?.243:.265;
      const o={id,skin,hair,coat,pants,trim,shoe,shoulder,player,girl,old,kid,neckY,shoulderY,thigh,shin,arm,fore};
      const g=(p,n)=>K.g(p,0,0,0,n);
      const root=g(parent,name); if(typeof K.live==='function') K.live(root);
      const model=g(root,'local rig'),hips=g(model,'hips'),body=g(model,'chest'),head=g(body,'head');
      model.scale.setScalar(scale); head.position.set(0,neckY,.012); head.scale.setScalar(headScale);
      const part=(p,n,f,material=cloth)=>mesh(p,id+'/'+n,b=>{b.skinColor=skin;if(id==='aye')b.skinVariants=new Set([0xe2a77d,0xe2b38d,0xe5b394]);f(b);},material);
      part(hips,'seat',b=>{
        b.loft([[player?-.054:-.084,player?.058:.085,player?.043:.063,0,0,player?.88:.78],[player?-.038:-.058,player?.118:.132,player?.079:.091,0,-.004],[-.009,.152,.105,0,-.004],[.060,id==='zhou'?.124:.146,id==='zhou'?.079:.098],[.095,id==='zhou'?.115:.138,id==='zhou'?.074:.091]],pants,14,.86);
        if(player) {
          if(id==='zhou') b.loft([[.035,.132,.087],[.052,.127,.082],[.079,.120,.078]],trim,16,.83,false);
          else b.loft([[.035,.153,.106],[.052,.150,.103],[.079,.146,.101]],graphite,16,.83,false);
        }
      });
      part(body,'jacket',b=>torso(b,o));
      if(id==='zhou')part(body,'long hair drape',b=>zhouHairDrape(b,o),hairMat);
      const portrait=part(head,'portrait',b=>face(b,o),skinMat);
      part(head,'hair',b=>coiffure(b,o),hairMat);
      if(id==='lin'||id==='xu') part(head,'silver frames',b=>frames(b,id),hardware);
      if(id==='mechanic')part(head,'reading glasses',readingGlasses,hardware);
      if(id==='chen') part(head,'headset',headset,hardware);
      if(id==='cheng') part(head,'gear clip',gearClip,hardware);
      const lights=[],sides=[]; let slipperR=null,slipperL=null;
      for(const s of [1,-1]) {
        const tag=s>0?'L':'R', limb=n=>g(model,n+'.'+tag);
        const a={s,tag,thigh:limb('thigh'),calf:limb('calf'),foot:limb('foot'),arm:limb('upper arm'),fore:limb('forearm'),hand:limb('hand'),override:null,footGoal:new V()};
        part(a.thigh,tag+' upper leg',b=>trousers(b,o,s,true)); part(a.calf,tag+' lower leg',b=>trousers(b,o,s,false));
        part(a.foot,tag+' shoe',b=>boot(b,o,s,false),shoeMat);
        if(id==='aye') { const slip=part(a.foot,tag+' sandal',b=>boot(b,o,s,true),shoeMat); if(s===-1) slipperR=slip;else slipperL=slip; }
        part(a.arm,tag+' jacket sleeve',b=>sleeve(b,o,s,true));part(a.fore,tag+' cuff',b=>sleeve(b,o,s,false));
        if(player && s===1) for(let j=0;j<2;j++) {
          const m=mesh(a.fore,'bracelet/'+j,b=>{
            const y=-fore+.013+.018*j;
            b.loft([[y,.040,.038],[y+.012,.040,.038]],0xffffff,12,.90,false);
            b.tab(0,y+.006,.043,.027,.011,.004,0xffffff,.001);
          },lamps[east?1:2]);
          lights.push(m);
        }
        part(a.hand,tag+' palm',b=>palm(b,o,s),skinMat);
        a.fingers=part(a.hand,tag+' fingers',b=>fingers(b,o,s),skinMat); a.fingers.position.y=-.093;
        a.mark=g(a.hand,'hand'+tag); a.mark.position.copy(wristOffset);
        a.shoeBounds=()=>{const out=new T.Box3();for(const shoe of a.foot.children)if(shoe.visible&&shoe.isMesh){if(!shoe.geometry.boundingBox)shoe.geometry.computeBoundingBox();shoe.updateMatrix();out.union(shoe.geometry.boundingBox.clone().applyMatrix4(shoe.matrix));}return out};
        sides.push(a);
      }
      const clothes=[];
      if(player)for(const a of sides){
        const p=jointShell(model,a.thigh,a.calf,thigh,id+'/'+a.tag+' articulated trousers');
        const j=jointShell(model,a.arm,a.fore,arm,id+'/'+a.tag+' articulated sleeve');
        if(p)clothes.push(p);if(j)clothes.push(j);
      }
      const updateClothes=()=>{for(const fn of clothes)fn();};
      let lastCharge=-1,wasOut=null;
      const right=sides[1],left=sides[0];
      // External contact overrides use metres in root space and remain until cleared.
      function target(which,x,y,z) {
        const a=which==='L'||which==='left'||which===left.mark?left:right;
        if(x==null) a.override=null;
        else {
          if(!a.override) a.override=new V();
          if(typeof x==='object') a.override.set(x.x===undefined?x[0]:x.x,x.y===undefined?x[1]:x.y,x.z===undefined?x[2]:x.z);
          else a.override.set(x,y,z);
          a.override.multiplyScalar(1/scale);
        }
        return actor;
      }
      function setSlipper(visible,side='R') { const slip=side==='L'?slipperL:slipperR;if(slip)slip.visible=!!visible;return actor; }
      function blink(t) {
        if(!player)return;
        // Time belongs to the stage. Pausing, scrubbing and replaying return
        // the same eyelid pose on both members of any pair.
        const dt=((t+phase*.51)%4.81+4.81)%4.81-3.21;
        const k=clamp(1-Math.abs(dt)/(dt<0?.106:.159),0,1);
        portrait.morphTargetInfluences[0]=k*k*(3-2*k);
      }
      let panelActive=false, panelHands=null;
      function pose(kind='idle',time=0,amount=1,charges=2,out=false) {
        if(panelActive){
          // The station uses a local rig offset, never alters the director's root mark.
          model.position.set(0,0,0);
          if(actor.base){actor.base.position.x=root.position.x;actor.base.position.z=root.position.z;}
          for(const p of panelHands)p.mesh.geometry=p.rest;
          panelActive=false;
        }
        const t=Number.isFinite(time)?time:0,A=clamp(amount,0,1), breath=sin(t*2.45+phase), sway=sin(t*1.12+phase);
        if(lastCharge!==charges||wasOut!==out) {
          for(let j=0;j<lights.length;j++) lights[j].material=lamps[out?3:j<charges?(east?1:2):0];
          lastCharge=charges; wasOut=out;
        }
        const walk=kind==='walk', run=kind==='run', push=kind==='push', sit=kind==='sit';
        const hoseReach=kind==='hoseReach', low=kind==='crouch'||kind==='rescue'||hoseReach, kneel=kind==='kneel'||kind==='kneelPress', prone=kind==='prone';
        const waterBrace=kind==='waterBrace',swim=kind==='swim',stroke=sin(t*4.55+phase);const hang=kind==='hang',clutch=kind==='clutch',lift=clutch?clamp(actor.lift||0,0,1):0,fall=kind==='fall', press=kind==='press'||kind==='rescue'||kneel;
        const carry=kind==='carry', hold=kind==='hold'||kind==='wheel', point=kind==='point', reach=kind==='reach';
        const wave=kind==='wave'||kind==='signal', listen=kind==='listen', high=kind==='highfive';
        const spin=t*(run?10.9:push?5.3:7.1)+phase, step=sin(spin), gait=walk||run||push;
        const neutralPitch=(old?.136:.035)+.004*breath, floor=.076;
        let pitch=neutralPitch, yaw=.022*sway, roll=.006*sway, look=0, nod=0;
        let x=.004*sway,y=hipY-.003+.0022*breath,z=0;
        if(gait) {
          pitch=push?.32:run?.276:.11; yaw=(run?.175:.096)*step; roll=.035*cos(spin);
          y=hipY-(run?.069:push?.05:.027)+(run?.041:.020)*cos(2*spin); x=.024*cos(spin); z=push?-.042:0;
        } else if(sit) {y=.518;z=-.055; pitch=old?.167:.087; nod=.055;}
        else if(swim){y=.235+.025*cos(t*9.1+phase);z=.035;pitch=1.18+.075*stroke;nod=-.42;roll=.018*stroke;}
        else if(waterBrace){y=hipY-.115-.012*breath;z=-.025;pitch=.28+.024*breath;nod=-.18;roll=.030*sway;}
        else if(prone) {y=.189;z=0;pitch=1.471;nod=-.47;look=.13;roll=.025*sway;}
        else if(kneel) {y=id==='chen'||id==='ji'?.509:.501;z=-.084;pitch=.278;roll=.061;nod=-.19;}
        else if(low) {const extension=hoseReach?clamp(actor.hoseLean||0,0,.18):0;y=kind==='rescue'?.600:hoseReach?.50:.479; z=hoseReach?.062+extension:-.159; pitch=kind==='rescue'?.399:hoseReach?.90+extension*.6:.683; nod=hoseReach?-.31:-.26;}
        else if(clutch){y=.363+.278*lift;z=-.092;pitch=1.102-.617*lift;roll=.08*lift;nod=-.35-.07*lift;}
        else if(hang) {y=.659;z=-.068;pitch=.51+.04*sway;roll=.14;nod=-.19;}
        else if(fall) {y=.802;z=-.019;pitch=-.23+.10*sway;roll=-.19;nod=-.12;}
        else if(press) {y=hipY-.045;z=-.018;pitch=.205; yaw=.086; nod=.105;}
        else if(hold) {y=hipY-.088;z=-.054;pitch=.315;roll=.055*sin(t*1.9);}
        else if(carry) {y=hipY-.049;pitch=-.046;nod=.177;}
        else if(reach) {const lean=actor.lean||0;y=hipY-.067+lean*.29;z=-.025+lean*.171;pitch=.38+lean*1.43;yaw=.167;nod=-.153;}
        else if(point) {yaw=.18; pitch=.095; look=.037;nod=-.043;}
        else if(high||wave) {yaw=.091; pitch=.145;nod=-.11;}
        else if(listen) {pitch=.156;roll=-.099; look=.24;nod=.060;}
        x=mix(.004*sway,x,A);y=mix(hipY-.003+.0022*breath,y,A);z*=A;
        pitch=mix(neutralPitch,pitch,A);yaw=mix(.022*sway,yaw,A);roll=mix(.006*sway,roll,A);
        // Place feet first. Limit pelvis height by both planted legs, so stretching
        // a stride cannot make the shorter leg hover or push a sole below the street.
        for(const a of sides) {
          const s=a.s, slip=s===-1?slipperR:slipperL,bare=slip&&!slip.visible;
          let fx=s*.102,fy=floor-(bare?.022:0),fz=s*.018, footAngle=0;
          if(gait) {
            const lift=Math.max(0,s*cos(spin));
            fz=s*step*(run?.345:push?.160:.233);
            fy+=lift*lift*(run?.177:push?.055:.089); fx=s*(run?.069:.087);
            footAngle=lift*lift*(run?.53:.26);
          } else if(sit) {fx=s*.124;fz=.394+s*.037;}
          else if(swim){fx=s*.105;fz=-.64+s*.13*stroke;fy=.16+.065*s*stroke;footAngle=.72+.15*s*stroke;}
          else if(waterBrace){fx=s*.10;fz=.15+s*.085;fy=.16+s*.035;footAngle=.19+s*.035;}
          else if(prone) {fx=s*.153;fz=-.785+s*.016;fy=.175;footAngle=1.23;}
          else if(kneel) {
            if(s===1) {fx=.146;fz=.311;} else {fx=-.139;fz=-.473;fy=.189;footAngle=1.39;}
          } else if(low) {fx=s*.158; fz=s*.068+(hoseReach?clamp(actor.hoseLean||0,0,.18)*.25:0);}
          else if(clutch){fx=s*.151;fy+=lift*(.26+s*.072+.027*sway);fz=.067*s+lift*(.196+s*.074);footAngle=lift*(.371+s*.15);}
          else if(hang) {fx=s*.151;fy=.258+s*.068+.026*sway;fz=.161+s*.121;footAngle=.36+s*.15;}
          else if(fall) {fx=s*.258;fy=.285+s*.151;fz=s*.201+.04*breath;footAngle=.526;}
          else if(press||hold||carry||reach) {fx=s*.145;fz=-s*(.123-(actor.lean||0)*.59);}
          const p=a.footGoal;
          p.set(mix(s*.102,fx,A),mix(floor-(bare?.022:0),fy,A),mix(s*.018,fz,A));
          const rollFoot=footAngle*A;
          a.foot.rotation.set(rollFoot,s*(low?.20:.096),0,'YXZ');
          // Keep the toe on its support plane while the heel rises through a kneel.
          if(rollFoot>0) {
            const c=cos(rollFoot), u=sin(rollFoot);
            p.y=Math.max(p.y,bare?.054*c+.176*u:Math.max(.076*c+.182*u,.070*c+.189*u,.062*c+.191*u,id==='aye'?Math.max(.056*c+.201*u,.044*c+.205*u):.048*c+.193*u));
          }
          // Optional EP07 actual stair gait: real native leg IK, not moving the
          // whole character root against a hypothetical ramp. Default EP02/EP07
          // animation remains unchanged unless its caller explicitly supplies it.
          if(typeof actor.stairFootOverride==='function'){
            const override=actor.stairFootOverride({side:s,goal:p.clone(),scale,bounds:a.shoeBounds(),rotation:a.foot.quaternion.clone()});
            if(override?.position){p.copy(override.position);if(override.rotation)a.foot.quaternion.copy(override.rotation);}
          }
          const dx=p.x-(x+s*.086),dz=p.z-z, L=thigh+shin-.0007;
          y=Math.min(y,p.y+Math.sqrt(Math.max(.0001,L*L-dx*dx-dz*dz)));
        }
        hips.position.set(x,y,z); hips.rotation.set(.077*pitch,-.34*yaw,-.21*roll);
        body.position.copy(hips.position); body.rotation.set(pitch,yaw,roll,'YXZ');
        head.rotation.set(nod*A-.42*pitch+.008*breath,look*A+.049*sway-.34*yaw,-roll*.43+.008*breath,'YXZ');
        for(const a of sides) {
          const s=a.s, R=s===-1;
          upperOrigin.set(x+s*.086,y,z);
          elbow.set(s*(low?.27:.084),kneel&&R?-1:.023,kneel&&R?.08:1);
          solve(a.thigh,a.calf,upperOrigin,a.footGoal,elbow,thigh,shin,false);
          a.foot.position.copy(tip);
          upperOrigin.set(s*shoulder,shoulderY,0).applyQuaternion(body.quaternion).add(body.position);
          const ix=s*(shoulder+(girl?.090:.065)),iy=hipY-.121+.005*breath,iz=.067+s*.022+.009*sway;
          let hx=ix,hy=iy,hz=iz,dx=0,dy=-1,dz=.10,nx=-s,ny0=0,nz0=0;
          let ex=s*.31,ey=-.103,ez=-1,curl=.26;
          if(walk||run) {
            const swing=-s*step;
            hx=s*(shoulder+.054)-s*.039*swing; hy=hipY+(run?.099:-.068)+(run?.112:.061)*swing;
            hz=(run?.18:.056)+(run?.326:.262)*swing;dy=run?-.31:-1;dz=run?.94:.29+.48*swing;
            ex=s*.21;ey=-.48;curl=run?1.1:.49;
          } else if(push) {
            hx=s*.173/scale;hy=1.012/scale;hz=.509/scale;dx=0;dy=-.08;dz=1;nx=0;ny0=-1;nz0=-.08;ex=s*.45;ey=-.89;ez=-.32;curl=1.13;
          } else if(carry) {
            // Core root at (0,.76,.427): grip opposite struts of its 480 mm glazed drum.
            hx=s*.245/scale;hy=1.113/scale;hz=.413/scale;dx=.01*s;dy=.18;dz=1;nx=-s;ny0=.08;nz0=.01;ex=s;ey=-.89;ez=-.15;curl=.19;
          } else if(hold) {
            const waveAt=sin(t*1.84)*.35;
            hx=s*.246*cos(waveAt)/scale;hy=(1.18+s*.246*sin(waveAt))/scale;hz=.490/scale;
            dx=-s;dy=.15;dz=.81;nx=-s;ny0=.03;nz0=-.55;ex=s*.96;ey=-.76;ez=-.36;curl=1.25;
          } else if(press&&R) {
            hx=-.11/scale;hy=1.06/scale;hz=.43/scale;dx=0;dy=0;dz=1;nx=0;ny0=-1;nz0=0;ex=-.67;ey=-.68;ez=-.28;curl=0;
            if(kind==='rescue') {dy=cos(1.21);dz=sin(1.21);ny0=-dz;nz0=dy;}
          } else if((point||reach)&&R) {
            hx=reach?-.094:-.117;hy=reach?1.239:1.405;hz=reach?.771:.661;
            dx=.113;dy=reach?-.20:.026;dz=1;nx=.76;ny0=reach?-.22:-.67;nz0=.01;ex=-.39;ey=-1;ez=-.44;curl=point?1.37:.126;
          } else if(high&&R || wave&&(R||kind==='signal')) {
            hx=high?-.055/scale:s*(.30+.103*sin(t*5));hy=high?1.44/scale:1.737+.028*breath;hz=high?.523/scale:.216;
            dx=high?0:s*.45*sin(t*5);dy=1;dz=0;nx=0;ny0=0;nz0=1;ex=s*.76;ey=-1;ez=-.50;curl=.028;
          } else if(swim) {
            const k=.5+.5*s*stroke;hx=s*(.17+.06*k);hy=.24+.25*k;hz=.48+.38*k;dx=0;dy=-.18;dz=1;nx=-s*.25;ny0=-.85;nz0=0;ex=s*.7;ey=-.43;ez=-.84;curl=.07;
          } else if(prone) {
            hx=s*.287;hy=.082;hz=.756+s*.078;dx=0;dy=-.13;dz=1;ny0=-1;nx=0;ex=s*.86;ey=-.39;ez=-.72;
          } else if(listen&&R) {
            hx=-.114;hy=1.583;hz=.136;dx=-.19;dy=1;dz=-.22;nx=.85;ny0=0;nz0=.14;ex=-1;ey=-.65;ez=.26;curl=.29;
          } else if(sit) {
            hx=s*.125;hy=.642;hz=.307+s*.034;dx=.045;dy=-.33;dz=1;nx=0;ny0=-1;nz0=-.20;ex=s*.57;ey=-.65;ez=-1;curl=.26;
          } else if(low||kneel) {
            hx=s*.194;hy=kind==='rescue'?.625:kneel?.498:.488;hz=.361+s*.064;dy=-1;dz=.38;ex=s*.73;ey=-.88;ez=-.54;curl=.48;
          } else if(waterBrace) {
            hx=s*.168;hy=1.13+s*.065+.022*breath;hz=.38+s*.045;dx=-s*.09;dy=.06;dz=.98;nx=-s*.75;ny0=-.61;nz0=0;ex=s*.67;ey=-.78;ez=-.55;curl=.48;
          } else if(hang||clutch) {
            hx=s*.147;hy=1.003+s*.083;hz=.415;dx=-s*.66;dy=-.58;dz=.56;nx=-s;ny0=.29;nz0=-.27;ex=s;ey=-.48;ez=-.69;curl=.96;
          } else if(fall) {
            hx=s*.674;hy=1.449+s*.212;hz=.090+s*.155;dx=s;dy=.63;dz=.18;nx=0;ny0=-.36;nz0=1;ex=s*.48;ey=-.88;ez=-.47;curl=.11;
          }
          if (a.override) {hx=a.override.x;hy=a.override.y;hz=a.override.z;}
          alignPalm(handQ,0,-1,.10,-s,0,0);alignPalm(targetQ,dx,dy,dz,nx,ny0,nz0);
          handQ.slerp(targetQ,A);
          const physicalOverride=a.override&&actor.handPoseOverride?.[R?'R':'L'];
          if(physicalOverride?.quaternion?.isQuaternion)handQ.copy(physicalOverride.quaternion).normalize();
          if(Number.isFinite(physicalOverride?.curl))curl=clamp(physicalOverride.curl,0,1.8);
          a.hand.quaternion.copy(handQ);
          tmp.copy(wristOffset).applyQuaternion(handQ);
          const contactWeight=physicalOverride?1:A;desired.set(mix(ix,hx,contactWeight),mix(iy,hy,contactWeight),mix(iz,hz,contactWeight)).sub(tmp);
          elbow.set(mix(s*.31,ex,A),mix(-.103,ey,A),mix(-1,ez,A));
          if(physicalOverride?.elbowPole?.isVector3&&physicalOverride.elbowPole.lengthSq()>.0001)elbow.copy(physicalOverride.elbowPole);
          solve(a.arm,a.fore,upperOrigin,desired,elbow,arm,fore,true);
          a.hand.position.copy(tip); a.fingers.rotation.x=physicalOverride?curl:mix(.26,curl,A);
        }
        blink(t);
        updateClothes();return actor;
      }
      // A17 dual pressure stations. Call last, after place(...), e.g.
      // a.panel({both:s.both,after:s.after,time:s.time}); for an earlier attempt pass both:0.
      // The right palm is solved in world metres each frame. Neither reach nor pressure
      // changes bone lengths, charge, root transform, or the reusable hand targets.
      function panel({both=0,after=0,time=0,finale=true,capY=1.061}={}) {
        const east=id==='ji',sg=east?1:-1;
        const t=finale?clamp(both,0,5):0,tail=t>=5?Math.max(0,after):0;
        const ramp=(a,b)=>{const u=clamp((t-a)/(b-a),0,1);return u*u*(3-2*u);};
        const lean=east?ramp(3.04,3.97):0,knee=east?0:ramp(4,4.46);
        const first=east?ramp(2.92,3.55):ramp(3.49,4.04),second=east?ramp(3.55,3.98):knee;
        const cross=east?ramp(3.75,4):0,breath=sin((time||0)*2.65+phase);
        const seatX=east?mix(1.165,.923,ramp(3.29,3.99)):-1.137;
        const seatZ=east?mix(.097,.653,ramp(3.04,3.79)):mix(-.089,-.212,first);
        const toStage=(x,y,z)=>new V(x,y,z).sub(root.position).applyQuaternion(root.quaternion.clone().invert());
        const offset=toStage(seatX,0,seatZ),local=(x,y,z)=>toStage(x,y,z).sub(offset).multiplyScalar(1/scale);
        model.position.copy(offset);
        if(actor.base){actor.base.position.x=seatX;actor.base.position.z=seatZ;}
        // Mild extension at the wrist keeps the cuff above the key. Flatten finger
        // pads in their own local mesh, not the shared high-five / rescue hand.
        const angle=east?.375:.495,ca=cos(angle),sa=sin(angle);
        if(!panelHands){
          panelHands=[];
          for(const a of sides){
            const palm=a.hand.children.find(o=>o.isMesh&&o!==a.fingers);
            for(const mesh of [palm,a.fingers]){
              const rest=mesh.geometry,key=mesh.name+'-pressure';
              if(!stock.has(key)){
                const pressure=rest.clone(),p=pressure.attributes.position;
                for(let i=0;i<p.count;i++){
                  const y=p.getY(i)+mesh.position.y,z=p.getZ(i),u=clamp((-y-.018)/.047,0,1);
                  const floor=a===right?-.01988:-.0187;
                  const heel=floor-.00011*clamp((floor-z)/.013,0,1);
                  p.setZ(i,Math.max(z,heel)-u*(y+.065)*sa/ca);
                }
                pressure.computeVertexNormals();stock.set(key,pressure);
              }
              panelHands.push({mesh,a,rest,pressure:stock.get(key)});
            }
          }
        }
        for(const p of panelHands)p.mesh.geometry=p.a===right||east?p.pressure:p.rest;
        panelActive=true;
        const pitch=east?mix(.237,.63,lean):mix(.249,.33,knee),yaw=east?mix(.079,-.369,lean):mix(.082,.198,knee);
        const roll=east?-.04*lean:.045*knee;
        let hip=east?mix(.875,.79,lean):mix(.88,.4792,knee);
        const seat=new V(0,hip,east?-.018:mix(-.018,-.084,knee));
        // Two independent weight transfers around the 616 x 860 mm plinth. The
        // lead shoe first clears its side, then moves towards the glass.
        for(const a of sides){
          const L=a===left,u=L?first:second;
          const x=east?(L?1.281-.525*first*first:1.157-.022*second):(L?-1.253+.265*first*first:-1.128-.455*knee);
          const z=east?(L?.251+.528*first:-.051+.488*second):(L?-.229-.462*first:.047-.128*knee);
          const ankle=local(x,0,z),rock=!east&&!L?1.39*knee:0;
          const c=cos(rock),s=sin(rock),sole=Math.max(.076*c+.182*s,.070*c+.189*s,.062*c+.191*s,.048*c+.193*s);
          ankle.y=sole+(L||east?.061*sin(PI*u):0);
          a.footGoal.copy(ankle);a.foot.rotation.set(rock,a.s*.096,0,'YXZ');
          const dx=ankle.x-a.s*.086,dz=ankle.z-seat.z;
          hip=Math.min(hip,ankle.y+Math.sqrt(Math.max(.0001,(thigh+shin-.0007)**2-dx*dx-dz*dz)));
        }
        seat.y=hip;hips.position.copy(seat);hips.rotation.set(.077*pitch,-.34*yaw,-.21*roll);
        body.position.copy(seat);body.rotation.set(pitch,yaw,roll,'YXZ');
        head.rotation.set(.07-.48*pitch-.177*knee+.009*breath,-.32*yaw-.172*lean,.03*lean-.54*roll,'YXZ');
        for(const a of sides){
          const L=a===left;
          upperOrigin.copy(seat);upperOrigin.x+=a.s*.086;
          elbow.set(L?.42:-.28,!east&&!L?-knee:.021,!east&&!L?1-.92*knee:1);
          solve(a.thigh,a.calf,upperOrigin,a.footGoal,elbow,thigh,shin,false);a.foot.position.copy(tip);
          upperOrigin.set(a.s*shoulder,shoulderY,0).applyQuaternion(body.quaternion).add(seat);
          if(!L){
            // Right palm / flat switch. The fingertips turn slightly out as Ji steps sideways.
            const arc=lean*.795;
            alignPalm(handQ,-sin(arc)*ca,-sa,cos(arc)*ca,sin(arc)*sa,-ca,-cos(arc)*sa);
            desired.copy(local(sg*.58,capY,0));elbow.set(-.86+.442*knee,.58+.54*knee,-.32);
          }else if(east){
            // Ji keeps his RIGHT hand down. From the fourth beat his other hand
            // braces the pane at x=.067. Wiping starts only after the fifth light.
            const circle=tail*5.6,ready=ramp(3,3.72);
            alignPalm(handQ,0,ca,sa,0,-sa,ca);
            desired.copy(local(mix(mix(1.073,.354,ready),.067,cross),
              mix(mix(.887,1.266,ready),1.327+.039*sin(circle),cross),
              mix(mix(.403,.849,ready),.647+.052*(1-cos(circle)),cross)));
            elbow.set(.84,-.34,-.59);
          }else{
            alignPalm(handQ,.11,-.96,.22,-1,0,0);
            desired.copy(upperOrigin).add(tmp.set(.192+.18*knee,-.481+.173*knee,.041+.171*knee));
            elbow.set(.49,-.43,-.69);
          }
          a.hand.quaternion.copy(handQ);a.fingers.rotation.x=L&&!east?.25:0;
          desired.sub(tmp.copy(wristOffset).applyQuaternion(handQ));
          solve(a.arm,a.fore,upperOrigin,desired,elbow,arm,fore,true);a.hand.position.copy(tip);
        }
        blink(time);
        updateClothes();return actor;
      }
      const actor={root,height,pose,blink,handL:left.mark,handR:right.mark,foldL:left.fingers,foldR:right.fingers,target,setSlipper,slipperR,slipperL,head,footL:left.foot,footR:right.foot};
      if(id==='ji'||id==='zhou')actor.panel=panel;
      return pose('idle',0,1,2,false);
    }
    makeActor.heights=HEIGHT;
    return makeActor;
  }
  createCast.heights=HEIGHT; global.createCast=createCast;
})(window);


/* EP07 adapter: actor identity and transforms remain stage/navigation facts.
 * One factory per Three scene shares immutable vertex-coloured geometry/materials.
 * Original and mirror use the same visual definition, separate physical rigs. */
(function(global){
 'use strict';
 const ids=Object.freeze(['aye','zhou','cheng','ji','chen','lin']); // EP07Game.PLAYERS order
 const name=Object.freeze({aye:'阿野',zhou:'周之之',cheng:'程希',ji:'纪衡',chen:'陈默',lin:'林序'});
 const height=Object.freeze(Object.fromEntries(ids.map(id=>[id,global.createCast.heights[id]])));
 const position=(T,p)=>p?.isVector3?p.clone():Array.isArray(p)?new T.Vector3(...p):new T.Vector3(p?.x||0,p?.y||0,p?.z||0);
 function resolve(input){const id=typeof input==='number'?ids[input]:String(input||'').split(':').at(-1);if(!ids.includes(id))throw Error('Unknown EP07 original character: '+input);return id;}
 function create(T=global.THREE){
  if(!T?.Group||typeof global.createCast!=='function')throw Error('EP02 cast requires Three.js');
  const records=new WeakMap();
  // EP07 V45 physical surface finish. Same original rigs and exact vertices;
  // attach a per-vertex skin mask to baked mixed surfaces (e.g. cuff/neck).
  // No additional mesh, texture or draw call, and no changed IK/eye/ear socket.
  const calibrated=new WeakSet();
  global.EP07CharacterSurfaceV45=Object.freeze({
    configureFast(v,src){
      const kind=src?.userData?.ep07CharacterFinishV45;
      if(!kind)return false;
      // Use the same geometry-attached albedo in the actual Lambert/Phong
      // lightweight branch. Physical roughness/sheens only run in PBR.
      // Lambert/Phong r160 supports bump relief. Keep the two tiny cached
      // texture maps for near cloth/hair; no extra draw or geometry.
      if(src.bumpMap){v.bumpMap=src.bumpMap;v.bumpScale=src.bumpScale;}
      v.onBeforeCompile=src.onBeforeCompile;
      v.customProgramCacheKey=()=>'.ep07-fast-character-v45:'+kind+':'+src.customProgramCacheKey();
      return true;
    }
  });
  function surfaceFinish(m,kind){
    const previous=m.onBeforeCompile,cache=m.customProgramCacheKey.bind(m);
    m.userData.ep07CharacterFinishV45=kind;
    m.onBeforeCompile=function(shader,renderer){
      previous.call(this,shader,renderer);
      shader.vertexShader='attribute float epSkin; varying float vEpSkin; varying vec3 vEpLocal; varying vec2 vEpUV;\n'+shader.vertexShader;
      shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\n vEpLocal=position; vEpSkin=epSkin; vEpUV=uv;');
      shader.fragmentShader=`varying float vEpSkin; varying vec3 vEpLocal; varying vec2 vEpUV;
        // Continuous local-field pigments. Low frequency follows surface space;
        // derivative-controlled pore detail vanishes before pixel aliasing.
        float epGrain(vec3 p){return sin(p.x)*sin(p.y)*sin(p.z);}
        float epFade(vec3 p){return 1.0-smoothstep(.6,2.0,length(fwidth(p)));}
        `+shader.fragmentShader;
      const skin=`
          float epSkin=clamp(vEpSkin,0.,1.);
          vec3 epP=vEpLocal;
          float epSkinMottle=epGrain(epP*vec3(92.,124.,108.)+1.7)
                            +.38*epGrain(epP*vec3(310.,265.,379.)+.21);
          float epSkinFine=epGrain(epP*vec3(3070.,3760.,3520.))*epFade(epP*3500.);
          // Cheek/temple warmth from diffuse pigment (not painted contour
          // shadows). Skin tint is muted and retains each cast complexion.
          vec3 epSkinRGB=diffuseColor.rgb*vec3(.88,.84,.81);
          epSkinRGB*=1.+.034*epSkinMottle+.014*epSkinFine;
          epSkinRGB+=vec3(.016,-.002,-.003)*epSkinMottle;
          // Blood perfusion in the cheeks/nasal region, cooler lower-jaw
          // complexion. Restricted to head-local front-face coordinates, not
          // a painted cast shadow or a fake contour line.
          vec2 epCheek=(vec2(abs(epP.x),epP.y)-vec2(.046,.083))/vec2(.027,.028);
          vec2 epNose=vec2(epP.x,epP.y-.075)/vec2(.022,.035);
          float epFront=smoothstep(.044,.077,epP.z);
          float epWarm=epFront*(.66*exp(-dot(epCheek,epCheek))+.35*exp(-dot(epNose,epNose)));
          float epJaw=epFront*(1.-smoothstep(.021,.064,epP.y))*smoothstep(.004,.028,epP.y);
          epSkinRGB*=vec3(1.+.057*epWarm-.031*epJaw,1.-.047*epWarm,1.-.079*epWarm+.045*epJaw);
          `;
      let colour=skin;
      if(kind==='cloth'){
        shader.vertexShader='attribute float epFold; varying float vEpFold;\n'+shader.vertexShader.replace('vEpUV=uv;', 'vEpUV=uv; vEpFold=epFold;');
        shader.fragmentShader='varying float vEpFold;\n'+shader.fragmentShader;
      }
      if(kind==='cloth')colour+=`
          vec3 epFabric=diffuseColor.rgb;
          float epL=dot(epFabric,vec3(.2126,.7152,.0722));
          float epMax=max(max(epFabric.r,epFabric.g),epFabric.b);
          float epMin=min(min(epFabric.r,epFabric.g),epFabric.b);
          float epSat=(epMax-epMin)/max(.0001,epMax);
          // Ecru and pale cotton have lower diffuse reflectance than painted
          // white plastic. Deep dyes retain the red/blue and bib identities.
          epFabric=mix(epFabric,vec3(epL),.16*smoothstep(.36,.83,epSat));
          epFabric*=mix(.98,.75,smoothstep(.19,.85,epL));
          // Static loom coordinates, not the animated joint-shell positions:
          // the yarn/dye stay on the same piece of cloth throughout movement.
          vec3 epF=vec3(vEpUV*.032,.044);
          float epDye=.042*epGrain(epF*vec3(27.,38.,31.)+2.4)
                     +.026*epGrain(epF*vec3(146.,154.,151.));
          float epNap=epGrain(epF*vec3(310.,414.,341.))*epFade(epF*390.);
          float epPhase=epF.y*117.+epF.x*15.+1.6*sin(epF.x*34.+epF.y*8.);
          float epFolds=vEpFold*epFade(epF*100.)*(sin(epPhase)+.31*sin(2.*epPhase+.4)
                    +.59*sin(epF.x*54.-epF.y*70.+.81*sin(epF.y*41.)));
          epFabric=max(vec3(0.),epFabric*(1.+epDye+.036*epNap+.073*epFolds));
          diffuseColor.rgb=mix(epFabric,max(vec3(0.),epSkinRGB),epSkin);
        `;
      else if(kind==='skin')colour+=`
          // The same physically tagged skin excludes sclera, iris, eyebrows,
          // lips, fingernails and other non-skin portrait detail.
          diffuseColor.rgb=mix(diffuseColor.rgb*.91,max(vec3(0.),epSkinRGB),epSkin);
        `;
      else if(kind==='hair')colour+=`
          float epHairBroad=epGrain(epP*vec3(37.,27.,55.)+.24);
          float epHairFine=sin(epP.x*175.+.7*sin(epP.y*48.)+epP.z*103.)
                         *epFade(epP*175.);
          diffuseColor.rgb*=vec3(.95,.93,.90)*(1.+.072*epHairBroad+.026*epHairFine);
        `;
      else colour+=`
          float epWear=epGrain(epP*vec3(72.,112.,93.)+.33)*epFade(epP*120.);
          diffuseColor.rgb*=.90+.06*epWear;
        `;
      shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n'+colour);
      let rough;
      if(kind==='cloth')rough='roughnessFactor=mix(clamp(.84+.08*epDye/.068,.78,.96),.72,epSkin);';
      else if(kind==='hair')rough='roughnessFactor=clamp(.61+.085*epHairBroad+.025*epHairFine,.51,.79);';
      else if(kind==='skin')rough='roughnessFactor=mix(.52,.72+.045*epSkinMottle,epSkin);';
      else rough='roughnessFactor=clamp(.85+.06*epWear,.78,.94);';
      shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n'+rough);
      if(kind==='cloth'){
        // Clothing's woven relief must not be stamped onto a bare wrist/neck.
        shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_maps>',
         `vec3 epBeforeNormal=normal;
          #include <normal_fragment_maps>
          #ifdef USE_BUMPMAP
            vec2 epFootprint=vec2(length(dFdx(vViewPosition)),length(dFdy(vViewPosition)));
            vec2 epGrad=clamp(vec2(dFdx(epFolds),dFdy(epFolds))*.0010/max(epFootprint,vec2(.0001)),vec2(-.16),vec2(.16));
            normal=perturbNormalArb(-vViewPosition,normal,epGrad,faceDirection);
          #endif
          normal=normalize(mix(normal,epBeforeNormal,epSkin));`);
        // The physical sheen lobe describes raised textile fibres at grazing
        // angles. Bare tagged wrist/neck gets no textile fuzz.
        shader.fragmentShader=shader.fragmentShader.replace('#include <lights_physical_fragment>',
          '#include <lights_physical_fragment>\n#ifdef USE_SHEEN\n material.sheenColor *= sqrt(max(diffuseColor.rgb,vec3(0.0001)))*(1.-epSkin);\n#endif');
      }
    };
    m.customProgramCacheKey=()=>cache()+'.ep07-v49-local-finish-'+kind;
  }
  function calibrateMaterial(root){
   root.traverse(o=>{
    const m=o.material;if(!o.isMesh||!m?.isMeshStandardMaterial||calibrated.has(m))return;
    calibrated.add(m);
    const n=o.name.split('/').at(-1);
    if(m.userData.ep07Hair){
      m.roughness=.69;m.envMapIntensity=.48;m.bumpScale=.00010;surfaceFinish(m,'hair');
    }else if(m.bumpMap){
      // Existing local-metre woven texture. 32 mm UV tile / 8 threads / repeat
      // 4.0 => ~1 mm thread spacing. Keep relief below 0.3 mm.
      m.envMapIntensity=.57;m.roughness=.88;m.bumpMap.repeat.set(4,4);m.bumpScale=.00025;surfaceFinish(m,'cloth');
    }else if(n==='portrait'||n.endsWith(' palm')||n.endsWith(' fingers')){
      m.roughness=.72;m.envMapIntensity=.48;surfaceFinish(m,'skin');
    }else if(n.endsWith(' shoe')||n.endsWith(' sandal')){
      m.roughness=.85;m.envMapIntensity=.63;surfaceFinish(m,'shoe');
    }
    // Identity accessories and authoritative wrist indicator lights untouched.
   });
  }
  const build=global.createCast({T,g(parent,x=0,y=0,z=0,n=''){const g=new T.Group();g.position.set(x,y,z);g.name=n;if(parent)parent.add(g);return g;},live(root){root.userData.dynamic=true;}});
  function make(input,parent=null){
   const id=resolve(input),holder=parent||new T.Group(),actor=build(holder,id),root=actor.root;
   if(!parent)holder.remove(root);
   calibrateMaterial(root);
   root.name=typeof input==='string'&&input.includes(':')?input:name[id];
   root.userData={...root.userData,castSource:'EP02 V18 original native cast',characterId:id,characterName:name[id],characterHeight:height[id]};
   records.set(root,{actor,lastKey:null,lastTime:-Infinity,lastPosition:null});
   // Do not assert an EP02-specific ability charge count in EP07. Turn original
   // wrist indicator lamps off unless the caller has authoritative charge data.
   actor.pose('idle',0,1,0,false);
   return root;
  }
  // Neutral workplace inspection uses the already shipped EP02 porter,
  // never a duplicate player or a new schematic mannequin. Not in roster.
  function makeWorkOperator(parent){
   const actor=build(parent,'porter'),root=actor.root;calibrateMaterial(root);
   root.name='S6 neutral existing porter';root.userData={...root.userData,castSource:'EP02 V18 original native cast',characterId:'porter',characterHeight:global.createCast.heights.porter,neutralWorkOnly:true};
   records.set(root,{actor,lastKey:null,lastTime:-Infinity,lastPosition:null});actor.pose('idle',0,1,0,false);return root;
  }
  function native(root){return records.get(root)?.actor||null;}
  function pose(root,opt={}){
   const rec=records.get(root);if(!rec)throw Error('EP07 character not created by this factory');
   const actor=rec.actor,kind=opt.kind||'idle',t=Number.isFinite(opt.time)?opt.time:0,amount=opt.amount??1,charges=Number.isFinite(opt.charges)?Math.max(0,Math.floor(opt.charges)):0,out=!!opt.out;
   const side=opt.hand==='L'?'L':'R',worlds=opt.handTargetsWorld||{};
   const targets={};for(const hand of ['L','R']){const p=worlds[hand]??(hand===side?opt.handTargetWorld:null);targets[hand]=p?root.worldToLocal(position(T,p)):null;}
   const k=[kind,amount,charges,out,...['L','R'].map(hand=>targets[hand]?.toArray().map(v=>v.toFixed(3)).join(',')||'')].join('|');
   const hz=kind==='idle'?5:15;
   if(!opt.force&&rec.lastKey===k&&Math.floor(rec.lastTime*hz)===Math.floor(t*hz)){actor.blink(t);return actor;}
   actor.target('L',targets.L);actor.target('R',targets.R);
   actor.pose(kind,t,amount,charges,out);
   rec.lastKey=k;rec.lastTime=t;
   return actor;
  }
  function update(root,opt={}){
   const rec=records.get(root);if(!rec)throw Error('unknown EP07 character rig');
   const p=opt.position?position(T,opt.position):root.position.clone(),layer=opt.layer==='lower'?'lower':'upper',now=Number.isFinite(opt.time)?opt.time:0;
   let yaw=Number.isFinite(opt.yaw)?opt.yaw:root.rotation.y,kind=opt.kind;
   // Preserve the foot mark. Use the original reach/lean pose and turn the
   // pressing shoulder towards a distant valid hand anchor; no root elevation
   // or arm scaling. The lower body's right shoulder is reversed in world X.
   if(opt.handTargetWorld){
    const q=position(T,opt.handTargetWorld),dx=q.x-p.x,dz=q.z-p.z,d=Math.hypot(dx,dz),far=d>.50;
    if(opt.faceTarget&&d>.03){
     const side=opt.hand==='L'?-1:1,gravity=layer==='lower'?-1:1;
     yaw=Math.atan2(dx,dz)+(far?.45*side*gravity:0);
    }
    if(!kind||kind==='hold')kind=far?'reach':'hold';
   }
   root.position.copy(p);root.rotation.set(0,yaw,layer==='lower'?Math.PI:0,'YXZ');
   root.updateWorldMatrix(true,true);
   // A stationary actor must not walk while their ship translates or rotates.
   // Use the caller's local foot in that rigid frame, not global displacement.
   const motion=opt.motionPosition?position(T,opt.motionPosition):p,motionFrame=opt.motionFrame??null;
   const old=rec.lastMotion,same=rec.lastFrame===motionFrame;
   const distance=old&&same?Math.hypot(motion.x-old.x,motion.z-old.z):0;
   if(!kind)kind=(distance>.008&&opt.moving!==false)||opt.moving===true?'walk':'idle';
   rec.lastMotion=motion.clone();rec.lastFrame=motionFrame;
   if(opt.visible!==undefined)root.visible=!!opt.visible;
   if(root.visible||opt.force)pose(root,{...opt,kind,time:now});
   return root;
  }
  function framePose(f){const q=typeof f?.pose==='function'?f.pose():f?.pose||{};return {x:q.x||0,y:q.y||0,z:q.z||0,yaw:q.yaw||0};}
  function navAnchorWorld(nav,key){
   const a=nav.anchors?.get(key);if(!a)return null;
   const q=framePose(nav.frames.get(a.frame)),v=nav.pos(a),c=Math.cos(q.yaw),s=Math.sin(q.yaw);
   return new T.Vector3(q.x+c*v.x+s*v.z,q.y+v.y,q.z-s*v.x+c*v.z);
  }
  function updateFromNav(root,nav,input,opt={}){
   const a=typeof input==='string'?nav.actors.get(input):input;if(!a)throw Error('missing physical EP07 actor');
   const world=nav.world(a),q=framePose(nav.frames.get(a.frame));
   // Read valid grasp only. Never call hasHold() from the renderer because it
   // writes gameplay state when contact is lost; the rule/physical adapter owns it.
   const target=a.hold&&nav.inReach(a.id,a.hold)?navAnchorWorld(nav,a.hold):null;
   return update(root,{...opt,position:world,yaw:q.yaw+(a.yaw||0),layer:a.layer,motionPosition:a.foot,motionFrame:a.frame,
    handTargetWorld:target,faceTarget:!!target,kind:target?'hold':opt.kind,visible:opt.visible??!a.exited});
  }
  function handWorld(root,which='R'){const a=native(root);if(!a)return null;root.updateWorldMatrix(true,true);return (which==='L'?a.handL:a.handR).getWorldPosition(new T.Vector3());}
  function contactError(root,target,which='R'){const p=handWorld(root,which);return p?p.distanceTo(position(T,target)):Infinity;}
  function profile(input){const id=resolve(input),h=height[id];return {id,name:name[id],height:h,eye:h-.13};}
  return {make,makeWorkOperator,native,pose,update,updateFromNav,navAnchorWorld,handWorld,contactError,profile,ids,height};
 }
 global.EP07Characters={create,ids,height,name,resolve,source:'EP02 V18 original native cast'};
})(typeof window!=='undefined'?window:globalThis);
