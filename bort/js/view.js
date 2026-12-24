// First-person hands: crowbar, pistol, torch.
import * as THREE from 'three';
import{bytes,json,tex,patch}from'./world.js';
const cl=(x,a,b)=>x<a?a:x>b?b:x,ss=(a,b,x)=>{const t=cl((x-a)/(b-a),0,1);return t*t*(3-2*t)};
class Sp{constructor(k,d){this.k=k;this.d=d;this.x=0;this.v=0}step(dt,t=0){const n=Math.ceil(dt/.008);for(let i=0;i<n;i++){const h=dt/n;this.v+=((t-this.x)*this.k-this.v*this.d)*h;this.x+=this.v*h}return this.x}}
const key=(K,t)=>{let i=0;while(i<K.length-2&&t>K[i+1][0])i++;const a=K[i],b=K[i+1],u=ss(a[0],b[0],t);return a.slice(1).map((v,k)=>v+(b[k+1]-v)*u)};
export class View{
  constructor(cam,w,sh){this.cam=cam;this.w=w;this.sh=sh;this.R=new THREE.Group();this.L=new THREE.Group();cam.add(this.R,this.L);this.item=null;this.torch=false;this.t=0;this.bob=0;this.ads=0;this.up=0;this.lup=0;this.sw=0;this.rl=0;
    this.kz=new Sp(420,24);this.kp=new Sp(300,19);this.kr=new Sp(260,17);this.lx=new Sp(90,15);this.ly=new Sp(90,15);this.sl=0}
  async load(r,q,prog){const w=this.w,meta=(await json('data/gun.json')).arms,[b,map,nr]=await Promise.all([bytes('data/arms.zb',prog),tex(r,'tex/arms.webp',{max:q.tex,wrap:false,flip:false,aniso:4},prog),tex(r,'tex/armsn.webp',{srgb:false,max:q.tex,wrap:false,flip:false},prog)]);
    const h=meta[2],g=new THREE.BufferGeometry(),n=h.p[1]/3;g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(b,...h.p),3));g.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(b,...h.u),2));g.setAttribute('normal',new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(new Int8Array(b,...h.n),4),3,0,true));g.setIndex(new THREE.BufferAttribute(new Uint16Array(b,...h.x),1));g.setAttribute('vc',new THREE.BufferAttribute(new Uint8Array(n*4).fill(118),4,true));
    const mk=()=>{const m=patch(new THREE.MeshStandardMaterial({map,normalMap:nr,envMap:w.env.S,envMapIntensity:.7,side:THREE.DoubleSide}),'dyn',{sh:this.sh,near:true,occ:.12});const o=new THREE.Mesh(g,m);o.frustumCulled=false;return o};
    const prop=(n)=>{const o=w.prop(n,this.sh,{near:true,occ:.10});o.traverse(m=>m.frustumCulled=false);return o};
    const rg=this.rg=new THREE.Group();rg.rotation.y=Math.PI;this.R.add(rg);rg.add(mk());
    this.bar=prop('crowbar');this.bar.position.set(0,-.078,-.064);this.bar.rotation.x=.335;rg.add(this.bar);
    this.pis=new THREE.Group();this.body=prop('pistol');this.slide=prop('slide');this.mag=prop('mag');this.pis.add(this.body,this.slide,this.mag);rg.add(this.pis);this.muz=new THREE.Object3D();this.muz.position.set(0,.0085,.10);this.pis.add(this.muz);this.port=new THREE.Object3D();this.port.position.set(-.014,.014,.02);this.pis.add(this.port);
    const lg=new THREE.Group();lg.rotation.y=Math.PI;this.L.add(lg);const la=mk();la.scale.x=-1;const lh=this.lh=new THREE.Group();la.position.set(0,.076,.064);const piv=new THREE.Group();piv.add(la);piv.rotation.x=-1.90;lh.add(piv);this.tor=prop('torch');lh.add(this.tor);lg.add(lh);
    this.lens=new THREE.Mesh(new THREE.CircleGeometry(.0175,16),new THREE.MeshBasicMaterial({color:new THREE.Color(6,5.6,4.8)}));this.lens.position.z=.0905;lh.add(this.lens);
    this.radio=prop('radio');this.radio.visible=false;this.R.visible=this.L.visible=false}
  equip(i){this.item=i;this.up=0;this.R.visible=!!i;this.bar.visible=i==='bar';this.pis.visible=i==='pistol';this.rl=0;this.sw=0}
  swing(){if(this.sw)return false;this.sw=.001;this.hitDone=false;this.alt=!this.alt;return true}
  kick(){const a=this.ads>.5?.7:1;this.kz.v+=1.9*a;this.kp.v+=2.5*a;this.kr.v+=(Math.random()-.5)*3*a;this.sl=1}
  update(dt,o){this.t+=dt;const t=this.t;let ev=0;this.up=Math.min(1,this.up+dt*2.6);this.lup+=((this.torch?1:0)-this.lup)*(1-Math.exp(-dt*7));this.ads+=((o.ads&&this.item==='pistol'&&!this.rl?1:0)-this.ads)*(1-Math.exp(-dt*12));
    const A=ss(0,1,this.ads),h=1-A,run=this.run=(this.run||0)+((o.sprint?1:0)-(this.run||0))*(1-Math.exp(-dt*8));this.bob+=dt*o.step;const b=this.bob,am=o.v*(h*.85+.12),nar=cl((1.35-o.asp)/.85,0,1);
    const lx=this.lx.step(dt,cl(o.vx,-3,3)),ly=this.ly.step(dt,cl(o.vy,-3,3)),kz=this.kz.step(dt),kp=this.kp.step(dt),kr=this.kr.step(dt),low=1-ss(0,1,this.up);
    let x,y,z,rx,ry,rz;
    if(this.item==='pistol'){x=(.115-nar*.045)*h;y=-.135*h-.0245*A;z=-.40*h-.37*A;rx=0;ry=.05*h;rz=-.04*h;x+=run*-.02;y+=run*-.06;rx-=run*.45;
      if(this.rl){this.rl+=dt/1.7;const u=this.rl,k=ss(0,.15,u)*(1-ss(.82,1,u));rz+=k*-.5;rx+=k*.45;y+=k*.05;x-=k*.03;const out=ss(.16,.3,u)*(1-ss(.5,.66,u));this.mag.position.set(0,-.26*out*.945,-.26*out*.33);this.mag.visible=!(u>.31&&u<.46);const s=u>.18?u>.62?u>.8?3:2:1:0;if(s!==this.st){this.st=s;ev=s}if(u>.78&&u<.9)this.sl=1;if(u>=1){this.rl=0;ev=4;this.mag.position.set(0,0,0)}}}
    else{x=.19-nar*.075;y=-.17;z=-.43;rx=-.25;ry=.12;rz=.10;y+=run*-.05;rx+=run*-.25;
      if(this.sw){this.sw+=dt/.62;const u=this.sw,s=this.alt?1:-.6;[x,y,z,rx,ry,rz]=key([[0,x,y,z,rx,ry,rz],[.26,x+.07*s,y+.13,z+.06,rx+.75,ry-.55*s,rz-.55*s],[.44,x-.16*s,y+.05,z-.17,rx-1.25,ry+.55*s,rz+.75*s],[.58,x-.20*s,y-.03,z-.12,rx-1.45,ry+.7*s,rz+.9*s],[1,x,y,z,rx,ry,rz]],u);if(u>.40&&!this.hitDone){this.hitDone=true;ev=10}if(u>=1)this.sw=0}}
    x+=Math.sin(b)*.010*am+Math.sin(t*.9)*.002*h;y+=-Math.abs(Math.cos(b))*.012*am+Math.sin(t*1.7)*.0024*(h+.1)-low*.28;z+=kz*.42;
    this.R.position.set(x+lx*-.004,y+ly*.003,z);this.R.rotation.set(rx+kp*.10*(h*.5+.5)+ly*.012*h-low*.5,ry+lx*.016*h,rz+kr*.05-lx*.02*h,'YXZ');
    this.sl=Math.max(0,this.sl-dt*13);const e=this.empty&&!this.rl?1:Math.sin(Math.min(1,this.sl)*Math.PI*.5);this.slide.position.z=-.030*e;
    const l=ss(0,1,this.lup),p=o.look||0;this.L.visible=l>.02;this.L.position.set(-.185+nar*.06+Math.sin(b+.6)*.008*am+lx*-.003-A*.03,-.115-(1-l)*.34+Math.abs(Math.sin(b))*.008*am+Math.sin(t*1.3+1)*.002-A*.03,-.40);this.L.rotation.set(-.02+ly*.012,-.07+lx*.014,.05-lx*.02,'YXZ');return ev}
}
