import {local,sector} from './walk.js';

// One north-up metric view of the actual support areas, with the current museum storey.
export function survey(rooms,canvas){
 const c=canvas.getContext('2d'),base=document.createElement('canvas'),b=base.getContext('2d');
 canvas.width=base.width=852;canvas.height=base.height=646;
 c.scale(2,2);b.scale(2,2);
 const unit=3.38,X=x=>199+x*unit,Z=z=>101+z*unit;
 let cached='',profile;
 function text(ctx,txt,x,z,fill='#edd7ac',align='center',size=12){
  ctx.fillStyle=fill;ctx.font=size+'px "Microsoft YaHei",sans-serif';ctx.textAlign=align;ctx.fillText(txt,x,z)
 }
 function line(ctx,pts,color,w=1){
  ctx.beginPath();for(const p of pts)ctx.lineTo(...p);
  ctx.strokeStyle=color;ctx.lineJoin='round';ctx.lineWidth=w;ctx.stroke()
 }
 function dot(ctx,x,y,r,color){
  ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill()
 }
 function build(storey,path){
  b.fillStyle='#121516';b.fillRect(0,0,426,323);
  for(let x=-55;x<65;x+=5)line(b,[[X(x),31],[X(x),269]],'#242829',.65);
  for(let z=-20;z<=50;z+=5)line(b,[[11,Z(z)],[415,Z(z)]],'#242829',.65);
  for(let ix=23;ix<408;ix+=.85){
   const x=(ix-199)/unit,id=sector(x),h=id==='museum'?-13.44*storey:0;
   b.fillStyle={court:'#7f4a3c',garden:'#437868',museum:'#476579'}[id];
   for(let iz=32;iz<266;iz+=.85){
    const z=(iz-101)/unit;
    const [a,y,d]=local(id,[x,h,z]);
    const good=id==='museum'&&d<=-34?Math.abs(Math.hypot(a,d+40)-5.09)<.9:rooms[id].ground(a,d,y)!=null;
    if(good)b.fillRect(ix,iz,1,1)
   }
  }
  text(b,'万象花园',80,24,'#97ddbf');text(b,'三门庭',199,24,'#e9a682');
  text(b,['钟表大厅 · 1F','遗物走廊 · B1','沉没展厅 · B2'][storey],329,24,'#9bc6dd');
  text(b,'出发门',199,43);text(b,'仙树',X(-32)-12,Z(0)+22);text(b,'六角亭',X(-46.2),Z(-11.03)+20);
  text(b,'螺旋石阶',X(51),Z(-8));text(b,'休息区',X(0)+43,Z(36)+7,'#edd7ac','left');
  text(b,'走廊',X(-4),Z(18)+4,'#ccc8bc','right');
  line(b,[[272,239],[272,244],[272+10*unit,244],[272+10*unit,239]],'#9b9b91');
  text(b,'10 m',316,246,'#bcc2bd','left',11);
  text(b,'俯视 · 可行走范围',18,247,'#acb8b3','left',11);
  if(path){
   let segment=[];
   for(let i=0;i<path.points.length;i+=2){
    const [x,y,z]=path.points[i];
    if(x<=11||Math.abs(y+13.44*storey)<6.721||x>44){
     segment.push([X(x),Z(z)]);
    }else if(segment.length){line(b,segment,'#efbd74',2);segment=[]}
   }
   if(segment.length)line(b,segment,'#efbd74',2);
   const ys=path.points.map(p=>p[1]),low=Math.min(...ys),high=Math.max(...ys);
   profile=(s,y)=>[18+s/path.length*390,304-22*(y-low)/Math.max(.29,high-low)];
   line(b,[[18,308],[408,308]],'#535452');
   line(b,path.points.map((p,i)=>profile(path.dist[i],p[1])),'#cd9957',1.6);
   text(b,'路线高差  '+(high-low).toFixed(2)+' m',19,274,'#f3ca88','left');
  }else text(b,'朝向与脚点随步行更新',18,301,'#f3ca88','left');
 }
 return function draw(position,forward,path,s,chair,doors){
  const [x,y,z]=position,storey=Math.min(2,Math.max(0,Math.round(-y/13.44))),key=[storey,path?.id,Math.round(chair*2)].join('/');
  if(cached!==key){build(storey,path);cached=key}
  c.drawImage(base,0,0,426,323);
  for(const [id,sign] of [['garden',-1],['museum',1]]){
   const f=doors[id],cx=X(11*sign);
   if(storey===0||sign<0){
    const tint=f>=.997?'#b0efc5':'#ffba7a';
    // Same release stroke and easing as the side leaves.
    const k=Math.max(0,(f*f*(3-2*f)-.095)/.905)*Math.PI*.49;
    for(const z of [-1,1])line(c,[[cx,Z(2.1*z)],[cx+sign*unit*2.1*Math.sin(k),Z(2.1*z*(1-Math.cos(k)))]],tint,2.7);
    text(c,(sign<0?'花园':'钟厅')+(f===0?' · 关':f>=.997?' · 开':' · 动'),cx,72,tint,'center',11)
   }
  }
  if(path?.id===6){
   text(c,'白鹿',X(-37.78),Z(7.84)+17,'#ffefc1','center',11);
   text(c,'天文钟',X(39),Z(0)+18,'#ffefc1','center',11)
  }
  const a=X(x),u=Z(z);
  c.save();c.translate(a,u);c.rotate(Math.atan2(forward.x,-forward.z));
  c.fillStyle='#ffedab';c.beginPath();c.moveTo(-5,-5);c.lineTo(0,-14);c.lineTo(5,-5);c.fill();c.restore();
  dot(c,a,u,6.4,'#151619');dot(c,a,u,4.3,'#fff4d6');
  if(path)dot(c,...profile(s,y),3.7,'#fff4d6');
  text(c,'当前标高  '+(y>0?'+':'')+y.toFixed(2)+' m',408,path?274:301,'#fff4d6','right');
 };
}

