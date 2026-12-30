/* V37. Finite tapered short guard hairs on the posed surface. The original
 * closed cat mesh alone remains responsible for all contact and ray tests. */
(function (root) {
  'use strict';
  const sat=x=>Math.min(1,Math.max(0,x));
  function groom(T,skin,makeMaterial) {
    const {attributes:attrib,index}=skin.geometry;
    const {position:p,normal:n,uv,skinIndex:j,skinWeight:w}=attrib;
    const query=new URLSearchParams(root.location?.search||''),lite=query.get('quality')==='lite',compact=query.get('guard')==='instanced';
    const count=lite?12500:49000;
    // V37 interleaves JOINTS_0, WEIGHTS_0, position, normal and UV.
    // Accessors keep the component offset and vertex stride intact.
    const read=(attr,i,k)=>k===0?attr.getX(i):k===1?attr.getY(i):k===2?attr.getZ(i):attr.getW(i);
    // Each short lock uses the underlying
    // triangle's UV, normal and four most significant interpolated joints.
    const geo=new T.InstancedBufferGeometry();
    const attr=(key,len,Type=Float32Array)=>{
      const a=new T.InstancedBufferAttribute(new Type(len*count),len);
      geo.setAttribute(key,a);return a;
    };
    const pigment=attr('furSource',3);
    const loc=attr('anchor',4),tip=attr('comb',4),norm=attr('normal',3);
    const uv0=attr('uv',2),joints=attr('skinIndex',4,Uint8Array),weights=attr('skinWeight',4);
    geo.setAttribute('position',new T.Float32BufferAttribute([-1,0,0, 1,0,0, -.64,.56,0, .64,.56,0, 0,1,0],3));
    geo.setIndex([0,1,2,2,1,3,2,3,4]);
    const V=()=>new T.Vector3(),A=V(),B=V(),C=V(),N=V(),flow=V();
    let seed=33381;
    const rand=()=>((seed=Math.imul(1664525,seed)+1013904223|0)>>>0)/4294967296;
    const areas=new Float64Array(index.count/3);
    let total=0;
    for(let f=0;f<areas.length;f++) {
      A.fromBufferAttribute(p,index.getX(3*f));
      B.fromBufferAttribute(p,index.getX(3*f+1)).sub(A);
      C.fromBufferAttribute(p,index.getX(3*f+2)).sub(A);
      const face=sat((A.y-.32)*12)*sat((A.z-.27)*11);
      total+=B.cross(C).length()*(.54+face*2.8+.52*sat((A.z-.19)*9));
      areas[f]=total;
    }
    const bone=new Float32Array(skin.skeleton.bones.length);
    const js=[],mass=[0,0,0],abc=[0,0,0];
    let used=0;
    for(let attempt=0;used<count && attempt<count*2;attempt++){
      let low=0,high=areas.length-1,key=rand()*total;
      while(low<high){const mid=(low+high)>>>1;if(key>areas[mid])low=mid+1;else high=mid}
      const f=low*3,a=index.getX(f),b=index.getX(f+1),c=index.getX(f+2);
      const u=Math.sqrt(rand()),v=rand()*u;
      mass[0]=1-u;mass[1]=u-v;mass[2]=v;
      abc[0]=a;abc[1]=b;abc[2]=c;
      const mix=(arr,d)=>mass[0]*read(arr,a,d)+mass[1]*read(arr,b,d)+mass[2]*read(arr,c,d);
      const x=mix(p,0),y=mix(p,1),z=mix(p,2);
      const rest=attrib.furSource||p;
      const X=mix(rest,0),Y=mix(rest,1),Z=mix(rest,2);
      if(y<.027 || (Z>.459&&(
           Math.hypot(X+(X<-.019?.049:-.010),Y-.509)<.018 ||
           (Z>.496&&Math.hypot(X+.009,Y-.466)<.016))))continue;
      N.set(mix(n,0),mix(n,1),mix(n,2)).normalize();
      const head=sat((y-.396)*17)*sat((z-.28)*14),ear=sat((y-.55)*19)*head;
      const chest=sat((z-.27)*14)*(1-head);
      const leg=1-sat((y-.165)*10),cheek=head*(1-ear)*sat((.54-y)*23);
      const outward=Math.tanh((x+.012)*35);
      const forehead=head*sat((y-.485)*17);
      flow.set(outward*(.8*cheek+.26*forehead+.2*chest),
            -.34-.68*leg-.45*chest+1.2*forehead-.03*cheek,
            -.86+.76*Math.max(leg,chest)+.15*cheek);
      if(z<-.23)flow.set(-.07,.74,-.48);
      flow.x+=.41*(rand()-.5);
      flow.y+=.36*(rand()-.5);
      flow.z+=.34*(rand()-.5);
      flow.addScaledVector(N,-N.dot(flow)).normalize();
      const len=(.0088+.0054*rand())*(1-.47*leg-.40*head+.21*cheek+.21*chest)
              *(z>.456&&head>.42?.53:1);
      const loft=(.18+.248*rand())*len;
      flow.multiplyScalar(len).addScaledVector(N,loft);
      const i=used++;
      pigment.setXYZ(i,X,Y,Z);
      loc.setXYZW(i,x,y,z,.54+.88*rand());
      norm.setXYZ(i,N.x,N.y,N.z);
      tip.setXYZW(i,flow.x,flow.y,flow.z,loft);
      uv0.setXY(i,mix(uv,0),mix(uv,1));
      js.length=0;
      for(let k=0;k<3;k++)for(let m=0;m<4;m++){
        const id=read(j,abc[k],m),val=read(w,abc[k],m)*mass[k];
        if(!val)continue;
        if(!bone[id])js.push(id);
        bone[id]+=val;
      }
      js.sort((a,b)=>bone[b]-bone[a]);
      let sum=0;for(let k=0;k<4&&k<js.length;k++)sum+=bone[js[k]];
      for(let k=0;k<4;k++){
        joints.array[i*4+k]=js[k]??0;
        weights.array[i*4+k]=k<js.length?bone[js[k]]/sum:0;
      }
      for(const id of js)bone[id]=0;
    }
    // Opt-in: retain the already-authored per-fibre InstancedBufferAttributes.
    // Three r160 draws this one geometry via drawElementsInstanced; position
    // and its nine indices repeat for each fibre with no instanceMatrix and
    // the same native weighted joints, UV, comb and shader.
    const ribbon=compact?geo:new T.BufferGeometry();
    if(compact){ribbon.instanceCount=used;ribbon.setDrawRange(0,9);}
    else{
    const corners=geo.attributes.position.array;
    for(const [name,source] of Object.entries(geo.attributes)){
      const size=source.itemSize,src=source.array,buf=new src.constructor(used*5*size);
      for(let i=0;i<used;i++){
        if(name==='position')buf.set(corners,i*15);
        else for(let k=0;k<5;k++)for(let c=0;c<size;c++)buf[(i*5+k)*size+c]=src[i*size+c];
      }
      ribbon.setAttribute(name,new T.BufferAttribute(buf,size));
    }
    const ix=new Uint32Array(used*9);
    for(let i=0;i<used;i++)for(let k=0;k<9;k++)ix[i*9+k]=i*5+geo.index.array[k];
    ribbon.setIndex(new T.BufferAttribute(ix,1));
    }
    ribbon.userData.fibreCount=used;
    // The CPU "position" buffer holds ribbon corners in screen space.
    // Only the underlying skin's bind-space bounds describe this object.
    if (!skin.geometry.boundingBox) skin.geometry.computeBoundingBox();
    ribbon.boundingBox=skin.geometry.boundingBox.clone().expandByScalar(.008);
    ribbon.boundingSphere=skin.geometry.boundingSphere?.clone()||new T.Sphere(new T.Vector3(0,.3,0),.9);
    const m=makeMaterial(T,skin.material), set=m.onBeforeCompile, coatKey=m.customProgramCacheKey();
    m.normalMap=null;m.roughnessMap=null;m.metalnessMap=null;
    m.name='A29 | groomed short guard hairs';
    m.transparent=true;m.depthWrite=false;m.side=T.DoubleSide;m.forceSinglePass=true;
    m.defines.USE_SKINNING='';
    const vp=new T.Vector4();
    m.onBeforeCompile=shader=>{
      set(shader);
      shader.uniforms.groomViewport={value:vp};
      shader.uniforms.bindMatrix={value:skin.bindMatrix};
      shader.uniforms.bindMatrixInverse={value:skin.bindMatrixInverse};
      shader.uniforms.boneTexture={value:skin.skeleton.boneTexture};
      shader.vertexShader=`
        uniform vec4 groomViewport;
        attribute vec4 anchor, comb;
        varying vec4 fibre;
      `+shader.vertexShader.replace('coatRest=furSource;',`
        coatRest=furSource;
        float t=position.y;
        transformed=anchor.xyz+comb.xyz*t+normal*(comb.w*t*(1.-t)*.65-.00032);
      `).replace('#include <project_vertex>',`
        #include <project_vertex>
        vec3 axis=mat3(modelViewMatrix)*mat3(skinMatrix)*comb.xyz;
        vec2 screen=axis.xy-axis.z*mvPosition.xy/mvPosition.z;
        vec2 across=vec2(screen.y,-screen.x)/max(length(screen),.000001);
        float px=.5*groomViewport.w*projectionMatrix[1][1]/gl_Position.w;
        float extent=px*length(screen);
        float halfWidth=.00012*px+.67;
        gl_Position.xy+=2.*across*position.x*halfWidth*gl_Position.w/groomViewport.zw;
        fibre=vec4(position.xy,anchor.w,smoothstep(.37,2.35,extent));
      `);
      shader.fragmentShader='varying vec4 fibre;\n'+shader.fragmentShader
        .replace('#include <opaque_fragment>',`
           float h=fibre.y;
           float fade=(1.-smoothstep(.14,1.,abs(fibre.x)/max(.1,1.-h*.8)));
           diffuseColor.a=fade*fibre.w*(.55-.31*h);
           outgoingLight*=fibre.z*(1.+h*.34);
           #include <opaque_fragment>`);
    };
    m.customProgramCacheKey=()=>coatKey+'|tabby-groom-r18'+(compact?'|compact-instanced-r21':'');
    const mesh=new T.Mesh(ribbon,m);
    mesh.name='A29 | skinned guard coat';mesh.userData.nonSolidDecal=true;
    mesh.frustumCulled=false;mesh.receiveShadow=true;mesh.raycast=()=>{};
    const center=new T.Vector3(),eye=new T.Vector3();
    mesh.onBeforeRender=(renderer,scene,camera)=>{
      center.set(0,.32,.18).applyMatrix4(skin.matrixWorld);
      const d=eye.setFromMatrixPosition(camera.matrixWorld).distanceTo(center);
      const count=Math.round(used*sat((2.35-d)/1.55));
      if(compact)ribbon.instanceCount=count;else ribbon.setDrawRange(0,9*count);
      renderer.getCurrentViewport(vp);
      // Morph and contact solvers use the native mesh only.
    };
    skin.add(mesh);
    return used;
  }
  root.EP01TabbyGuard={groom};
})(window);
