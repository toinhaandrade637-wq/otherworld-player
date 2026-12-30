// Equirectangular sky and stratocumulus volume. Longitude follows Three equirectUv.
#include <cmath>
#include <cstdio>
#include <algorithm>
#include <random>
using namespace std;
// g++ -O3 -ffast-math -fopenmp sky.cpp -o sky && ./sky > clouds.ppm
// Filter the 6144x3072 source with Mitchell at 4096x2048 for WebGL and
// 2048x1024 for the CPU fallback. Store the baked sky as an sRGB equirectangular WebP. Its sun azimuth
// is zero. The station and classroom rotate it to their actual sun.
#ifndef SKY_SIZE
#define SKY_SIZE 6144
#endif
const int W=SKY_SIZE,H=W/2;
float grid[128*128*128];unsigned char result[W*H*3];
float lerp(float a,float b,float f){return a+f*(b-a);}
float S(float u){return u*u*(3-2*u);}
float sat(float n){return max(0.f,min(n,1.f));}
float n(float x,float y,float z){
 x+=4096;y+=4096;z+=4096;int X=(int)x,Y=(int)y,Z=(int)z;float a=S(x-X),b=S(y-Y),c=S(z-Z);
 auto two=[&](int yi,int zi){int j=((yi&127)<<7)|((zi&127)<<14);return lerp(grid[j+(X&127)],grid[j+((X+1)&127)],a);};
 return lerp(lerp(two(Y,Z),two(Y+1,Z),b),lerp(two(Y,Z+1),two(Y+1,Z+1),b),c);
}
float field(float x,float y,float z,int oct=7){
 float f=.0,k=1.0;
 for(int j=0;j<oct;j++){f+=k*(n(x,y,z)-.5f);k*=.535;x=x*2.03+2;y*=2.03;z*=2.03;}
 return f;
}

// A broad, eroded cloud deck. The negative ridged octaves carve through
// the large thermals, with progressively less erosion inside dense cores.
float density(float x,float y,float z,int oct=7){
 if(y>1.52f)return 0;
 x*=1.27f;z*=1.27f;
 float t=n(x,y*1.74f,z)-.48f;
 float f=t+(.105f-y*.484f),amp=.362f;
 float b=y*1.67f;
 for(int i=1;i<oct;i++){
  float u=x*1.64f-z*1.23f;
  z=x*1.23f+z*1.64f+6.1f;x=u+1.71f;b=b*2.08f+3.73f;
  float a=n(x,b,z);
  f+=amp*(.72f-fabsf(a-.56f)*1.68f-.39f);
  amp*=.52f;
  if(f< -amp*1.4f) return 0;
 }
 return S(sat(f*7.8f));
}
int main(){
 mt19937 g(313);for(auto &v:grid)v=g()/4294967296.;
 #pragma omp parallel for schedule(dynamic)
 for(int j=0;j<H;j++)for(int i=0;i<W;i++){
  float u=(i+.5f)/W*6.2831853f-3.14159265f,v=(.5f-(j+.5f)/H)*3.14159265f;
  float dx=cos(u)*cos(v),dy=sin(v),dz=sin(u)*cos(v);
  float dot=dx*.924f+dy*.382f;
  float a=pow(sat(dy),.52f),b=pow(sat(dot),7.f),haze=pow(sat(dot),72.f),sun=pow(sat(dot*1.001f),790.f);
  float R=240-139*a+23*b+50*haze+78*sun,G=241-102*a+19*b+40*haze+85*sun,B=247-68*a+10*b+32*haze+88*sun;
  float sum=0,red=0,green=0,blue=0;
  if(dy<-.014f){
   float t=(2.03f-1.49f)/(-dy),step=.023f;
   for(int k=0;k<820 && t<88 && sum<.997f;k++,t+=step){
    step=.007f+t*.0053f;
    float x=dx*t,y=2.03f+dy*t,z=dz*t;
    if(y>1.55f)break;
    float d=density(x,y,z);if(d<.001f)continue;
    float shadow=0;
    for(float q=.048f;q<2.4f;q*=1.84f)shadow+=density(x+.924f*q,y+.382f*q,z,4)*q;
    float light=expf(-shadow*6.15f);
    float fill=expf(-shadow*1.1f);
    float mul=(1-sum)*(1-expf(-d*step*29.5f));
    float fog=1-expf(-.016f*t);
    float crown=sat(.34f+.63f*y);
    red+=mul*lerp(123+light*80+34*fill+27*crown,229+16*b,fog);
    green+=mul*lerp(143+light*63+27*fill+24*crown,233+13*b,fog);
    blue+=mul*lerp(171+light*39+18*fill+20*crown,244,fog);
    sum+=mul;
   }
  }
  float fade=S(sat((-.014f-dy)*43));sum*=fade;red*=fade;green*=fade;blue*=fade;
  float aureole=.29f*pow(sat(dot),15.f);
  R=lerp(R,255,aureole);G=lerp(G,248,aureole);B=lerp(B,239,aureole);
  int p=(j*W+i)*3;
  result[p]=min(255.f,red+(1-sum)*R);
  result[p+1]=min(255.f,green+(1-sum)*G);
  result[p+2]=min(255.f,blue+(1-sum)*B);
 }
 printf("P6\n%d %d\n255\n",W,H);fwrite(result,1,sizeof(result),stdout);
}
