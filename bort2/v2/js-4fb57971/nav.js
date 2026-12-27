// Ways for the infected: a flood from the target over a coarse copy of the walk map.
import{bytes,json}from'./world.js';
export class Nav{
  constructor(g){this.g=g;const w=this.w=g.w>>1,h=this.h=g.h>>1;this.b=new Uint8Array(w*h);for(let j=0;j<h;j++)for(let i=0;i<w;i++){let k=0;for(let a=-1;a<3;a++)for(let b=-1;b<3;b++){const y=j*2+a,x=i*2+b;if(y<0||x<0||y>=g.h||x>=g.w||g.d[y*g.w+x]&1){if((a===0||a===1)&&(b===0||b===1))k+=3;else k++}}this.b[j*w+i]=k>=3?1:0}this.q=new Int32Array(w*h);this.f={};this.walls=[]}
  cell(x,z){const g=this.g,i=((x-g.x0)/g.c/2)|0,j=((-z-g.y0)/g.c/2)|0;return i<0||j<0||i>=this.w||j>=this.h?-1:j*this.w+i}
  // cells under shut doors
  shut(solids){const g=this.g,c=g.c*2;for(const k of this.walls)this.b[k]&=~1;this.walls=[];for(const s of solids){if(!s[7]||s[6]==='off')continue;for(let j=Math.floor((s[2]-g.y0)/c);j<=Math.floor((s[3]-g.y0)/c);j++)for(let i=Math.floor((s[0]-g.x0)/c);i<=Math.floor((s[1]-g.x0)/c);i++){if(i<0||j<0||i>=this.w||j>=this.h)continue;const k=j*this.w+i;if(!(this.b[k]&1)){this.b[k]|=1;this.walls.push(k)}}}}
  // Bit 2 belongs to the fire in this coarse grid only. Rebuild once per ignition or expiry.
  setFires(fires){
    const prev=this.flames;
    if(prev?.length===fires.length&&prev.every((v,i)=>v===fires[i]))return;
    this.flames=fires.slice();
    const hot=this.hot??=[],g=this.g,c=2*g.c,r=2.65/c;
    for(const k of hot)this.b[k]&=~2;
    hot.length=0;
    for(const f of fires){
      const x=(f.x-g.x0)/c-.5,y=(-f.z-g.y0)/c-.5;
      for(let j=Math.max(0,Math.ceil(y-r));j<=y+r&&j<this.h;j++)
        for(let i=Math.max(0,Math.ceil(x-r));i<=x+r&&i<this.w;i++){
          if((i-x)**2+(j-y)**2>r*r)continue;
          const k=j*this.w+i;if(!(this.b[k]&2)){this.b[k]|=2;hot.push(k)}
        }
    }
    for(const n in this.f){const f=this.f[n];this.flood(n,f.x,f.z,f.far)}
  }
  flood(n,x,z,far=170){const w=this.w,N=w*this.h,b=this.b,q=this.q;let s=this.cell(x,z);if(s<0)return;const f=this.f[n]??=new Int32Array(N);f.fill(-1);f.s=s;f.x=x;f.z=z;f.far=far;let a=0,e=0;f[s]=0;q[e++]=s;const offsets=[1,-1,w,-w];while(a<e){const c=q[a++],d=f[c]+1;if(d>far)break;for(const k of offsets){const t=c+k;if(t<0||t>=N||f[t]>=0||(b[t]&&(d>4||b[t]&2)))continue;f[t]=d;q[e++]=t}}}
  // Follow the last audible position, even if a newer sound elsewhere has replaced 'lure'.
  soundDir(L,x,z,out){
    const u=L.ox??L.x,v=L.oz??L.z,s=this.cell(u,v),f=this.f;
    if(s<0)return false;
    if(f.lure?.s===s)return this.dir('lure',x,z,out);
    if(f.p&&(u-f.p.x)**2+(v-f.p.z)**2<.64)return this.dir('p',x,z,out);
    // Only needed around corners. Two reusable, bounded fields for older sounds.
    if(f.echo0?.s===s)return this.dir('echo0',x,z,out);
    if(f.echo1?.s===s)return this.dir('echo1',x,z,out);
    if(L.mapped===s)return false;
    L.mapped=s;
    const n=(this.echo=!this.echo)?'echo0':'echo1';
    this.flood(n,u,v,96);
    return this.dir(n,x,z,out)
  }
  dist(n,x,z){const f=this.f[n],c=this.cell(x,z);return!f||c<0||f[c]<0?-1:f[c]*this.g.c*2}
  dir(n,x,z,out){const f=this.f[n],w=this.w,c=this.cell(x,z);if(!f||c<0)return false;let b=f[c]<0?1e9:f[c],bi=0,bj=0;for(let j=-1;j<2;j++)for(let i=-1;i<2;i++){if(!i&&!j)continue;const t=c+j*w+i,d=f[t]??-1;if(d<0||(i&&j&&(f[c+i]<0||f[c+j*w]<0)))continue;const k=d+(i&&j?.3:0);if(k<b){b=k;bi=i;bj=j}}if(!bi&&!bj)return false;
    // further down the slope, so that the heading does not jump from cell to cell
    let t=c+bj*w+bi,ti=bi,tj=bj;for(let s=0;s<3;s++){let m=f[t],mi=0,mj=0;for(let j=-1;j<2;j++)for(let i=-1;i<2;i++){if(!i&&!j)continue;const u=t+j*w+i,d=f[u]??-1;if(d<0||(i&&j&&(f[t+i]<0||f[t+j*w]<0)))continue;const k=d+(i&&j?.3:0);if(k<m){m=k;mi=i;mj=j}}if(!mi&&!mj)break;t+=mj*w+mi;ti+=mi;tj+=mj}
    const g=this.g,cw=g.c*2,cx=g.x0+((c%w)+.5)*cw,cz=-(g.y0+((c/w|0)+.5)*cw),l=Math.hypot(ti,tj)||1;out.set(cx+ti*cw-x,0,cz-tj*cw-z);if(out.lengthSq()<.01)out.set(ti/l,0,-tj/l);out.normalize();return true}}
// the walk map with heights
export async function ground(dir){const[m,b]=await Promise.all([json(dir+'grid.json'),bytes(dir+'grid.bin')]);const g={...m,d:new Uint8Array(b,0,m.w*m.h),hz:new Uint8Array(b,m.w*m.h,m.w*m.h)};
  g.at=(x,b)=>{const u=Math.max(0,Math.min(g.w-2,(x-g.x0)/g.c-.5)),v=Math.max(0,Math.min(g.h-2,(b-g.y0)/g.c-.5)),i=u|0,j=v|0,f=u-i,k=v-j,q=j*g.w+i,H=g.hz;return -.6+.005*((H[q]*(1-f)+H[q+1]*f)*(1-k)+(H[q+g.w]*(1-f)+H[q+g.w+1]*f)*k)};return g}
