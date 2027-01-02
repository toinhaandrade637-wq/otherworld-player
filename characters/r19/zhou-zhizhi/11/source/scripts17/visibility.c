// Orthographic visibility quadrature for the actual garment, in rest mm.
// The hemispherical integral is used only for diffuse light lost in folds.
// Build-time only. Vertex record is xyz, normal.xyz, uv, ao, material, weight.
#include <math.h>
#include <stdlib.h>
#include <stdint.h>
#define R 2048
typedef struct {float x,y,z;} V;
static float dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;}
static V sub(V a,V b){return (V){a.x-b.x,a.y-b.y,a.z-b.z};}
static V cross(V a,V b){return (V){a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x};}
static V sample(const float *a){return(V){a[0],a[1],a[2]};}
static float low(float a,float b){return a<b?a:b;}
static float high(float a,float b){return a>b?a:b;}
int visibility(float *a,const uint32_t *ix,int count,int n,int first,int k){
 float *depth=malloc(R*R*sizeof(float)),*seen=calloc(count,4),*weights=calloc(count,4);
 V *v=malloc(count*sizeof(V));
 if(!depth||!seen||!weights||!v)return -1;
 for(int i=0;i<k;i++){
  float y=(i+.5f)*2/k-1,az=i*2.39996323f,cs=cosf(az),sn=sinf(az),r=sqrtf(1-y*y);
  V l={r*cs,y,r*sn},u={sn,0,-cs},b=cross(l,u);
  for(int j=0;j<count;j++){
   V q=sample(a+11*j);q.y+=731;
   v[j]=(V){1024+1.085f*dot(q,u),1024+1.085f*dot(q,b),dot(q,l)};
  }
  for(int j=0;j<R*R;j++)depth[j]=-2000;
  for(int j=0;j<n;j+=3){
   V p=v[ix[j]],q=v[ix[j+1]],t=v[ix[j+2]],e=sub(q,p),f=sub(t,p);
   float det=e.x*f.y-e.y*f.x;
   if(fabsf(det)<1e-6f)continue;
   int lo=(int)ceilf(low(p.x,low(q.x,t.x))),end=high(p.x,high(q.x,t.x));
   int bot=(int)ceilf(low(p.y,low(q.y,t.y))),top=high(p.y,high(q.y,t.y));
   if(lo<0||end>=R||bot<0||top>=R)return -2;
   float inv=1/det;
   for(int h=bot;h<=top;h++)for(int x=lo;x<=end;x++){
    float s=((x-p.x)*f.y-(h-p.y)*f.x)*inv;
    float w=((h-p.y)*e.x-(x-p.x)*e.y)*inv;
    if(s<0||w<0||s+w>1)continue;
    float z=p.z+s*e.z+w*f.z;
    int o=h*R+x;
    if(z>depth[o])depth[o]=z;
   }
  }
  for(int j=first;j<count;j++){
   float mu=dot(sample(a+11*j+3),l);
   if(mu<=.025f)continue;
   V p=v[j];
   int index=(int)(p.x+.5f)+R*(int)(p.y+.5f);
   float dz=depth[index]-p.z;
   // Slope-scaled bias for near-tangent visibility and a local reach
   // of about a sleeve radius. The distant scene is lit separately.
   if(dz>.22f+.68f/mu)seen[j]+=mu*(.18f+.82f/(1.f+dz*dz*.000083f));
   weights[j]+=mu;
  }
 }
 for(int j=first;j<count;j++)if(weights[j]>0){
  float t=seen[j]/weights[j];
  a[11*j+8]*=1.f-.80f*t;
 }
 free(depth);free(v);free(seen);free(weights);
 return 0;
}
