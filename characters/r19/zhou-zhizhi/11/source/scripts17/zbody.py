"""Zhou Zhizhi. Continuous shoulder girdle and fitted arm transitions.
The vertical working coordinate is distance below the eye plane in mm."""
from pathlib import Path
import numpy as np,struct
from scipy.interpolate import PchipInterpolator
from skimage.measure import marching_cubes

def ease(x):
 t=np.clip(x,0.,1.)
 return t*t*(3.-2*t)
def g(x,w):return np.exp(-(x/w)**2)
def unit(x):return x/np.maximum(np.linalg.norm(x,axis=1,keepdims=True),1.e-11)

def mesh(v,t,uv,aux,ao,k=5,norm=None):
 t=np.asarray(t).reshape(-1,3).astype(int)
 assert len(v)<65535 and t.min()>=0 and t.max()<len(v)
 if norm is None:
  a,b,c=v[t].transpose(1,0,2)
  area=np.cross(b-a,c-a)
  norm=np.zeros_like(v)
  for idx in t.T:np.add.at(norm,idx,area)
  norm=unit(norm)
 r=np.empty((len(v),11),'<f4')
 r[:,:3]=v;r[:,3:6]=norm;r[:,6:8]=uv;r[:,8]=ao;r[:,9]=aux;r[:,10]=0.
 assert np.isfinite(r).all()
 return struct.pack('<4I',k,len(v),t.size,0)+r.tobytes()+t.astype('<u2').tobytes()

def raw_parts(data):
 i=0
 while i<len(data):
  k,n,nix,nsh=struct.unpack_from('<4I',data,i);i+=16
  v=np.frombuffer(data,'<f4',n*11,i).reshape(n,11).copy()
  i+=44*n
  tri=np.frombuffer(data,'<u2',nix,i).reshape(-1,3).astype(int)
  assert nsh==0
  i+=nix*2
  yield k,v,tri

def boundary(t):
 edges=np.vstack([t[:,[i,(i+1)%3]] for i in range(3)])
 _,ix,counts=np.unique(np.sort(edges,axis=1),axis=0,return_index=True,return_counts=True)
 return np.unique(edges[ix[counts==1]])

def rings(xc,zc,a,b):
 # The two contours have different tessellations. Advance whichever
 # angle is next and close across the posterior seam, once only.
 def path(r):
  phase=np.arctan2(r[:,0]-xc,r[:,2]-zc)
  ids=phase.argsort()
  return np.r_[phase[ids],phase[ids[0]]+2*np.pi],np.r_[ids,ids[0]]
 A,q=path(a);B,r=path(b);r+=len(a)
 t=[];i=j=0
 while i<len(a) or j<len(b):
  if j==len(b) or (i<len(a) and A[i+1]<B[j+1]):
   t.append([q[i],r[j],q[i+1]]);i+=1
  else:
   t.append([q[i],r[j],r[j+1]]);j+=1
 return np.array(t)

