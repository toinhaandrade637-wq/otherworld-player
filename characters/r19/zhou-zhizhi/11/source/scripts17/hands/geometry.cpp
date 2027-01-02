// Read-only triangle distance and two-sided ray tests on a median-split BVH.
// No graphics context, rasterisation, depth bias or raster buffers involved.
#include <cmath>
#include <algorithm>
#include <vector>
using std::min;using std::max;
struct V{
 double x,y,z;
 double at(int i)const{return i==0?x:i==1?y:z;}
 V operator+(V v)const{return {x+v.x,y+v.y,z+v.z};}
 V operator-(V v)const{return {x-v.x,y-v.y,z-v.z};}
 V operator*(double a)const{return {x*a,y*a,z*a};}
 double dot(V v)const{return x*v.x+y*v.y+z*v.z;}
 V cross(V v)const{return {y*v.z-z*v.y,z*v.x-x*v.z,x*v.y-y*v.x};}
 double sq()const{return dot(*this);}
};
V clampLow(V a,V b){return {min(a.x,b.x),min(a.y,b.y),min(a.z,b.z)};}
V clampHigh(V a,V b){return {max(a.x,b.x),max(a.y,b.y),max(a.z,b.z)};}
struct Face{V a,b,c;
 V centroid()const{return (a+b+c)*(1./3);}
 bool hit(V p,V d)const{
  V u=b-a,v=c-a,w=p-a,n=d.cross(v);
  double det=u.dot(n);
  if(std::abs(det)<1.e-12)return false;
  double x=w.dot(n)/det;
  if(x< -1.e-10||x>1.+1.e-10)return false;
  V q=w.cross(u);
  double y=d.dot(q)/det;
  return y>=-1.e-10&&x+y<=1.+1.e-10&&v.dot(q)/det>1.e-5;
 }
 static double edge(V a,V b){
  V u=b-a;
  double t=std::clamp(-a.dot(u)/max(1.e-18,u.sq()),0.,1.);
  return (a+u*t).sq();
 }
 double distance2(V p)const{
  V u=b-a,v=c-a,w=p-a,n=u.cross(v);
  double l=n.sq(),x=w.cross(v).dot(n),y=u.cross(w).dot(n);
  if(l>1.e-18&&x>=0&&y>=0&&x+y<=l)return std::pow(n.dot(w),2)/l;
  return min({edge(a-p,b-p),edge(b-p,c-p),edge(c-p,a-p)});
 }
};
struct Node{
 V lo,hi;
 int left,right,begin,end;
 bool leaf()const{return left<0;}
 bool hit(V p,V inv)const{
  double t0=0,t1=1.e16;
  for(int i=0;i<3;i++){
   double a=(lo.at(i)-p.at(i))*inv.at(i),b=(hi.at(i)-p.at(i))*inv.at(i);
   t0=max(t0,min(a,b));t1=min(t1,max(a,b));
  }
  return t1>=t0;
 }
 double bound(V p)const{return (clampHigh(lo,clampLow(hi,p))-p).sq();}
};
struct Tree{
 std::vector<Face> f;
 std::vector<Node> nodes;
 Tree(const Face *a,int count):f(a,a+count){split(0,count);}
 int split(int i,int j){
  V lo=f[i].a,hi=lo;
  for(int k=i;k<j;k++)for(V p:{f[k].a,f[k].b,f[k].c}){lo=clampLow(p,lo);hi=clampHigh(p,hi);}
  int id=nodes.size();nodes.push_back({lo,hi,-1,-1,i,j});
  if(j-i>8){
   V extent=hi-lo;
   int axis=extent.x>extent.y?0:1;if(extent.z>extent.at(axis))axis=2;
   int m=(i+j)/2;
   std::nth_element(f.begin()+i,f.begin()+m,f.begin()+j,[=](Face a,Face b){return a.centroid().at(axis)<b.centroid().at(axis);});
   int left=split(i,m),right=split(m,j);
   nodes[id].left=left;nodes[id].right=right;
  }
  return id;
 }
 int count(int id,V p,V dir,V inv,bool first)const{
  const Node& n=nodes[id];
  if(!n.hit(p,inv))return 0;
  int num=0;
  if(n.leaf()){
   for(int i=n.begin;i<n.end;i++)if(f[i].hit(p,dir)){if(first)return 1;num++;}
   return num;
  }
  num=count(n.left,p,dir,inv,first);
  if(first&&num)return 1;
  return num+count(n.right,p,dir,inv,first);
 }
 int ray(V p,V d,bool first=true)const{
  const auto inv=[](double x){return std::abs(x)<1.e-14?1.e30:1./x;};
  return count(0,p,d,{inv(d.x),inv(d.y),inv(d.z)},first);
 }
 double near(int id,V p,double best)const{
  const Node& n=nodes[id];
  if(n.bound(p)>=best)return best;
  if(n.leaf()){for(int i=n.begin;i<n.end;i++)best=min(best,f[i].distance2(p));return best;}
  int a=n.left,b=n.right;
  if(nodes[a].bound(p)>nodes[b].bound(p))std::swap(a,b);
  return near(b,p,near(a,p,best));
 }
};
extern "C" {
 Tree* make_tree(const Face* t,int n){return new Tree(t,n);}
 void discard(Tree* tree){delete tree;}
 void sight(Tree* tree,const V* p,int n,const V* views,int m,int perspective,unsigned char *out){
  for(int j=0;j<m;j++)for(int i=0;i<n;i++){
   V d=views[j];if(perspective)d=d-p[i];
   d=d*(1./std::sqrt(d.sq()));
   out[j*n+i]=!tree->ray(p[i],d);
  }
 }
 void gaps(Tree* tree,const V* p,int n,int sign,double* out){
  for(int i=0;i<n;i++){
   double d=std::sqrt(tree->near(0,p[i],1.e18));
   if(sign&&d>1.e-4){
    int votes=0;
    for(V r:{V{.37267,.61795,.24139},V{-.723153,.15462,.034786},V{-.901278,.091234,-.545789}})votes+=tree->ray(p[i],r,false)&1;
    if(votes>=2)d=-d;
   }
   out[i]=d;
  }
 }
}
