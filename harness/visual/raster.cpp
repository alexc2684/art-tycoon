// CPU depth + colour passes for the Three.js scene. The visibility mask tracks
// the last solid surface at each sample, after clipping and transparency.
// Draw calls use the 55-float record assembled by raster.cjs.
#include <node_api.h>
#include <cmath>
#include <algorithm>
#include <vector>
using namespace std;
struct V{
 float x,y,z;
 V(float X=0,float Y=0,float Z=0):x(X),y(Y),z(Z){}
 V operator+(V a)const{return {x+a.x,y+a.y,z+a.z};}
 V operator-(V a)const{return {x-a.x,y-a.y,z-a.z};}
 V operator*(V a)const{return {x*a.x,y*a.y,z*a.z};}
 V operator*(float a)const{return {x*a,y*a,z*a};}
 float dot(V a)const{return x*a.x+y*a.y+z*a.z;}
 V cross(V b)const{return {y*b.z-z*b.y,z*b.x-x*b.z,x*b.y-y*b.x};}
 V norm() const{return (*this)*(1.f/sqrtf(max(1e-24f,dot(*this))));}
};
inline V read(const float*p){return {p[0],p[1],p[2]};}
inline V trans(const float*m,V p){return read(m)*p.x+read(m+4)*p.y+read(m+8)*p.z+read(m+12);}
inline V normal(const float*m,V p){return (read(m)*p.x+read(m+3)*p.y+read(m+6)*p.z).norm();}
inline V mix(V a,V b,float f){return a+(b-a)*f;}
inline float sat(float f){return min(1.f,max(0.f,f));}
inline V neutral(V c){
 c=c*1.115f;
 float x=min(c.x,min(c.y,c.z));float t=x<.08f?x-6.25f*x*x:.04f;
 c=c-V(t,t,t);float p=max(c.x,max(c.y,c.z));
 if(p<.76f)return c;
 float np=1.f-.0576f/(p-.52f);
 return mix(c*(np/p),V(np,np,np),1.f-1.f/(1.f+.15f*(p-np)));
}
struct Geo{float *v,*n,*c,*uv;uint32_t *ix;int count,tri;};
struct P{V v,s,n,c;float u,t;};
struct Screen{float x,y,q;};
inline P interp(P a,P b,float t){return {mix(a.v,b.v,t),mix(a.s,b.s,t),mix(a.n,b.n,t),mix(a.c,b.c,t),a.u+t*(b.u-a.u),a.t+t*(b.t-a.t)};}
struct Render {
 int w,h,S;
 float *c,*pr,*mv,*sm,near,far,fog,ambient;
 bool persp;
 unsigned char *out,*mask;
 V sun,sd,rd,rim,sky,ground,mist;
 vector<float> depth,shadow;
 vector<Geo> gs;
 vector<unsigned char*> ts;
 vector<P> vert;
 float lut[256];unsigned char gamma[4097];
 inline float srgb(float x){return x<.0031308f?12.92f*x:1.055f*powf(x,.41666667f)-.055f;}
 inline V byte(V x){return V(gamma[int(sat(x.x)*4096)],gamma[int(sat(x.y)*4096)],gamma[int(sat(x.z)*4096)]);}
 void init(float*cfg,unsigned char *buf){
   out=buf;c=cfg;w=c[0];h=c[1];S=c[2];fog=c[3];mist=read(c+4);
   sd=read(c+13);sun=read(c+16);rd=read(c+19);rim=read(c+22);sky=read(c+25);ground=read(c+28);
   pr=c+31;mv=c+47;sm=c+63;near=c[79];far=c[80];persp=c[81]>.5;ambient=c[82];
   depth.assign(w*h,-1e9f);shadow.assign(S*S,2.f);
   for(int i=0;i<256;i++){float x=float(i)/255;lut[i]=x<.04045f?x/12.92f:powf((x+.055f)/1.055f,2.4f);}
   for(int i=0;i<=4096;i++)gamma[i]=roundf(srgb(i/4096.f)*255.f);
   mist=byte(mist);
   const V hi=read(c+7),lo=read(c+10);
   for(int y=0;y<h;y++){
     float b=(1+pr[9]-(y+.5f)*2.f/h)/pr[5];
     for(int x=0;x<w;x++){
       float a=((x+.5f)*2.f/w-1+pr[8])/pr[0];
       float up=persp?(a*mv[4]+b*mv[5]-mv[6])/sqrtf(1+a*a+b*b):-mv[6];
       float v=sat((up+.055f)/.545f);
       V r=byte(mix(lo,hi,v*v*(3-2*v)));
       int i=(y*w+x)*4;out[i]=r.x;out[i+1]=r.y;out[i+2]=r.z;out[i+3]=255;
     }
   }
 }
 inline Screen project(V v){
  float q=persp?1.f/v.z:1.f;
  return {((pr[0]*v.x+pr[12])*q-pr[8]+1)*(.5f*w)-.5f,(1+pr[9]-(pr[5]*v.y+pr[13])*q)*(.5f*h)-.5f,q};
 }
 inline float shadowFactor(V p,float l){
  int x=int(p.x),y=int(p.y);if(x<1||x>=S-2||y<1||y>=S-2)return 1.f;
  const float* q=shadow.data()+x+y*S;const float z=p.z-.000075f-5.9f/(S*min(l*5.f,5.f));
  float sum=0;
  for(int j=-1;j<=1;j++)sum+=float(q[j*S]>z)+float(q[j*S+1]>z)+float(q[j*S-1]>z);
  return .04f+.96f*sum*(1.f/9.f);
 }
 template<bool light>
 void tri(const float*m,const P&a,const P&b,const P&d,V flat){
   Screen p0,p1,p2;
   if constexpr(light){p0={a.s.x,a.s.y,a.s.z};p1={b.s.x,b.s.y,b.s.z};p2={d.s.x,d.s.y,d.s.z};}
   else {p0=project(a.v);p1=project(b.v);p2=project(d.v);}
   int lo=max(0,int(ceilf(min(p0.x,min(p1.x,p2.x))))),hi=min((light?S:w)-1,int(floorf(max(p0.x,max(p1.x,p2.x)))));
   if(hi<lo)return;
   int top=max(0,int(ceilf(min(p0.y,min(p1.y,p2.y))))),bottom=min((light?S:h)-1,int(floorf(max(p0.y,max(p1.y,p2.y)))));
   if(bottom<top)return;
   float dx=p1.x-p0.x,dy=p1.y-p0.y,ex=p2.x-p0.x,ey=p2.y-p0.y,area=dx*ey-dy*ex;
   if(fabsf(area)<1e-6f)return;
   const bool reverse=area*m[49]>0;
   if(!light&&((reverse&&m[10]==0)||(!reverse&&m[10]==1)))return;
   float inv=1/area;float fx=ey*inv,fy=-ex*inv,gx=-dy*inv,gy=dx*inv;
   int tw=int(m[2]),th=int(m[3]);const unsigned char*tex=nullptr;
   if(!light&&m[1]>=0){
     tex=ts[int(m[1])];
     float dudx=((b.u-a.u)*fx+(d.u-a.u)*gx)*m[4]*tw;
     float dudy=((b.u-a.u)*fy+(d.u-a.u)*gy)*m[4]*tw;
     float dvdx=((b.t-a.t)*fx+(d.t-a.t)*gx)*m[5]*th;
     float dvdy=((b.t-a.t)*fy+(d.t-a.t)*gy)*m[5]*th;
     float f=min(dudx*dudx+dvdx*dvdx,dudy*dudy+dvdy*dvdy);
     for(int i=0;i<8&&f>2.85f&&tw>=8&&th>=8;i++){
        tex+=tw*th*4;tw>>=1;th>>=1;f*=.25f;
     }
   }
   for(int y=top;y<=bottom;y++){
     float f0=(y-p0.y)*fy,g0=(y-p0.y)*gy;
     int k=y*(light?S:w)+lo;
     for(int x=lo;x<=hi;x++,k++){
       float v=f0+(x-p0.x)*fx,u=g0+(x-p0.x)*gx,t=1-u-v;
       if(min(t,min(u,v))<-.000025f)continue;
       float qi=t*p0.q+v*p1.q+u*p2.q;
       if constexpr(light){shadow[k]=min(qi,shadow[k]);continue;}
       float z=persp?qi:-(t*a.v.z+v*b.v.z+u*d.v.z);
       if(z<depth[k])continue;
       float dist=persp?1.f/qi:-z;
       if(persp){t*=p0.q*dist;v*=p1.q*dist;u*=p2.q*dist;}
       float alpha=m[16];V col=a.c*t+b.c*v+d.c*u;
       if(m[1]>=0){
          float tx=(a.u*t+b.u*v+d.u*u)*m[4]+m[6],ty=(a.t*t+b.t*v+d.t*u)*m[5]+m[7];
          float xx=(tx-floorf(tx))*(tw-1),yy=(ty-floorf(ty))*(th-1);
          int ix=int(xx),iy=int(yy);
          const auto* s=tex+4*(iy*tw+ix);int stepX=ix+1<tw?4:0,stepY=iy+1<th?4*tw:0;
          float dx=xx-ix,dy=yy-iy;
          auto sample=[&](int offset){auto q=s+offset;return V(lut[q[0]],lut[q[1]],lut[q[2]]);};
          col=col*mix(mix(sample(0),sample(stepX),dx),mix(sample(stepY),sample(stepX+stepY),dx),dy);
          alpha*=((1-dy)*(s[3]*(1-dx)+s[3+stepX]*dx)+dy*(s[3+stepY]*(1-dx)+s[3+stepX+stepY]*dx))/255.f;
          if(alpha<m[17]||alpha<.002f)continue;
       }
       if(m[15])depth[k]=z;
       if(!m[13]){
          V n=m[11]?flat:(a.n*t+b.n*v+d.n*u).norm();
          if(reverse)n=n*(-1);
          float l=sat(sd.dot(n)),r=sat(rd.dot(n));
          if(l>0&&m[9])l*=shadowFactor(a.s*t+b.s*v+d.s*u,l);
          V lighting=(mix(ground,sky,n.y*.5f+.5f)+rim*r+sun*l)*.310f;
          lighting=lighting+V(.535f,.525f,.555f)*ambient;
          col=col*lighting+read(m+21)+V(.023f,.023f,.027f);
       }
       if(m[14])col=neutral(col);
       V color=byte(col);
       if(fog>0&&m[53])color=mix(color,mist,1-expf(-fog*fog*dist*dist));
       auto*o=out+k*4;
       if(alpha<1)color=mix(V(o[0],o[1],o[2]),color,alpha);
       if(alpha>.5f)mask[k]=static_cast<unsigned char>(m[54]);
       o[0]=color.x;o[1]=color.y;o[2]=color.z;
     }
   }
 }
 void draw(float*m,bool light){
    if(light&&!m[8])return;
    const Geo&g=gs[int(m[0])];
    const float*model=m+24,*nm=m+40;
    V color=read(m+18);vert.resize(g.count);
    for(int i=0;i<g.count;i++){
      auto &p=vert[i];V world=trans(model,read(g.v+3*i));
      p.s=trans(sm,world);p.s.x=(1+p.s.x)*S*.5f-.5f;p.s.y=(1-p.s.y)*S*.5f-.5f;
      if(light)continue;
      p.u=p.t=0;
      p.v=trans(mv,world);p.v.z=-p.v.z;
      p.n=(g.n&&!m[11])?normal(nm,read(g.n+3*i)):V(0,1,0);
      p.c=(g.c&&m[12])?read(g.c+3*i)*color:color;
      if(g.uv){p.u=g.uv[2*i];p.t=g.uv[2*i+1];}
    }
    for(int j=0;j+2<g.tri;j+=3){
      int i0=g.ix?g.ix[j]:j,i1=g.ix?g.ix[j+1]:j+1,i2=g.ix?g.ix[j+2]:j+2;
      if(i0>=g.count||i1>=g.count||i2>=g.count||min(i0,min(i1,i2))<0)continue;const P&a=vert[i0],&b=vert[i1],&d=vert[i2];
      if(light){tri<true>(m,a,b,d,{});continue;}
      if(min(a.v.z,min(b.v.z,d.v.z))>far||max(a.v.z,max(b.v.z,d.v.z))<=near)continue;
      V flat;
      if(m[11]){
        V ab=read(g.v+3*i1)-read(g.v+3*i0),ad=read(g.v+3*i2)-read(g.v+3*i0);
        flat=normal(nm,ab.cross(ad));
      }
      if(min(a.v.z,min(b.v.z,d.v.z))>=near)tri<false>(m,a,b,d,flat);
      else {
             P vv[2][12];int n=3,id=0;
        vv[0][0]=a;vv[0][1]=b;vv[0][2]=d;
        for(int k=0;k<(persp?5:1)&&n>2;k++){
           auto dtest=[&](const V&p){switch(k){
             case 0:return p.z-near;
             // Conversation lenses offset the frustum to make room for
             // dialogue. Use the same screen center as project() above.
             case 1:return (1.08f-pr[8])*p.z+pr[0]*p.x+pr[12];
             case 2:return (1.08f+pr[8])*p.z-pr[0]*p.x-pr[12];
             case 3:return (1.08f-pr[9])*p.z+pr[5]*p.y+pr[13];
             default:return (1.08f+pr[9])*p.z-pr[5]*p.y-pr[13];
           }};
           P*src=vv[id],*dst=vv[1-id];int nn=0;const P*prev=&src[n-1];float q=dtest(prev->v);
           for(int i=0;i<n;i++){
             const P*cur=&src[i];float r=dtest(cur->v);
             if((q<0)!=(r<0))dst[nn++]=interp(*prev,*cur,q/(q-r));
             if(r>=0)dst[nn++]=*cur;
             prev=cur;q=r;
           }
           n=nn;id=1-id;
        }
        const auto *buf=vv[id];
        for(int i=2;i<n;i++)tri<false>(m,buf[0],buf[i-1],buf[i],flat);
      }
    }
 }
};
static napi_value run(napi_env env,napi_callback_info cb){
 napi_value args[6];size_t count=6;napi_get_cb_info(env,cb,&count,args,nullptr,nullptr);
 auto data=[&](napi_value a,size_t*l=nullptr){void*p=nullptr;size_t n=0;bool ok;napi_is_typedarray(env,a,&ok);if(ok)napi_get_typedarray_info(env,a,nullptr,&n,&p,nullptr,nullptr);if(l)*l=n;return p;};
 auto get=[&](napi_value a,int i){napi_value b;napi_get_element(env,a,i,&b);return b;};
 auto len=[&](napi_value a){uint32_t n=0;napi_get_array_length(env,a,&n);return int(n);};
 Render r;r.mask=(unsigned char*)data(args[5]);r.init((float*)data(args[1]),(unsigned char*)data(args[0]));
 for(int i=0;i<len(args[3]);i++){
   auto g=get(args[3],i);size_t n,ix;Geo a;
   a.v=(float*)data(get(g,0),&n);a.n=(float*)data(get(g,1));a.c=(float*)data(get(g,2));a.uv=(float*)data(get(g,3));a.ix=(uint32_t*)data(get(g,4),&ix);a.count=n/3;a.tri=a.ix?ix:a.count;
   r.gs.push_back(a);
 }
 for(int i=0;i<len(args[4]);i++)r.ts.push_back((unsigned char*)data(get(args[4],i)));
 size_t n;auto*m=(float*)data(args[2],&n);
 for(int pass=1;pass>=0;pass--)for(int i=0;i<n;i+=55)r.draw(m+i,pass);
 return args[0];
}
static napi_value init(napi_env env,napi_value exports){
 napi_value fn;napi_create_function(env,"run",3,run,nullptr,&fn);napi_set_named_property(env,exports,"run",fn);return exports;
}
NAPI_MODULE(NODE_GYP_MODULE_NAME,init)