def envelope(x,d,z):
 # Low saddle between the neck and acromion, collarbones tapering
 # from the sternum. Keep material inside the two open straps.
 a=abs(x)
 def profile(p):return PchipInterpolator(*np.array(p).T)(d)
 width=profile([(141,54),(148,60),(161,84),(177,116),(197,128),(232,132),(250,129),(282,125),(320,122),(354,120)])
 front=profile([(141,-33),(155,-27),(173,-20),(200,-9),(232,8),(254,17),(284,27),(317,31),(354,22)])
 rear=profile([(141,-142),(171,-146),(212,-151),(262,-153),(320,-155),(354,-150)])
 # The end of each clavicle turns upward towards the acromion.
 # Keep the notch local to the sternum and round out the deltoid.
 bone=204.-.139*a+1.92*np.sin(.059*a)-.92*np.tanh(x/36.)
 clav=(3.21*g(d-bone,8.5)*ease(a/22.)*ease((134-a)/40.)
       -.96*g(d-bone-12.,13.6)*ease(a/34.)*ease((124.-a)/46.)
      -2.56*g(a,17.)*g(d-197.,13.))
 front=front+clav+2.4*g(a-53,34)*g(d-274,36)
 y=(front+rear)*.5
 core=(np.hypot(x/width,(z-y)/((front-rear)*.5))-1.)*75.
 def join(a,b,w):
  return np.minimum(a,b)-.25*w*np.maximum(0.,1.-abs(a-b)/w)**2
 # Clavicle shelf, deltoid and a narrowing upper arm.
 side=np.tanh(x/75.)
 cap=(np.sqrt(((a-110.)/61.)**2+((z+77.)/56.)**2+((d-217.5-.93*side)/53.)**2)-1.)*52.
 cap2=(np.sqrt(((a-146.5)/43.8)**2+((z+75.5)/52.4)**2+((d-229.-1.42*side)/56.5)**2)-1.)*45.
 t=np.clip((d-227.)/127.,0.,1.)
 separation=g(d-301.,43.)*ease((d-223.)/35.)*ease((354.-d)/43.)
 ax=157.+13*t+1.19*np.sin(np.pi*t)+5.58*separation
 az=-75.-21*t+1.62*np.sin(np.pi*t)
 r=33.1+1.4*np.sin(np.pi*t)-3.12*t-3.1*separation
 thickness=1.24*r+3.36*g(d-269.,39.)+2.18*g(d-318.,30.)*g(z+53,26)
 radius=(np.sqrt(((a-ax)/r)**2+((z-az)/thickness)**2+(np.maximum(0.,224.-d)/46.)**2)-1.)*36.
 return join(join(core,cap,26.),join(cap2,radius,19.),9.5)

def cervical(v):
 # Parameterise the submental sweep along d-z. This is monotone
 # through both the underside of the jaw and the standing neck,
 # unlike either coordinate alone. The central turn occupies 28 mm.
 x,y,z=v.copy().T
 a=abs(x)
 d=-y
 curve=np.array([[-4.,107.86],[-9.,108.5],[-16.,108.68],[-23.,109.56],
                 [-28.,111.13],[-32.,114.],[-34.65,118.],[-35.68,123.],
                 [-35.61,127.],[-34.26,135.],[-32.1,142.],[-27.,155.]])
 arc=d-z
 t=curve[:,1]-curve[:,0]
 target=PchipInterpolator(t,curve[:,1])(np.clip(arc,t[0],t[-1]))
 w=ease((d-89.)/14.)*ease((-z-3.)/11.)*ease((z+56.)/13.)
 w*=ease((35.-a)/17.)*ease((135.-d)/9.)
 # The submandibular triangle falls away from the mental pad
 # sooner laterally. Limit the field before reaching the gonion.
 move=(target-d-.009*a*a)*w
 d+=move
 z+=move
 # Blend the lower larynx across the densely sampled horizontal
 # loops to remove a local reversal of the slope above the join.
 f=ease((d-115.)/9.)*ease((147.-d)/10.)*ease((37.-a)/15.)*ease((z+66.)/17.)
 path=PchipInterpolator(curve[5:,1],curve[5:,0])(np.clip(d,114.,155.))
 z+=f*(path-.0104*x*x-z)
 # The neck flares gently from the mastoid before meeting the
 # trapezius. Carry the same field through both sewn pieces.
 neck=ease((d-78.)/23.)*ease((161.-d)/29.)*ease((z+138.)/44.)*ease((-z-25.)/25.)
 x+=np.sign(x)*neck*ease((a-18.)/22.)*(2.38*g(d-112.,22.)+1.14*g(d-128.,20.))
 band=abs(x)-(39.2-.368*(d-132.))
 cord=ease((d-88.)/28.)*ease((203.-d)/18.)*ease((z+96.)/39.)*ease((-z+4.)/19.)
 volume=cord*(1.87*g(band,9.4)-.53*g(band+12.,8.7))*g(d-146.,55.)
 x+=.39*np.sign(x)*volume
 z+=volume
 v[:]=np.c_[x,-d,z]

