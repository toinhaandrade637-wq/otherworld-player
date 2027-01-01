// EP00 / roll call. The reader faces -Z. The nib hovers over the first
// signature space. A seventh line is intentionally left without a name.
function makeLedger(THREE){
  const T=THREE, root=new T.Group(),{PI,sin,cos,abs,pow,exp}=Math,TAU=2*PI;
  root.name='点名册与悬笔';
  let seed=871091;
  function rng(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
  // The two leaves share an atlas, with the upper margin at texture v=1.
  const canvas=document.createElement('canvas');canvas.width=2048;canvas.height=1360;
  const g=canvas.getContext('2d');
  function line(x0,y0,x1,y1,w,c){g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(x0,y0);g.lineTo(x1,y1);g.stroke()}
  function ring(x,y,r,w,c,n=120,twist=0){
    g.beginPath();
    for(let i=0;i<=n;i++){const a=i*TAU/n+twist;g.lineTo(x+r*cos(a),y+r*sin(a))}
    g.closePath();g.lineWidth=w;g.strokeStyle=c;g.stroke()
  }
  function script(str,x,y,size,span,color,weight=400){
    g.fillStyle=color;g.font=weight+' '+size+'px "Noto Serif CJK SC","Songti SC","STSong","SimSun",serif';
    g.textAlign='center';g.textBaseline='middle';
    Array.from(str).forEach((c,i)=>g.fillText(c,x+(i-(str.length-1)/2)*span,y));
  }
  const faint='#bfbfbf',rule='#aaa',ink='#646464',dark='#494949';
  g.fillStyle='#fcfcfc';g.fillRect(0,0,2048,1360);
  // Fine strands in the sheet are visible only at close range.
  for(let k=0;k<19000;k++){
    const x=rng()*2048,y=rng()*1360;
    line(x,y,x+2+rng()*19,y+rng()*4-2,.24+rng()*.9,'rgba(48,48,48,'+(.012+rng()*.062)+')');
  }
  for(let h=0;h<2;h++){
    g.save();g.translate(h*1024,0);
    const f=g.createLinearGradient(0,0,1024,0);
    for(const [x,c] of [[0,'#00000014'],[.14,'#00000000'],[.74,'#00000000'],[.94,'#0000000b'],[1,'#0000002e']])f.addColorStop(h?1-x:x,c);
    g.fillStyle=f;g.fillRect(0,0,1024,1360);
    const cx=h?538:486;g.translate(cx,680);
    for(const [gap,w] of [[0,4],[12,1.8],[28,1.2]]){
      g.lineWidth=w;g.strokeStyle=gap===0?rule:faint;
      g.strokeRect(-418+gap,-584+gap,836-gap*2,1168-gap*2);
    }
    for(const a of [1,-1])for(const b of [1,-1]){
      g.save();g.scale(a,b);g.translate(-418,-584);
      g.strokeStyle=rule;g.lineWidth=2.8;g.strokeRect(10,10,47,47);g.strokeRect(20,20,26,26);
      line(28,63,28,85,8,faint);line(63,28,85,28,8,faint);g.restore();
    }
    if(h===0){
      // Eight radiating trigram cuts surrounding the double pyramid.
      for(const [r,w] of [[168,1.4],[174,2.8],[272,2.6],[280,1.3],[291,2.1]])ring(0,0,r,w,rule,8,PI/8);
      for(let k=0;k<8;k++){
        g.save();g.rotate(k*PI/4);
        const code=[7,3,5,1,0,4,2,6][k];
        for(let j=0;j<3;j++){
          const y=-203-15*j;
          if(code&(1<<j))line(-38,y,38,y,8,rule);
          else{line(-38,y,-6,y,8,rule);line(6,y,38,y,8,rule)}
        }
        line(0,-296,0,-321,1.6,rule);ring(0,-328,4.8,2,rule,4);g.restore();
      }
      for(const [x0,y0,x1,y1] of [[0,-128,104,14],[104,14,0,128],[0,128,-104,14],[-104,14,0,-128],[-104,14,0,55],[104,14,0,55],[0,55,0,-128],[0,55,0,128]])line(x0,y0,x1,y1,3.8,rule);
      script('万界骰庭',0,-442,62,94,ink,600);
      script('点名册',0,436,45,70,ink);
      for(const side of [-1,1])line(side*138,438,side*236,438,2,rule);
    }else{
      script('第二批玩家',0,-437,67,92,dark,600);
      line(-335,-359,335,-359,3,rule);line(-335,-351,335,-351,1.5,rule);
      const names=['林序','阿野','陈默','周之之','程希','纪衡',''];
      for(let i=0;i<names.length;i++){
        const y=-286+i*120;
        script(names[i],-170,y,58,names[i].length===2?79:65,dark,500);
        ring(-309,y,7,2.4,rule,4);
        line(-335,y+52,335,y+52,2.2,rule);
        line(20,y+20,278,y+20,1.5,faint);
      }
      line(-16,-351,-16,486,1.8,rule);
    }
    g.restore();
  }
  const atlas=new T.CanvasTexture(canvas);atlas.name='点名册 · 双页墨迹';atlas.colorSpace=T.SRGBColorSpace;atlas.anisotropy=8;
  const batches=[];
  function finish(name,hue,clay,roughness,metalness,map=null){
    const m=new T.MeshStandardMaterial({name:'点名册 · '+name,color:hue,metalness,roughness,map,vertexColors:true,side:T.DoubleSide});
    m.userData.clay=clay;
    const o={m,p:[],c:[],uv:[],idx:[]};batches.push(o);return o;
  }
  const paper=finish('纸页',0xffefcc,0xf1efeb,.81,0,atlas),cut=finish('书口',0xe4c89f,0xdad6d0,.87,0),
    cover=finish('封皮',0x602420,0x928e88,.62,.03),metal=finish('铜饰',0xdca361,0xbdb9b0,.34,.72),
    red=finish('红笔与书签',0xaf1423,0x918a87,.39,.11);
  function patch(b,n,m,F){
    const offset=b.p.length/3;
    for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
      const u=i/n,v=j/m,[x,y,z,a=1,s=0,t=0]=F(u,v,i,j);
      b.p.push(x,y,z);b.c.push(a,a,a);b.uv.push(s,t);
      const k=offset+j*(n+1)+i;
      if(i<n&&j<m)b.idx.push(k,k+1,k+n+1,k+n+1,k+1,k+n+2);
    }
  }
  function tube(b,points,radius,steps=24,sides=6){
    const path=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
    const basis=path.computeFrenetFrames(steps,false);
    patch(b,sides,steps,(u,v,i,j)=>{
      const point=path.getPointAt(v).addScaledVector(basis.normals[j],radius*cos(TAU*u)).addScaledVector(basis.binormals[j],radius*sin(TAU*u));
      return [point.x,point.y,point.z,.91+.09*sin(TAU*u)];
    });
  }
  // Leather-covered boards have rounded corners, paired piping and an inset spine.
  function corners(b,profile){
    patch(b,32,profile.length-1,(u,v,i,j)=>{
      const [w,d,y,r,a]=profile[j],k=i===32?0:Math.floor(i/8),angle=i===32?TAU:(k+Math.min(1,(i-k*8)/7))*PI/2;
      return [(k===0||k===3?w-r:r-w)+r*cos(angle),y,(k<2?d-r:r-d)+r*sin(angle),a]
    });
  }
  corners(cover,[[.00001,.00001,0,.000001,.65],[.258,.17,0,.007,.74],[.261,.173,.002,.008,.84],[.261,.173,.007,.008,1],[.259,.171,.010,.007,.92],[.255,.167,.011,.006,.95],[.00001,.00001,.011,.000001,.8]]);
  corners(metal,[[.2611,.1731,.003,.008,.78],[.2614,.1734,.0036,.008,.93],[.2614,.1734,.0046,.008,1],[.2611,.1731,.0051,.008,.72]]);
  function pg(s,u,v,l=1){
    // u runs outwards from the gutter. v runs from reader to far edge.
    const bow=.020*Math.sin(PI*Math.pow(u,.66))+.004*Math.sin(PI*u);
    const lift=(s>0?.014:.021)*Math.exp(-Math.pow((1-u)/.176,2)-Math.pow((v-(s>0?.97:.018))/.24,2));
    const x=s*(.001+.245*u+.0028*(1-l)*u-.20*lift*l);
    const z=(.5-v)*(.321+.002*(1-l))+.10*lift*l;
    const y=.011+.023*l+bow*pow(l,1.2)+lift*pow(l,6)+l*(.00075*sin(7*v+u*4+s)+.0006*sin(PI*2*u));
    const tone=1-.36*exp(-u*21)-.04*exp(-pow((u-.97)/.15,2));
    return [x,y,z,tone,s<0?(1-u)*.499:.501+u*.499,v]
  }
  for(const s of [-1,1]){
    // Direction of the left grid is reversed to preserve +Y surface normals.
    patch(paper,44,16,(u,v)=>pg(s,s<0?1-u:u,v));
    // Vary the width and reflectance of the page sections with height.
    const tones=Array.from({length:37},(_,i)=>.5+rng()*.24+(i%3!==0?.24:0));
    for(const edge of [-1,0,1]){
      patch(cut,edge?24:12,36,(u,l,i,j)=>{
        const vertex=edge?pg(s,u,edge===1?0:1,l):pg(s,1,u,l);
        vertex[edge?2:0]+=(edge||s)*(.00038*(j%3!==0)-.00015)*sin(l*PI)*sin(u*PI);
        vertex[3]*=tones[j];return vertex;
      });
    }
    // Three loose leaves separate at the fore-edge, with a lightly upturned corner.
    for(let k=1;k<=3;k++){
      patch(cut,26,10,(u,v)=>{
        const p=pg(s,u,v,1-k*.037);
        p[0]+=s*(.0011*k*pow(u,2));p[2]+=.0004*k*(1-2*v);
        p[1]+=.00029*k*u;p[3]*=.96-k*.045;return p;
      });
    }
    patch(cut,3,16,(u,v)=>[s*.001,.011+.023*u,(v-.5)*.321,.48]);
    tube(cover,[[s*.002,.031,-.16],[s*.002,.032,0],[s*.002,.034,.16]],.002,16,6);
  }
  // A forked ribbon emerges through the binding and drops onto the table.
  for(const s of [-1,1]){
    const r=[[.0,.033,-.142],[.0,.034,-.076],[.0,.035,.018],[-.003,.039,.083],[-.009,.044,.135],[-.014,.046,.159],[-.019,.041,.17],[-.023,.026,.179],[-.028,.008,.185],[-.031,.0014,.196],[-.043,.0008,.222]];
    const ribbon=new T.CatmullRomCurve3(r.map(p=>new T.Vector3(...p)));
    patch(red,3,36,(u,v)=>{
      const p=ribbon.getPoint(v);return [p.x+s*u*.006,Math.max(.0004,p.y+.0003*(1-u)),p.z+.006*u*pow(v,16),.78+.19*u];
    });
  }
  // The pen uses a rolled nib, lacquered barrel, turned ferrules and a clip.
  const tip=pg(1,.682,.698);tip[1]+=.009;
  const start=new T.Vector3(...tip.slice(0,3)),axis=new T.Vector3(.665,.60,-.403).normalize();
  const across=new T.Vector3().crossVectors(axis,new T.Vector3(0,1,0)).normalize(),up=new T.Vector3().crossVectors(across,axis).normalize();
  function penPoint(y,x=0,z=0){return start.clone().addScaledVector(axis,y).addScaledVector(across,x).addScaledVector(up,z).toArray()}
  function turn(b,profile,n=24){
    patch(b,n,profile.length-1,(u,v,i,j)=>{
      const [y,r,tone=1]=profile[j];return [...penPoint(y*.001,sin(TAU*u)*r*.001,cos(TAU*u)*r*.001),tone]
    })
  }
  turn(red,[[18,2.9],[21,5.6],[24,5.7],[28,5.2],[35,5.6],[45,6.1],[51,6.6],[109,6.6],[116,6.3],[122,7.2],[153,7.1],[161,6.4],[163,5.8],[164,0]]);
  turn(cover,[[0,.27],[3,.88],[11,3.46],[18,3.9],[22,4.1]]);
  patch(metal,12,9,(u,v)=>{
    const f=2*u-1,r=.0002+.005*pow(sin(v*2.31),1.2);
    return [...penPoint(.021*v,f*r,.0004+.004*v+.0009*(1-f*f)*sin(v*PI)),.97-.14*abs(f)];
  });
  tube(cover,[penPoint(.0006,0,.00058),penPoint(.006,0,.00232),penPoint(.012,0,.00365)],.00018,9,5);
  for(const [y,r,w] of [[23,5.8,1.4],[27,5.5,.7],[43,6.3,.9],[47,6.75,2.6],[51,6.75,.6],[109,6.84,1.3],[112,6.77,.6],[118,7.56,4.3],[123,7.57,.7],[153,7.32,1.5],[160,6.85,1.6]]){
    turn(metal,[[y-w*.5,r-.3,.7],[y-w*.37,r,1],[y+w*.37,r,1],[y+w*.5,r-.3,.72]]);
  }
  turn(metal,[[162,5.9,.85],[164,5.8],[165,3.3],[167,2.4],[168,0]]);
  tube(metal,[penPoint(.154,0,.0058),penPoint(.151,0,.0102),penPoint(.134,0,.0097),penPoint(.109,0,.0087),penPoint(.105,0,.007)],.00124,22,8);
  for(const b of batches){
    const geometry=new T.BufferGeometry();
    geometry.setAttribute('position',new T.Float32BufferAttribute(b.p,3));
    geometry.setAttribute('color',new T.Float32BufferAttribute(b.c,3));
    if(b.m.map)geometry.setAttribute('uv',new T.Float32BufferAttribute(b.uv,2));
    geometry.setIndex(b.idx);geometry.computeVertexNormals();
    const mesh=new T.Mesh(geometry,b.m);mesh.name=b.m.name;mesh.castShadow=mesh.receiveShadow=true;root.add(mesh);
  }
  return root;
}
export {makeLedger};
