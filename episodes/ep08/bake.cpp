// Static diffuse transport for EP08. World coordinates, metres, Y up.
// Headerless input consists of three positions and a linear diffuse colour per triangle.
#include <algorithm>
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <cstdlib>
#include <string>
#include <vector>
#include <embree4/rtcore.h>
using namespace std;
struct V {
 float x,y,z;
 V operator+(V b) const {return {x+b.x,y+b.y,z+b.z};}
 V operator*(float a) const {return {x*a,y*a,z*a};}
 float dot(V b) const {return x*b.x+y*b.y+z*b.z;}
 V cross(V b) const {return {y*b.z-z*b.y,z*b.x-x*b.z,x*b.y-y*b.x};}
 V tint(V b) const {return {x*b.x,y*b.y,z*b.z};}
 V unit() const {return *this*(1.f/sqrtf(max(1.e-19f,dot(*this))));}
};
struct Facet {V p[3],albedo;};
struct Result {float distance;unsigned triangle;V normal;};
RTCScene scene;
vector<Facet> surfaces;
Result trace(V p,V d,float farLimit){
 RTCRayHit q;
 q.ray={p.x,p.y,p.z,.0025f,d.x,d.y,d.z,0,farLimit,~0u,0,0};
 q.hit.geomID=~0u; q.hit.instID[0]=~0u;
 rtcIntersect1(scene,&q,nullptr);
 if(q.hit.geomID==~0u)return {farLimit,~0u,{}};
 V n={q.hit.Ng_x,q.hit.Ng_y,q.hit.Ng_z};
 return {q.ray.tfar,q.hit.primID,n.unit()};
}
V sun;
// The probe stores a direction-averaged field. At the first hit use a
// cosine-weighted hemisphere to evaluate diffuse return from the next hit.
// Its PDF cancels the Lambertian cosine/pi term. Both hits have independent
// sunlight visibility tests. No screen-space information enters this pass.
struct Sample {V first,second;float ao,sky;};
float random01(unsigned& state){
 state^=state<<13;state^=state>>17;state^=state<<5;
 return float(state>>8)*(1.f/16777216.f);
}
V diffuse(V n,unsigned& state){
 const V b=(fabsf(n.y)<.97f?V{0,1,0}:V{1,0,0}).cross(n).unit();
 float phi=random01(state)*6.28318531f,r2=random01(state);
 return n*sqrtf(1-r2)+(b*cosf(phi)+n.cross(b)*sinf(phi))*sqrtf(r2);
}
V face(V d,V n){return n.dot(d)>0?n*(-1):n;}
float direct(V p,V n){
 const float cos=n.dot(sun);
 return cos>0&&trace(p,sun,48).triangle==~0u?cos:0.f;
}
Sample probe(V p,bool floor,unsigned seed){
 V first{},second{};float ao=0,sky=0;
 int count=floor?48:80;
 float a=6.2831853f*(seed%4096)/4096.f,s=sinf(a),c=cosf(a);
 seed|=1;
 for(int i=0;i<count;i++){
  float f=(i+.5f)/count,y=floor?sqrtf(f):f*2-1,r=sqrtf(1-y*y);
  V d{r*c,y,r*s};float prev=c;
  c=-.73736888f*c-.67549029f*s;s=.67549029f*prev-.73736888f*s;
  auto h=trace(p,d,floor?3.8f:15.f);
  if(h.triangle==~0u){
   ao+=1.f;sky+=.72f+.28f*y;
   continue;
  }
  ao+=h.distance/(h.distance+(floor?.71f:.41f));
  if(floor)continue;
  V n=face(d,h.normal),q=p+d*h.distance+n*.004f;
  V a1=surfaces[h.triangle].albedo;
  first=first+a1*direct(q,n);
  // A first hit in shade can still receive light via another surface.
  V next=diffuse(n,seed);
  auto k=trace(q,next,15);
  if(k.triangle==~0u)continue;
  V n2=face(next,k.normal);
  V q2=q+next*k.distance+n2*.004f;
  second=second+a1.tint(surfaces[k.triangle].albedo)*direct(q2,n2);
 }
 return {first*(1.f/count),second*(1.f/count),ao/count,sky/count};
}
// One bilateral pass in the actual probe lattice, with no contributions
// from neighbouring atlas tiles. Filter linear radiance, keep AO untouched.
void filter(vector<uint8_t>& first,vector<uint8_t>& second,int nx,int nz){
 const auto a=first,b=second;
 const int w=nx*6;
 auto key=[&](int x,int z,int layer){
  return 4*((z+(layer/6)*nz)*w+x+(layer%6)*nx);
 };
 #pragma omp parallel for schedule(static)
 for(int line=0;line<36*nz;line++){
  int z=line%nz,y=line/nz;
  for(int x=0;x<nx;x++){
   int k=key(x,z,y);
   float den=0,sum[6]={};
   for(int dy=-1;dy<=1;dy++)for(int dz=-1;dz<=1;dz++)for(int dx=-1;dx<=1;dx++){
    if(x+dx<0||x+dx>=nx||z+dz<0||z+dz>=nz||y+dy<0||y+dy>=36)continue;
    int p=key(x+dx,z+dz,y+dy);
    float visibility=(a[p+3]-a[k+3])/8.f,sky=(b[p+3]-b[k+3])/11.f;
    float delta=(a[p+1]-a[k+1])/23.f;
    float weight=(1.f/(1<<(dx*dx+dy*dy+dz*dz)))/(1+visibility*visibility+sky*sky+delta*delta);
    for(int i=0;i<3;i++){
     sum[i]+=weight*a[p+i]*a[p+i];sum[i+3]+=weight*b[p+i]*b[p+i];
    }
    den+=weight;
   }
   for(int i=0;i<3;i++){
    first[k+i]=uint8_t(sqrtf(sum[i]/den)+.5f);
    second[k+i]=uint8_t(sqrtf(sum[i+3]/den)+.5f);
   }
  }
 }
}
void writeMap(const char* name,const vector<unsigned char>& data,int w,int h,int channels){
 FILE* out=fopen(name,"wb");if(!out)exit(5);
 if(channels==1)fprintf(out,"P5\n%d %d\n255\n",w,h);
 else fprintf(out,"P7\nWIDTH %d\nHEIGHT %d\nDEPTH 4\nMAXVAL 255\nTUPLTYPE RGB_ALPHA\nENDHDR\n",w,h);
 if(fwrite(data.data(),1,data.size(),out)!=data.size())exit(6);
 fclose(out);
}
int main(int argc,char** argv){
 if(argc!=2)return 1;
 bool bay=string(argv[1])=="class";
 FILE *f=fopen((string(argv[1])+".bin").c_str(),"rb");if(!f)return 2;
 Facet t;while(fread(&t,sizeof t,1,f))surfaces.push_back(t);
 fclose(f);if(!surfaces.size())return 3;
 RTCDevice dev=rtcNewDevice("threads=4");
 scene=rtcNewScene(dev);
 auto g=rtcNewGeometry(dev,RTC_GEOMETRY_TYPE_TRIANGLE);
 V *pos=(V*)rtcSetNewGeometryBuffer(g,RTC_BUFFER_TYPE_VERTEX,0,RTC_FORMAT_FLOAT3,sizeof(V),surfaces.size()*3);
 auto ix=(unsigned*)rtcSetNewGeometryBuffer(g,RTC_BUFFER_TYPE_INDEX,0,RTC_FORMAT_UINT3,12,surfaces.size());
 for(unsigned j=0;j<surfaces.size()*3;j++){pos[j]=surfaces[j/3].p[j%3];ix[j]=j;}
 rtcCommitGeometry(g);rtcAttachGeometry(scene,g);rtcReleaseGeometry(g);rtcCommitScene(scene);
 if(rtcGetDeviceError(dev))return 4;
 sun=(bay?V{-14,5.7,-5}:V{20.85,6.56,-3.4}).unit();
 V lo=bay?V{-7,0,-5.5f}:V{-11,0,-7.5f},size=bay?V{14,4.5f,14.5f}:V{34,4.5f,17};
 // 36 horizontal slices in a 6x6 atlas. Continuous interpolation in GLSL.
 for(int floor=0;floor<=1;floor++){
  int nx=bay?112:224,nz=bay?116:112,W=nx*6,H=nz*6;
  vector<uint8_t> buf(W*H*(floor?1:4)),other(floor?0:W*H*4);
  // Floor samples below the sky, outside the eastern platform, carry no AO.
  #pragma omp parallel for schedule(dynamic,2)
  for(int j=0;j<H;j++)for(int i=0;i<W;i++){
   float u=floor?(i+.5f)/W:(i%nx+.5f)/nx;
   float v=floor?(j+.5f)/H:(j%nz+.5f)/nz;
   float y=floor?.014f:(i/nx+(j/nz)*6+.5f)*size.y/36;
   V pos{lo.x+size.x*u,y,lo.z+size.z*v};
   int k=j*W+i;
   bool vacant=!bay&&pos.x>11.35f&&pos.z>5.43f;
   Sample q=vacant?Sample{{},{},1,.72f}:probe(pos,floor,k*2654435761u+1u);
   auto pack=[](float x){return uint8_t(clamp(x*255+.5f,0.f,255.f));};
   if(floor){buf[k]=pack(q.ao);continue;}
   // Root encoding protects dim returns. Bias alpha to .5..1 so PNG
   // decoders which premultiply cannot erase the RGB of enclosed rooms.
   auto store=[&](vector<uint8_t>& data,V rgb,float extra){
    data[4*k]=pack(sqrtf(rgb.x));data[4*k+1]=pack(sqrtf(rgb.y));
    data[4*k+2]=pack(sqrtf(rgb.z));data[4*k+3]=pack(.5f+.5f*extra);
   };
   store(buf,q.first,q.ao);store(other,q.second,q.sky);
  }
  if(floor)writeMap("floor.pgm",buf,W,H,1);
  else{filter(buf,other,nx,nz);writeMap("bounce.pam",buf,W,H,4);writeMap("secondary.pam",other,W,H,4);}
  fprintf(stderr,"%s %s %d x %d\n",argv[1],floor?"floor":"two returns",W,H);
 }
 rtcReleaseScene(scene);rtcReleaseDevice(dev);
}