def join_normals(head,upper):
 # Evaluate normals across the two vertex buffers on a temporarily
 # welded surface. Preserve the separate UV islands and all morphs.
 from scipy.spatial import cKDTree
 from scipy.sparse import coo_matrix
 buffers=[bytearray(head),bytearray(upper)]
 verts=[];faces=[]
 for buf in buffers:
  _,n,ni,_=struct.unpack_from('<4I',buf)
  verts.append(np.frombuffer(buf,'<f4',11*n,16).reshape(n,11))
  faces.append(np.frombuffer(buf,'<u2',ni,16+44*n).astype(int).reshape(-1,3))
 h,b=verts
 seam=np.flatnonzero(h[:,1]<-134.9)
 q=h[:,:3].astype(float)
 cervical(q)
 dist,ids=cKDTree(b[-220:,:3]).query(q[seam])
 assert len(seam)==221 and dist.max()<.01 and len(np.unique(ids))==220
 q[seam]=b[-220+ids,:3]
 h[:,:3]=q
 # The shoulder packet has unit AO at the neckline. Blend to
 # exactly that value over the last 12 mm of head topology.
 h[:,8]+=(1.-h[:,8])*ease((-q[:,1]-122.)/12.)
 pos=np.vstack([h[:,:3],b[:,:3]]).astype(float)
 _,first,idx=np.unique(pos.round(4),axis=0,return_index=True,return_inverse=True)
 idx=idx.ravel()
 p=pos[first]
 tri=idx[np.vstack([faces[0],faces[1]+len(h)])]
 a,c,e=p[tri].transpose(1,0,2)
 normal=np.zeros_like(p)
 area=np.cross(c-a,e-a)
 for col in tri.T:np.add.at(normal,col,area)
 normal=unit(normal)
 i=tri.ravel();j=np.roll(tri,1,axis=1).ravel()
 M=coo_matrix((np.ones(len(i)),(i,j)),shape=(len(p),)*2).tocsr()
 M=M+M.T
 den=np.maximum(1.,M.sum(axis=1).A)
 for _ in range(4):normal=unit(.45*normal+.55*(M@normal)/den)
 x,y,z=pos.T
 w=ease((-y-75.)/22.)*ease((208.+y)/36.)*ease((86.-abs(x))/27.)*ease((-z+4.)/13.)
 old=np.vstack([h[:,3:6],b[:,3:6]])
 merged=unit(old+w[:,None]*(normal[idx]-old))
 h[:,3:6]=merged[:len(h)]
 b[:,3:6]=merged[len(h):]
 return [bytes(q) for q in buffers]

def girdle(neck):
 x=np.linspace(-222.,222.,173); y=np.linspace(142.,354.,85);z=np.linspace(-191.,65.,101)
 grid=envelope(x[:,None,None],y[None,:,None],z[None,None,:])
 v,t,n,val=marching_cubes(grid,0.,spacing=(x[1]-x[0],y[1]-y[0],z[1]-z[0]),allow_degenerate=False)
 v=v.astype(float)+[x[0],y[0],z[0]]
 v[:,1]*=-1
 n[:,1]*=-1
 a,b,c=v[t].transpose(1,0,2)
 if np.sum(np.cross(b-a,c-a)*n[t[:,0]])>0:t=t[:,::-1]
 # Fair the polygonised clavicle and underarm hollow in the anatomical
 # surface. Keep both open rings fixed for deterministic sewing.
 from scipy.sparse import coo_matrix
 edges=np.vstack([t[:,[i,(i+1)%3]] for i in range(3)])
 M=coo_matrix((np.ones(len(edges)),edges.T),shape=(len(v),)*2).tocsr()
 M=M+M.T
 rate=ease((-v[:,1]-142.)/12.)*ease((354.+v[:,1])/14.)
 degree=np.maximum(1,M.sum(axis=1).A)
 for _ in range(4):v+=.32*rate[:,None]*(M@v/degree-v)
 # Bring the two ends of the collarbone into the sternum at
 # different heights. Sculpt the hollow above it into the trapezius.
 x,y,z=v.copy().T
 d=-y
 a=np.abs(x)
 clav=203.-.132*a+2.86*np.sin(.056*a)-1.41*np.tanh(x/41.)
 gate=ease((z+64.)/35.)*ease((d-150.)/23.)*ease((243.-d)/24.)*ease((101.-a)/28.)
 v[:,2]+=gate*(1.09*g(d-clav,7.8)*ease(a/18.)-1.68*g(d-clav+9.,9.2)*g(a-53.,32.)
               -1.51*g(d-202.,10.1)*g(x-1.4,13.6)+.68*g(d-clav-13.,11.2))
 # Deltoid flattens towards the upper arm. Limit changes to the
 # uncovered outer contour and hold the joined strap and arm loops.
 shell=ease((a-169.)/16.)*ease((d-179.)/20.)*ease((345.-d)/28.)
 v[:,0]-=np.sign(x)*shell*(2.5*g(d-211.,28.)+1.71*g(d-263.,31.))
 a,b,c=v[t].transpose(1,0,2)
 area=np.cross(b-a,c-a)
 acc=np.zeros_like(v)
 for col in t.T:np.add.at(acc,col,area)
 normal=unit(.28*(-n)+.72*unit(acc))
 # Match the upper ring of the sewn torso at the neck. The duplicate
 # vertex at the texture boundary has the same position and normal.
 def tex(v):
  return np.c_[.5+np.arctan2(v[:,0],v[:,2]+79.)/(2*np.pi),(-v[:,1]-135.)/360.]
 top=np.where(v[:,1]>-142.0001)[0]
 nr=neck[-221:-1].copy()
 nr[:,0]*=.90
 nr[:,3]/=.9
 nr[:,3:6]=unit(nr[:,3:6])
 ids=np.r_[np.arange(len(v),len(v)+len(nr)),top]
 join=ids[rings(0,-85,nr[:,:3],v[top])]
 v=np.vstack([v,nr[:,:3]]);t=np.vstack([t,join])
 cervical(v)
 normal=np.vstack([normal,nr[:,3:6]])
 print('girdle',len(v),len(t),'neck',len(top))
 return mesh(v,t,tex(v),3,1.,5,normal),v,normal

