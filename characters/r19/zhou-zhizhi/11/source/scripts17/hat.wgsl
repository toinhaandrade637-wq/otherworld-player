// Zhou Zhizhi, ribbed cotton cap. The V coordinate follows each turned hem.
fn hat(in: Cloth) -> SceneOut {
  let view = normalize(frame.camera.xyz-in.pos);
  let ng = normalize(in.normal)*select(-1.,1.,dot(in.normal,view)>0.);
  let mat=round(in.weave.z);
  let cloth=in.weave.xy;
  let crown=mat==20.;
  let band=mat==21.;
  let bill=mat==22.;
  let braid=mat==23.;
  let size=sqrt(max(.00001,length(cross(dpdx(in.pos),dpdy(in.pos)))));
  // Separate the wales from their fuzzy cotton sheath. The nap is
  // evaluated in the same chart, but filtered by world area so the
  // grazing edges still pick up a little light from the loose pile.
  let fibreUV=cloth*vec2f(1.27,.74);
  let tuft=dye_field(fibreUV+vec2f(.26,.53));
  let fluff=dye_field(fibreUV*vec2f(1.51,2.36)+vec2f(.17,-.89));
  let loft=1.-smoothstep(.41,1.36,size);
  let tension=dye_field(cloth*vec2f(.049,.034));
  let thread=dye_field(cloth*vec2f(.59,.235))*(1.-smoothstep(.69,2.18,size));
  let pile=(.65*tuft+.98*fluff)*loft;
  let count=select(161.,205.,band);
  let phase=select(cloth.x*count/521.504,cloth.x*(26./66.),crown)
              +.103*tension+.092*thread+.082*pile;
  // Filter the narrow ridges and their diffuse mean individually.
  let attenuation=1.-smoothstep(.19,.72,fwidth(phase));
  let wale=6.283185*phase;
  let ridge=attenuation*cos(wale);
  let groove=ink(phase,.227);
  let piping=ink(cloth.x/2.82,.65);
  let stitch=sqbell((cloth.y+1.47)/(.29+size*.34))*piping;
  let seam=(1.-smoothstep(.33,1.6,abs(fract(cloth.x/66.+.5)-.5)*66.));
  let slub=dye_field(cloth*vec2f(.31,.18));
  let yarn=.164*thread+.255*pile+.082*tension+.101*slub;
  let x=cross(ng,dpdy(in.pos));
  let y=cross(dpdx(in.pos),ng);
  let tx=x*dpdx(cloth.x)+y*dpdy(cloth.x);
  let ty=x*dpdx(cloth.y)+y*dpdy(cloth.y);
  let crossRib=tx*inverseSqrt(max(1.e-14,dot(tx,tx)));
  let down=ty*inverseSqrt(max(1.e-14,dot(ty,ty)));
  let pressure=select(select(.109,.097,band),.044,bill||braid);
  let slope=pressure*sin(wale)*attenuation+.127*thread+.174*pile;
  let n=normalize(ng+slope*crossRib+(.099*pile+.083*tuft*loft+.045*tension)*down);
  let lamp=key_at(in.pos);
  let vis=diffuse_shadow(in.pos,ng,4.6);
  let light=lamp.gain*frame.sun_color.rgb*mix(vis,1.,select(.075,.18,bill));
  let nl=saturate(dot(lamp.direction,n));
  let nv=saturate(dot(ng,view));
  let fold=select(1.,1.-.097*seam,crown);
  let hem=select(1.,1.+.119*stitch-.048*sqbell((cloth.y+1.8)/1.13),bill);
  let albedo=vec3f(.568,.461,.409)*select(1.,1.29,bill)
             *(.989+.059*ridge-.204*groove+1.18*yarn)*fold*hem;
  let irradiance=ambient(n)+light*(.145+.763*nl);
  let grazing=(1.-nv)*(1.-nv);
  let scatter=pow(saturate(1.-dot(n,normalize(view+.997*lamp.direction))),1.36);
  let nap=vec3f(.96,.88,.79)*(.176*grazing*irradiance+.148*light*scatter*nl)
           *(.92+.36*thread+.55*pile-.13*groove);
  let occlusion=mix(clamp(in.ao,.17,1.02),1.,select(.035,.27,bill));
  let sideLight=pow(saturate(dot(ng,normalize(vec3f(.74,.47,-.31)))),2.);
  let returnLight=(.051+.77*sideLight)*vec3f(1.,.918,.805);
  let radiance=(albedo*(irradiance+returnLight)+nap)*occlusion;
  return SceneOut(vec4f(radiance,1.),vec4f(0.));
}
