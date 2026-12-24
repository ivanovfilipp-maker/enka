// First-person carbine: sway, free aim, recoil springs, reload.
import * as THREE from 'three';
import{fetchBytes,getJSON,loadTex}from'./world.js';
const clamp=(x,a,b)=>x<a?a:x>b?b:x,ss=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
class Spring{constructor(k,d){this.k=k;this.d=d;this.x=0;this.v=0}step(dt,t=0){const n=Math.ceil(dt/.008);for(let i=0;i<n;i++){const h=dt/n;this.v+=((t-this.x)*this.k-this.v*this.d)*h;this.x+=this.v*h}return this.x}}
export class Weapon{
  constructor(cam){this.cam=cam;this.root=new THREE.Group();this.gun=new THREE.Group();this.root.add(this.gun);cam.add(this.root);this.gun.rotation.y=Math.PI;
    this.kz=new Spring(420,26);this.kp=new Spring(300,20);this.ky=new Spring(240,18);this.kr=new Spring(260,17);this.sx=new Spring(90,15);this.sy=new Spring(90,15);this.ads=0;this.t=0;this.rl=0;this.bob=0;this.hold=0}
  async load(r,base,q,prog){
    const meta=await getJSON(base+'world/gun.json'),mesh={};
    await Promise.all(['gun','arms'].map(async n=>{const[b,map,nr]=await Promise.all([fetchBytes(base+`world/${n}.bin`,prog),loadTex(r,base+`tex/${n}.webp`,{max:q.texMax,repeat:false,aniso:8},prog),loadTex(r,base+`tex/${n}n.webp`,{srgb:false,max:q.texMax,repeat:false,aniso:4},prog)]);
      const m=new THREE.MeshStandardMaterial({map,normalMap:nr,metalness:n==='gun'?.35:0,envMapIntensity:n==='gun'?2.1:1.7});
      m.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\ngl_Position.z=gl_Position.z*.02-.98*gl_Position.w;');
        s.fragmentShader=s.fragmentShader.replace('#include <roughnessmap_fragment>','float roughnessFactor=texture2D(normalMap,vNormalMapUv).b;').replace('#include <normal_fragment_maps>','vec3 mapN;mapN.xy=texture2D(normalMap,vNormalMapUv).xy*2.-1.;mapN.z=sqrt(max(.05,1.-dot(mapN.xy,mapN.xy)));normal=normalize(tbn*mapN);')};m.customProgramCacheKey=()=>'fp';
      for(const k in meta[n]){const h=meta[n][k],g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(b,...h.p),3));g.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(b,...h.u),2));g.setAttribute('normal',new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(new Int8Array(b,...h.n),4),3,0,true));g.setIndex(new THREE.BufferAttribute(new Uint16Array(b,...h.x),1));
        const o=mesh[k]=new THREE.Mesh(g,m);o.frustumCulled=false;o.receiveShadow=true;o.renderOrder=n==='gun'?-2:-3;this.gun.add(o)}}));
    [this.body,this.mag,this.ra,this.la]=[mesh[0],mesh[1],mesh[2],mesh[3]];
    const dm=new THREE.MeshBasicMaterial({color:new THREE.Color(9,.35,.2),transparent:true,depthWrite:false,fog:false,toneMapped:false});dm.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\ngl_Position.z=gl_Position.z*.02-.98*gl_Position.w;')};
    this.dot=new THREE.Mesh(new THREE.CircleGeometry(.0105,16),dm);this.dot.renderOrder=61;this.dot.position.set(0,.0815,2.2);this.dot.rotation.y=Math.PI;this.dot.frustumCulled=false;this.gun.add(this.dot);
    this.muz=new THREE.Object3D();this.muz.position.set(0,.006,.565);this.gun.add(this.muz);this.port=new THREE.Object3D();this.port.position.set(-.024,.024,.04);this.gun.add(this.port);
  }
  kick(ads){const a=ads?.62:1;this.kz.v+=1.55*a;this.kp.v+=(1.05+Math.random()*.5)*a;this.ky.v+=(Math.random()-.42)*.9*a;this.kr.v+=(Math.random()-.5)*2.6*a}
  reload(){this.rl=.001;this.stage=0}
  // dx,dy: aim direction relative to the camera axis; v: speed 0..1; returns reload events
  update(dt,o){this.t+=dt;const t=this.t;let ev=0;this.ads+=((o.ads&&!this.rl?1:0)-this.ads)*(1-Math.exp(-dt*13));const A=ss(0,1,this.ads),h=1-A;
    const run=this.run=(this.run||0)+((o.sprint?1:0)-(this.run||0))*(1-Math.exp(-dt*8));
    this.bob+=dt*o.step;const b=this.bob,am=o.v*(h*.8+.14);
    const kz=this.kz.step(dt),kp=this.kp.step(dt),ky=this.ky.step(dt),kr=this.kr.step(dt),lx=this.sx.step(dt,clamp(o.vx,-3,3)),ly=this.sy.step(dt,clamp(o.vy,-3,3));
    const narrow=clamp((1.35-o.asp)/.85,0,1);
    let x=(.118-narrow*.045)*h,y=-.182*h-.0815*A,z=-.455*h-.335*A,rx=0,ry=.045*h,rz=-.05*h;
    x+=Math.sin(b)*.011*am+Math.sin(t*.9)*.0022*h;y+=-Math.abs(Math.cos(b))*.013*am+Math.sin(t*1.7)*.0022*(h+.12);z+=kz*.55;
    x+=run*-.03;y+=run*-.05;ry+=run*.75;rx+=run*-.32;rz+=run*.25;
    if(this.rl){this.rl+=dt/2.15;const u=this.rl,tilt=ss(0,.14,u)*(1-ss(.84,1,u));rz+=tilt*-.62;rx+=tilt*.34;ry+=tilt*.20;y+=tilt*.085;x-=tilt*.045;z-=tilt*.03;
      const out=ss(.20,.36,u)*(1-ss(.50,.66,u)),grab=ss(.08,.20,u)*(1-ss(.70,.84,u));this.la.position.set(.006*grab,-.075*grab-.33*out,-.140*grab-.05*out);this.la.rotation.set(-.10*out,0,.10*grab);
      this.mag.position.set(0,-.33*out,-.05*out);this.mag.rotation.set(-.10*out,0,0);this.mag.visible=!(u>.36&&u<.46);
      const s=u>.22?u>.64?u>.80?3:2:1:0;if(s!==this.stage){this.stage=s;ev=s}if(u>.80&&u<.92)z+=Math.sin((u-.80)/.12*Math.PI)*.022;if(u>=1){this.rl=0;ev=4;this.la.position.set(0,0,0);this.la.rotation.set(0,0,0);this.mag.position.set(0,0,0);this.mag.rotation.set(0,0,0);this.mag.visible=true}}
    this.root.position.set(x+lx*-.004,y+ly*.003,z);
    this.root.rotation.set(rx+o.dy*(1-run*.7)+kp*.105*(h*.6+.4)+ly*.010*h,ry*(1)+o.dx*(1-run*.7)+ky*.06*(h*.7+.3)+lx*.014*h,rz+kr*.05+lx*-.02*h,'YXZ');
    this.dot.material.opacity=ss(.72,.96,A)*(1-run);this.dot.visible=A>.6;return ev}
}