def settle_hand(v,side,uv,t):
 """Pose the sewn hand in mm, keeping its pre-pose material coordinates."""
 from scipy.sparse import coo_matrix,csgraph
 x=side*v[:,0]
 d=-v[:,1]-side
 z=v[:,2]-6.*side
 ref=np.c_[x,d,z]
 # Support the wrist on the forearm without a second turn at the carpus.
 # Remove the forward drift in the inherited metacarpal sweep. Offset
 # the thumb independently on the inside of the first web.
 reach=ease((d-501.)/229.)
 heel=ease((d-688.)/74.)
 fan=ease((d-748.)/58.)
 little=ease((-z-19.)/39.)
 thenar=ease((214.-x)/17.)*ease((d-690.)/59.)*ease((789.-d)/24.)
 x-=(11.82+.42*side)*reach+(1.64+.55*side)*heel
 x-=(2.03+2.16*little)*ease((d-745.)/63.)
 x+=(side*(.7+1.45*little)+.38*little)*fan
 x-=(1.5-.82*side)*ease((d-721.)/66.)*(1.-.90*little)
 z+=.037*(-z-34.)*fan
 # Let the fourth web approach the third before the fingertips converge.
 z+=ease((-z-42.)/24.)*ease((d-752.)/38.)*1.45
 x+=(.53-.33*side)*thenar
 z-=(2.55+1.4*side)*reach+(5.96+1.18*side)*heel+(5.92-.36*side)*fan
 z+=.38*thenar
 # Turn about the centre of the palm so the dorsal knuckle row is
 # broad in profile. Preserve width on the little-finger side.
 twist=(.084-.048*side)*ease((d-696.)/85.)
 c,s=np.cos(twist),np.sin(twist)
 x0=x-214.;z0=z+37.
 x=214.+c*x0+s*z0
 z=-37.+c*z0-s*x0
 # Split below the webs by topology, never by x or z. Use longitudinal
 # surface distance for the hinge weights so the dorsal folds follow
 # the correct joint even when neighbouring fingertips overlap in view.
 arc=-uv[:,1]
 ids=np.flatnonzero(arc>100.)
 graph=coo_matrix((np.ones(t.size),(t.ravel(),np.roll(t,1,axis=1).ravel())),shape=(len(v),)*2).tocsr()
 count,lab=csgraph.connected_components(graph[ids][:,ids],directed=False)
 rays=sorted([ids[lab==j] for j in range(count) if (lab==j).sum()>200],key=lambda r:-z[r].mean())
 assert len(rays)==4
 # Carry the wrist along a continuous centreline, from the taper of
 # the forearm to the middle metacarpal. Preserve a shallow ulnar bump.
 def rail(rows):
  y,u=np.array(rows).T
  return PchipInterpolator(y,u)(np.clip(d,y[0],y[-1]))
 x+=rail([(510,0),(590,-1.24),(642,-2.6),(678,-3.65),(690,-3.75),(710,-2.16),(735,-.72),(759,.97),(782,2.20-.56*side),(844,3.55+.94*side)])
 z+=rail([(544,0),(620,-1.24),(670,-3.32),(688,-4.18),(704,-3.17),(735,-.33),(762,1.24),(798,1.83),(842,2.1)])
 # Soften the radial ridge and plane the extensor side. The ulnar
 # styloid sits a little higher than the base of the thumb.
 dorsal=ease((x-209.)/17.)
 x+=dorsal*(.59*g(d-681.,15.)*g(z+64.,15.)-1.06*g(d-694.,24.)+.67*g(d-741.,19.))
 x+=.55*(1.-dorsal)*g(d-690.,24.)
 # Vary the roll towards the metacarpals. Leave the elbow fixed.
 theta=(-.092-.013*side)*ease((d-655.)/103.)
 c,s=np.cos(theta),np.sin(theta)
 px,pz=x-214.,z+41.
 x=214.+c*px+s*pz
 z=-41.+c*pz-s*px
 # Thumb opposition: measure distance on the surface to avoid picking
 # up the index across the web. The basal joint closes first, the tip
 # turns towards the index and rolls slightly away from the viewer.
 seed=np.flatnonzero(arc>55.)
 nc,idx=csgraph.connected_components(graph[seed][:,seed],directed=False)
 thumb=min((seed[idx==k] for k in range(nc) if (idx==k).sum()>200),key=len)
 assert 450<len(thumb)<1200
 src,dst=graph.nonzero()
 walk=coo_matrix((np.linalg.norm(ref[src]-ref[dst],axis=1),(src,dst)),shape=graph.shape).tocsr()
 path=csgraph.dijkstra(walk,directed=False,indices=thumb,min_only=True,limit=63.)
 base=ease(1.-path/52.)
 joint=np.zeros(len(v))
 joint[thumb]=ease((arc[thumb]-55.)/29.)
 # Adduct at the carpometacarpal joint, not at the end of the thumb.
 angle=.062*base+.016*joint
 dx,dy=x-205.,d-711.
 x=205.+np.cos(angle)*dx+np.sin(angle)*dy
 d=711.+np.cos(angle)*dy-np.sin(angle)*dx
 angle=(.060+.002*side)*base+.015*joint
 dz,dy=z+37.,d-717.
 z=-37.+np.cos(angle)*dz-np.sin(angle)*dy
 d=717.+np.cos(angle)*dy+np.sin(angle)*dz+3.68*base
 # Select the flexion axis separately for each ray. Let the finger
 # pads settle at different heights and converge in the palm plane.
 # First and second joint centres on the original arc, rotation
 # corrections in degrees. Let opposing tendons release progressively.
 for ray,(pip,dip,first,last,spread,drop,slide,openPalm) in zip(rays,[
    (115.,142.,-7.7,4.3,.24,1.56,.86,2.23+1.32*side),(118.,146.,3.35,-1.95,-.42,.27,-.5,.32),
    (114.,140.,5.85,-8.46,1.31,1.18,-.23,-.15),(104.,123.,6.44,-13.4,3.11,3.63,1.32,-1.13)]):
  a=arc[ray]
  for q,angle,lead in ((pip,first,spread),(dip,last,0.)):
   ring=ray[np.abs(a-q)<3.1]
   assert len(ring)>8
   axis=np.c_[x[ring],d[ring],z[ring]]
   ox,oy,oz=.5*(axis.max(0)+axis.min(0))
   w=ease((a-(q-14.))/28.)*ease((a-100.)/12.)
   u=np.deg2rad(angle)*w
   px=x[ray]-ox;py=d[ray]-oy
   x[ray]=ox+np.cos(u)*px-np.sin(u)*py
   d[ray]=oy+np.sin(u)*px+np.cos(u)*py
   z[ray]+=np.deg2rad(lead)*w*py
  # A small independent spread starts at the proximal phalanx. The
  # metacarpal fan is narrower near the webs than at the distal joint.
  z[ray]+=slide*ease((a-100.)/29.)
  x[ray]+=openPalm*ease((a-100.)/(dip-96.))
  d[ray]+=drop*ease((a-100.)/(a.max()-111.))
  # Retain the pulp of the fingertip in the plane normal to the
  # terminal phalanx. Share the tip adjustment with the nail island.
  end=a.max()
  pad=ease((a-dip+3.)/(end-dip-5.))
  tip=ray[a>end-10.]
  tx,ty=.5*(np.array([x[tip].max(),d[tip].max()])+[x[tip].min(),d[tip].min()])
  slope=np.clip((ox-tx)/(ty-oy),.23,.74)
  normal=((x[ray]-tx)+(d[ray]-ty)*slope)/(1.+slope*slope)
  x[ray]+=.24*pad*normal
  d[ray]+=.24*pad*normal*slope
  # Set the free edge of the plate back slightly from the soft pad.
  d[ray]-=ease((a-102.)/(end-118.))*3.14
  d[ray]-=1.92*ease((normal+4.)/9.)*ease((a-end+18.)/17.)
  # Round the terminal contour across the sagittal plane. Use a
  # shallow cap, with a full radius only over the last few mm.
  radius=np.clip(.174*(end-dip),4.35,5.75)
  yd=d[ray].max()-radius
  xd=tx-.45
  cx=x[ray]-xd
  cd=d[ray]-yd
  weight=.72*ease((cd+1.6)/(radius*.88))
  f=radius/np.maximum(np.hypot(cx,cd),3.8)
  x[ray]+=weight*cx*(f-1.)
  d[ray]+=weight*cd*(f-1.)
  # Round the lateral corners of the fingertip beneath the free edge.
  # Measure across the finger, not across the overall palm.
  lz=z[tip]
  width=np.maximum(.5*np.ptp(lz),3.1)
  lateral=(z[ray]-.5*(lz.min()+lz.max()))/width
  d[ray]-=1.84*ease((a-end+13.)/11.)*np.minimum(1.16,lateral*lateral)
 # Round the web-to-finger transition without moving the rigid nail.
 hs=np.c_[x,d,z]
 G=graph+graph.T
 den=np.maximum(1.,G.sum(1).A)
 gate=(.26*ease((d-735.)/44.)*(1.-ease((uv[:,0]-85.)/39.))+.36*g(d-700.,28.)+.11*g(d-768.,19.))
 for _ in range(5):hs+=gate[:,None]*(G@hs/den-hs)
 x,d,z=hs.T
 v[:,0]=side*x
 v[:,1]=-d-side
 v[:,2]=z+6.*side
 return np.c_[x,d,z]-ref


