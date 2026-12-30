// Equirectangular sky and stratocumulus volume. Longitude follows Three equirectUv.
#include <cmath>
#include <cstdio>
#include <algorithm>
#include <random>
using namespace std;
const int W=3328,H=W/2;
float grid[128*128*128];unsigned char result[W*H*3];
float lerp(float a,float b,float f){return a+f*(b-a);}
float S(float u){return u*u*(3-2*u);}
float sat(float n){return max(0.f,min(n,1.f));}
float n(float x,float y,float z){
 x+=4096;y+=4096;z+=4096;int X=(int)x,Y=(int)y,Z=(int)z;float a=S(x-X),b=S(y-Y),c=S(z-Z);
 auto two=[&](int yi,int zi){int j=((yi&127)<<7)|((zi&127)<<14);return lerp(grid[j+(X&127)],grid[j+((X+1)&127)],a);};
 return lerp(lerp(two(Y,Z),two(Y+1,Z),b),lerp(two(Y,Z+1),two(Y+1,Z+1),b),c);
}
float field(float x,float y,float z,int oct=6){
 float f=.0,k=1.0;
 for(int j=0;j<oct;j++){f+=k*(n(x,y,z)-.5f);k*=.535;x=x*2.03+2;y*=2.03;z*=2.03;}
 return f;
}
float density(float x,float y,float z,int oct=6){
 if(y>1.82)return 0;
 return sat((field(x*1.84f,y*2.02f,z*1.84f,oct)-y*.62f+.25f)*3.5f);
}
int main(){mt19937 g(313);for(auto &v:grid)v=g()/4294967296.;
#pragma omp parallel for schedule(dynamic)
 for(int j=0;j<H;j++)for(int i=0;i<W;i++){
 float u=(i+.5f)/W*6.2831853f-3.14159265f,v=(.5f-(j+.5f)/H)*3.14159265f;
 float dx=cos(u)*cos(v),dy=sin(v),dz=sin(u)*cos(v);
 float dot=dx*(-.743)+dy*.358+dz*(-.565);
 float a=pow(sat(dy),.52),b=pow(sat(dot),7),haze=pow(sat(dot),72),sun=pow(sat(dot*1.001),790);
 float R=237-139*a+33*b+50*haze+78*sun,G=240-102*a+23*b+40*haze+85*sun,B=249-65*a+12*b+32*haze+88*sun;
 float sum=0,red=0,green=0,blue=0;
 if(dy<.168){
 float t=.03,step=.035;
 for(int k=0;k<372 && t<34 && sum<.998;k++,t+=step){
 step=.015+t*.008;
 float x=dx*t,y=1.33+dy*t,z=dz*t;
 if(y>1.7)break;
 float d=density(x,y,z);if(d<.001)continue;
 float shadow=0;
 for(float q=.052;q<2;q=q*1.92)shadow+=density(x-.743*q,y+.358*q,z-.565*q,4)*q;
 float light=exp(-shadow*5.8f),mul=(1-sum)*(1-exp(-d*step*12.f));
 float fog=1-exp(-.043f*t);
 red+=mul*lerp(105+light*137+max(0.f,y)*18,232+14*b,fog);
 green+=mul*lerp(122+light*113+max(0.f,y)*20,234+11*b,fog);
 blue+=mul*lerp(156+light*81+max(0.f,y)*16,243,fog);
 sum+=mul;
 }}
 float fade=S(sat((.162f-dy)*9));sum*=fade;red*=fade;green*=fade;blue*=fade;
 // Forward scattering near the sun softens the cloud tops.
 float aureole=.27f*pow(sat(dot),15);
 R=lerp(R,255,aureole);G=lerp(G,248,aureole);B=lerp(B,239,aureole);
 int p=(j*W+i)*3;result[p]=min(255.f,red+(1-sum)*R);result[p+1]=min(255.f,green+(1-sum)*G);result[p+2]=min(255.f,blue+(1-sum)*B);
 }
 printf("P6\n%d %d\n255\n",W,H);fwrite(result,1,sizeof(result),stdout);
}