def forearm(a,tri,torso,tn):
 side=np.sign(a[:,0].mean())
 d=-a[:,1]
 t=tri[np.all(d[tri]>366.,axis=1)]
 use,ii=np.unique(t,return_inverse=True)
 t=ii.reshape(-1,3)
 a=a[use].astype(float)
 d=-a[:,1]
 v=a[:,:3].copy()
 border=boundary(t)
 # Shoulder-to-elbow sweep and source wrist section in the common rig.
 def track(p):return PchipInterpolator(*np.array(p).T)(np.clip(d,p[0][0],p[-1][0]))
 # Reconstruct a transverse plane every eight millimetres instead of
 # averaging the non-uniform vertex rows on either side of the elbow.
 edges=np.vstack([t[:,[i,(i+1)%3]] for i in range(3)])
 high=edges[d[edges[:,0]]<d[edges[:,1]]]
 sections=[]
 for row in np.arange(389.,743.,4.):
  i,j=high[(d[high[:,0]]<row)&(d[high[:,1]]>=row)].T
  cut=v[i]+((row-d[i])/(d[j]-d[i]))[:,None]*(v[j]-v[i])
  bounds=cut[:,[0,2]]*[side,1]
  centre=.5*(np.max(bounds,0)+np.min(bounds,0))
  sections.append([row,*centre,*(.5*np.ptp(bounds,axis=0))])
 src=np.moveaxis(PchipInterpolator(np.array(sections)[:,0],np.array(sections)[:,1:])(np.clip(d,389,741)),1,0)
 # Carrying angle, a shallow cubital fossa and fullness of the extensor
 # mass taper into the radial and ulnar styloids at the wrist.
 cx=track([(366,170),(410,174.5),(465,180.),(505,186.6),(566,199.1),(638,214.),(693,223.5),(735,227.)])
 cz=track([(366,-98),(429,-106),(469,-108),(495,-106.4),(531,-99.8),(601,-80.),(671,-57.),(726,-47.)])
 cx+=side*(1.64-1.21*ease((d-510.)/168.))*ease((d-370.)/114.)
 cz+=side*ease((d-393.)/138.)*(3.74+1.08*g(d-499,57))
 dx=track([(366,29.9),(407,28.7),(453,26.6),(480,26.9),(511,29.),(542,30.4),(565,30.1),(616,26.1),(681,20.55),(704,20.65),(726,22.2),(741,25.5)])
 dz=track([(366,37.2),(413,35.7),(476,32.15),(495,32.6),(543,35.1),(579,34.5),(625,30.),(678,24.8),(709,23.9),(741,28.5)])
 rx=(side*v[:,0]-src[0])/src[2]
 rz=(v[:,2]-src[1])/src[3]
 # Blend each section towards an anatomical oval on the *same* angular
 # parameter. This removes the former cuff step and elbow pinch without
 # reversing the order of the skin edges.
 blend=.46+.46*g(d-490.,46.)+.40*g(d-699.,43.)
 adjust=1.+blend*(1./np.clip(np.hypot(rx,rz),.75,1.3)-1.)
 rx*=adjust;rz*=adjust
 sz=g(d-522.-10.*rx,39.)
 bulge=1.36*sz*ease(rx*.81+.35)+.74*g(d-475.,12.)*ease(.5-rx)
 palmward=1.61*g(d-542.+18.*rx,53.)*ease(rz)
 fossa=1.72*g(d-487.+4.8*rx,10.3)*ease((rz-.45)/.52)
 olecranon=2.12*g(d-484.-4.1*rx,21.7)*ease((-rz-.41)/.5)
 v[:,0]=side*(cx+rx*(dx+bulge))
 v[:,1]=-354.-(d-354.)*(.929+.004*side)
 v[:,2]=cz+rz*dz+palmward-fossa-olecranon
 # A gentle medial roll lets the palms face the skirt with the thumbs
 # forward. Use one swaying axis from the carpus through the middle ray;
 # its analytic inverse lives in forearm() to preserve the nail charts.
 prior=np.array([-222.504468394,-723.346767166,-86.790621135] if side<0 else [226.858844959,-721.429372535,-81.427798544])
 offset=(a[:,:3]-prior)*[.843,.903,.867]
 dist=-offset[:,1]
 bend=ease((dist-43.)/101.)
 turn=.468+.039*side
 c,s=np.cos(turn),np.sin(turn)
 px=side*offset[:,0]
 pz=offset[:,2]-.158*dist
 # The ring and little fingers curl earlier than the index.
 # The roll is encoded as a shear along the hand so the nail chart
 # can be mapped back exactly without estimating an individual joint.
 wristZ=-47.+3.74*side+pz*c-px*s+.17*dist+2.*bend
 ulnar=ease((-wristZ-17.)/66.)
 proximal=ease((dist-71.+9.*ulnar)/53.)
 distal=ease((dist-114.+13.*ulnar)/39.)
 flex=-(6.05+.92*side)*bend-(3.3+2.1*ulnar)*proximal-(4.3+1.65*ulnar)*distal
 palm=np.c_[side*(225.6+.43*side+px*c+pz*s+flex),
            -697.-1.52*side-dist,
            wristZ]
 v+=ease((d-694.)/53.)[:,None]*(palm-v)
 # Redistribute the proximal open loop onto the shoulder cross-section.
 end=torso[:,1]<-353.9999
 source=np.where(end & (side*torso[:,0]>127.))[0]
 cen=np.array([170.*side,-354.,-96.])
 phi=np.arctan2(v[:,0]-171.*side,v[:,2]+97.)
 a0=np.arctan2(torso[source,0]-cen[0],torso[source,2]-cen[2])
 target=np.c_[170.*side+30.1*np.sin(phi),v[:,1],-97+37.2*np.cos(phi)]
 ramp=ease((409.-d)/42.)
 v+=ramp[:,None]*(target-v)
 v[border,1]=-363.0
 bridge=rings(cen[0],cen[2],torso[source],v[border])
 bridge=np.r_[np.arange(len(v),len(v)+len(source)),border][bridge]
 vs=np.vstack([v,torso[source]]);t=np.vstack([t,bridge])
 uv=np.vstack([a[:,6:8],np.zeros((len(source),2))])
 # No cuff or wrist ornament in this look. Keep the local occlusion
 # of the finger webs, and bake the exposed arm against the new dress.
 ao=np.r_[1.+(a[:,8]-1.)*ease((d-728.)/21.),np.ones(len(source))]
 # Soften the silhouette around the elbow with a constrained pass.
 from scipy.sparse import coo_matrix
 edges=np.vstack((t[:,[0,1]],t[:,[1,2]],t[:,[2,0]]))
 L=coo_matrix((np.ones(len(edges)),edges.T),shape=(len(vs),len(vs))).tocsr()
 L=L+L.T
 m=np.maximum(1,L.sum(axis=1).A)
 relax=(.18+.21*g(vs[:,1]+687.,25.))*ease((-vs[:,1]-358)/13)*ease((736+vs[:,1])/20)
 for _ in range(5):vs+=relax[:,None]*(L@vs/m-vs)
 shift=settle_hand(vs,side,uv,t)
 aa,bb,cc=vs[t].transpose(1,0,2)
 area=np.cross(bb-aa,cc-aa)
 norm=np.zeros_like(vs)
 for col in t.T:np.add.at(norm,col,area)
 norm=unit(norm)
 norm[len(v):]=tn[source]
 print('forearm',side,len(vs),len(t),'loops',len(source),len(border),vs.min(0),vs.max(0))
 # Carry the surface before the finger rotations as a second texture
 # chart. All 24 packed bits are exactly representable in a float.
 # Only the hand uses this spare attribute. Vertex 0 needs to remain
 # a plain arm tag for the R19 loader, so lead with the shoulder seam.
 q=np.rint(shift*[10.,15.,11.]).astype(np.int32)+[221,123,234]
 assert q.min()>=0 and q.max()<256
 key=np.where((q!=[221,123,234]).any(axis=1),-1-q@[1,256,65536],3)
 assert key[-1]==3
 order=np.roll(np.arange(len(vs)),1)
 return mesh(vs[order],(t+1)%len(vs),uv[order],key[order],ao[order],5,norm[order])

def compose(parts,eyes,lower):
 _,neck,_=next(raw_parts(parts[1]))
 upper,torso,norm=girdle(neck)
 result=join_normals(parts[0],upper)+[eyes]
 for k,a,t in raw_parts(lower):
  if k==5 and a[0,9]==3:result.append(forearm(a,t,torso,norm))
 import zhat,zdress
 for item in zdress.parts()+zhat.parts():
  result.append(mesh(*item,k=6 if item[3]>=20 else 4))
 return result

if __name__=='__main__':
 import json
 f=Path('data17')
 neck=json.loads((f/'parts.json').read_text())[3]
 v=np.fromfile(f/neck['fields']['p'][0],'<f4').reshape(-1,3)
 n=np.fromfile(f/neck['fields']['n'][0],'<f4').reshape(-1,3)
 vals=(v*1000-[0,665,14])/1.035-[0,21,68]
 upper,torso,norm=girdle(np.c_[vals,n])
 for k,a,t in raw_parts(Path('data18/lower.bin').read_bytes()):
  if k==5 and a[0,9]==3:forearm(a,t,torso,norm)
