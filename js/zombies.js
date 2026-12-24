// The infected: skinned bodies, procedural animation, flow-field navigation, hits and falls.
import * as THREE from 'three';
import{fetchBytes,getJSON,loadTex,uni}from'./world.js';
const BN=['hips','spine','chest','neck','head','lSh','lEl','lWr','lHp','lKn','lAn','rSh','rEl','rWr','rHp','rKn','rAn'];
const A40=.70,c40=Math.cos(A40),s40=Math.sin(A40),rnd=(a,b)=>a+Math.random()*(b-a),clamp=(x,a,b)=>x<a?a:x>b?b:x,lerp=(a,b,t)=>a+(b-a)*t;
const q1=new THREE.Quaternion(),q2=new THREE.Quaternion(),e1=new THREE.Euler(),v1=new THREE.Vector3(),v2=new THREE.Vector3(),v3=new THREE.Vector3();
const axL=new THREE.Vector3(c40,s40,0),axR=new THREE.Vector3(c40,-s40,0);
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
function skinMat(map,nrm){
  const m=new THREE.MeshStandardMaterial({map,normalMap:nrm,roughness:1,metalness:0,envMapIntensity:.8});
  m.onBeforeCompile=s=>{
    s.uniforms.uTint=m.userData.tint;s.uniforms.uHit=m.userData.hit;
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vRest;').replace('#include <begin_vertex>','#include <begin_vertex>\nvRest=position;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform vec3 uTint;uniform vec4 uHit[4];varying vec3 vRest;float gB;')
     .replace('#include <map_fragment>',`#include <map_fragment>
       float lum=dot(diffuseColor.rgb,vec3(.33));if(vRest.y<1.44&&abs(vRest.x)<.52)diffuseColor.rgb*=uTint;
       gB=0.;for(int i=0;i<4;i++){if(uHit[i].w>0.){vec3 d=vRest-uHit[i].xyz;d.y*=d.y<0.?.45:1.2;float k=length(d);gB=max(gB,smoothstep(uHit[i].w,uHit[i].w*.25,k+sin(vRest.x*90.+vRest.y*70.)*.006));}}
       diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.085,.004,.003),gB*.92);`)
     .replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(texture2D(normalMap,vNormalMapUv).b,.22,gB*.8);')
     .replace('#include <normal_fragment_maps>','vec3 mapN;mapN.xy=(texture2D(normalMap,vNormalMapUv).xy*2.-1.)*1.25;mapN.z=sqrt(max(.05,1.-dot(mapN.xy,mapN.xy)));normal=normalize(tbn*mapN);');
  };m.customProgramCacheKey=()=>'zomb';return m;
}
export class Horde{
  constructor(scene,world,r,q){this.scene=scene;this.w=world;this.r=r;this.q=q;this.list=[];this.pool=[];this.geo=[];this.mat=[];this.ev=[];
    this.R=64;this.N=this.R*4;this.flow=new Int32Array(this.N*this.N);this.queue=new Int32Array(this.N*this.N);this.fx=0;this.fz=0;this.ft=0}
  async load(base,prog){
    const meta=await getJSON(base+'world/zombies.json');this.bones=meta.bones;
    await Promise.all(Object.keys(meta.v).map(async k=>{const h=meta.v[k],[b,m,n]=await Promise.all([fetchBytes(base+`world/z${k}.bin`,prog),loadTex(this.r,base+`tex/z${k}.webp`,{max:this.q.texMax,repeat:false},prog),loadTex(this.r,base+`tex/z${k}n.webp`,{srgb:false,max:this.q.texMax,repeat:false},prog)]);
      const g=new THREE.BufferGeometry(),A=(T,x,n,z)=>new THREE.BufferAttribute(new T(b,h[x][0],h[x][1]),n,z);
      g.setAttribute('position',A(Float32Array,'p',3));g.setAttribute('uv',A(Float32Array,'u',2));g.setIndex(A(Uint16Array,'x',1));g.setAttribute('skinIndex',A(Uint8Array,'j',4));g.setAttribute('skinWeight',A(Uint8Array,'w',4,true));
      g.setAttribute('normal',new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(new Int8Array(b,h.n[0],h.n[1]),4),3,0,true));
      this.geo[k]=g;this.mat[k]=[m,n]}));
    const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),gr=x.createRadialGradient(32,32,2,32,32,31);gr.addColorStop(0,'rgba(0,0,0,.72)');gr.addColorStop(.45,'rgba(0,0,0,.4)');gr.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=gr;x.fillRect(0,0,64,64);
    this.blobM=new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-6,polygonOffsetUnits:-6,fog:true});this.blobG=new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2);
  }
  make(kind){
    const bs=this.bones.map(b=>{const o=new THREE.Bone();o.name=b[0];return o});
    this.bones.forEach((b,i)=>{const p=b[1];if(p>=0){bs[p].add(bs[i]);bs[i].position.set(b[2]-this.bones[p][2],b[3]-this.bones[p][3],b[4]-this.bones[p][4])}else bs[i].position.set(b[2],b[3],b[4])});
    const mat=skinMat(...this.mat[kind]);mat.userData.tint={value:new THREE.Vector3(1,1,1)};mat.userData.hit={value:[0,1,2,3].map(()=>new THREE.Vector4())};
    const m=new THREE.SkinnedMesh(this.geo[kind],mat);m.add(bs[0]);bs[0].updateMatrixWorld(true);m.bind(new THREE.Skeleton(bs),new THREE.Matrix4());m.frustumCulled=false;m.castShadow=false;m.receiveShadow=true;
    const blob=new THREE.Mesh(this.blobG,this.blobM);blob.renderOrder=20;this.scene.add(m,blob);const b={};bs.forEach(o=>b[o.name]=o);
    return{kind,m,b,bs,blob,mat,live:false};
  }
  spawn(x,z,o={}){
    let kind=o.kind??(Math.random()*4|0),i=this.pool.findIndex(p=>p.kind===kind),b=i>=0?this.pool.splice(i,1)[0]:this.make(kind);
    const run=o.run??false;
    Object.assign(b,{live:true,x,z,y:this.w.groundY(x,z),yaw:rnd(0,6.28),hp:o.hp??100,run,spd:o.spd??(run?rnd(3.1,4.1):rnd(.85,1.35)),ph:rnd(0,6),t:rnd(0,50),state:'walk',st:0,vx:0,vz:0,
      lean:rnd(.10,.34),tilt:rnd(-.35,.35),limp:rnd(.0,.45),armA:rnd(.2,1.3),armB:rnd(.1,1.5),tw:rnd(-.2,.2),imp:[0,0,0,0],iv:[0,0,0,0],stag:0,reach:0,cd:0,dead:0,fall:0,grow:rnd(.95,1.04),hits:0,moan:rnd(1,6),legs:0});
    const t=rnd(.62,1.1);b.mat.userData.tint.value.set(t*rnd(.86,1.12),t*rnd(.9,1.06),t*rnd(.86,1.12));b.mat.userData.hit.value.forEach(h=>h.set(0,0,0,0));
    b.m.visible=b.blob.visible=true;b.m.scale.setScalar(b.grow);b.m.rotation.set(0,b.yaw,0,'YXZ');this.list.push(b);return b;
  }
  free(b){b.live=false;b.m.visible=b.blob.visible=false;this.list.splice(this.list.indexOf(b),1);this.pool.push(b)}
  clear(){while(this.list.length)this.free(this.list[0])}
  alive(){let n=0;for(const z of this.list)if(!z.dead)n++;return n}
  // breadth-first distance map around the player, half-metre cells
  field(px,pz){
    const N=this.N,F=this.flow,Q=this.queue,w=this.w,g=w.g;this.fx=Math.round(px*2)/2-this.R;this.fz=Math.round(pz*2)/2-this.R;F.fill(-1);
    let a=0,b=0;const s=(N>>1)*N+(N>>1);F[s]=0;Q[b++]=s;const D=w.dist,W=g.w,ox=Math.round((this.fx-g.x0)/g.r),oz=Math.round((this.fz-g.z0)/g.r);
    const ok=i=>{const x=ox+(i%N)*2,z=oz+(i/N|0)*2;return x>2&&z>2&&x<g.w-2&&z<g.h-2&&D[z*W+x]>=1.7};
    while(a<b){const i=Q[a++],d=F[i]+1,x=i%N;
      if(x>0&&F[i-1]<0&&ok(i-1)){F[i-1]=d;Q[b++]=i-1}if(x<N-1&&F[i+1]<0&&ok(i+1)){F[i+1]=d;Q[b++]=i+1}if(i>=N&&F[i-N]<0&&ok(i-N)){F[i-N]=d;Q[b++]=i-N}if(i<N*(N-1)&&F[i+N]<0&&ok(i+N)){F[i+N]=d;Q[b++]=i+N}}
    this.reach=b}
  fAt(x,z){const i=Math.round((x-this.fx)*2),j=Math.round((z-this.fz)*2);return i<0||j<0||i>=this.N||j>=this.N?-1:this.flow[j*this.N+i]}
  dir(x,z,out){let best=1e9,bx=0,bz=0;for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){if(!i&&!j)continue;const d=this.fAt(x+i*.75,z+j*.75);if(d>=0){const c=d+(i&&j?0:.001);if(c<best){best=c;bx=i;bz=j}}}
    const l=Math.hypot(bx,bz)||1;out.set(bx/l,0,bz/l);return best<1e9}
  spawnPoint(p,fwd,min,max){for(let k=0;k<60;k++){const i=this.queue[Math.random()*this.reach|0],x=this.fx+(i%this.N)*.5,z=this.fz+(i/this.N|0)*.5,d=Math.hypot(x-p.x,z-p.z);if(d<min||d>max)continue;
      const vis=(x-p.x)*fwd.x+(z-p.z)*fwd.z>d*.25&&this.w.clearLine(p.x,p.z,x,z);if(vis&&k<45&&d<48)continue;if(this.w.distAt(x,z)<.5)continue;return[x,z]}return null}
  update(dt,p,now){
    this.ft-=dt;if(this.ft<=0){this.field(p.x,p.z);this.ft=.35}
    let corpses=0;
    for(let n=this.list.length-1;n>=0;n--){const z=this.list[n];z.t+=dt;z.st+=dt;const dx=p.x-z.x,dz=p.z-z.z,d=Math.hypot(dx,dz);z.d=d;
      if(z.dead){z.dead+=dt;corpses++;this.fallStep(z,dt);if(z.dead>22||(corpses>this.q.corpses&&z.dead>3)){z.sink=(z.sink||0)+dt*.25;if(z.sink>.35){z.sink=0;this.free(z);continue}}}
      else{
        z.cd-=dt;z.stag=Math.max(0,z.stag-dt);
        let sp=z.spd*(z.legs?.45:1);
        if(z.state==='walk'){
          let ok=true;if(d<18&&this.w.clearLine(z.x,z.z,p.x,p.z))v1.set(dx/d,0,dz/d);else ok=this.dir(z.x,z.z,v1);
          if(!ok)v1.set(dx/(d||1),0,dz/(d||1));
          for(const o of this.list)if(o!==z&&!o.dead){const ax=z.x-o.x,az=z.z-o.z,l=Math.hypot(ax,az);if(l<.85&&l>1e-3){const k=(.85-l)*1.9;v1.x+=ax/l*k;v1.z+=az/l*k}}
          const want=Math.atan2(v1.x,v1.z);let da=((want-z.yaw+Math.PI)%6.2832+6.2832)%6.2832-Math.PI;z.yaw+=clamp(da,-dt*(z.run?6:3),dt*(z.run?6:3));
          sp*=clamp(1.15-Math.abs(da)*.55,.25,1)*(z.stag>0?.15:1);if(d<1.08)sp=0;
          z.gx=Math.sin(z.yaw)*sp;z.gz=Math.cos(z.yaw)*sp;
          if(d<1.38&&z.cd<=0&&z.stag<=0){z.state='hit';z.st=0;z.did=false}
        }else if(z.state==='hit'){z.gx*=.9;z.gz*=.9;const want=Math.atan2(dx,dz);let da=((want-z.yaw+Math.PI)%6.2832+6.2832)%6.2832-Math.PI;z.yaw+=clamp(da,-dt*5,dt*5);
          if(z.st>.42&&!z.did){z.did=true;if(d<1.65&&z.stag<=0)this.ev.push({k:'bite',z,d})}if(z.st>.95){z.state='walk';z.cd=rnd(.15,.6)}}
        z.vx=lerp(z.vx,z.gx||0,1-Math.exp(-dt*7));z.vz=lerp(z.vz,z.gz||0,1-Math.exp(-dt*7));z.x+=z.vx*dt;z.z+=z.vz*dt;v2.set(z.x,0,z.z);this.w.push(v2,.27);z.x=v2.x;z.z=v2.z;
        z.y=lerp(z.y,this.w.groundY(z.x,z.z),1-Math.exp(-dt*10));z.moan-=dt;if(z.moan<0){z.moan=rnd(3.5,10);if(d<45)this.ev.push({k:'moan',z,d})}
        z.skip=!z.skip;if(d<30||z.skip)this.pose(z,d<30?dt:dt*2);
      }
      z.m.position.set(z.x,z.y+(z.oy||0)-(z.sink||0),z.z);if(!z.dead)z.m.rotation.set(0,z.yaw,0);
      const bl=z.blob;bl.position.set(z.x+(z.bx||0),z.y+.015,z.z+(z.bz||0));const s=z.dead?1.1+z.fall*.7:1.05;bl.scale.set(s,1,s);
    }}
  spring(z,dt){for(let i=0;i<4;i++){z.iv[i]+=(-z.imp[i]*95-z.iv[i]*11)*dt;z.imp[i]+=z.iv[i]*dt}}
  pose(z,dt){
    const b=z.b,sp=Math.hypot(z.vx,z.vz),run=clamp((sp-1.4)/1.8,0,1),amp=lerp(clamp(.20+sp*.17,.02,.42),.78,run)*clamp(sp*2.4,0,1),L=.825;
    z.ph+=dt*sp/(Math.max(.16,Math.sin(Math.max(amp,.12))*L*4))*6.2832;const f=z.ph,t=z.t;this.spring(z,dt);
    const leg=(H,K,A,ph,lim)=>{const s=Math.sin(ph),c=Math.cos(ph),th=-amp*s*(1-lim*.5)-.10-run*.22,kn=.16+run*.28+(lerp(.55,1.45,run)*(1-lim*.6))*Math.pow(Math.max(0,c),1.4)*clamp(sp*2,0,1);H.rotation.set(th,0,lim*.10);K.rotation.set(kn,0,0);A.rotation.set(-(th+kn)*.72+.12*Math.max(0,-c),lim*.5,0);return .415*Math.cos(th)+.41*Math.cos(th+kn)};
    const a=leg(b.lHp,b.lKn,b.lAn,f,0),c=leg(b.rHp,b.rKn,b.rAn,f+Math.PI,z.limp+(z.legs?.5:0));
    z.oy=-(L-Math.max(a,c))*z.grow+.005;
    const sw=Math.sin(f),near=smooth(6,1.6,z.d);z.reach=lerp(z.reach,near,1-Math.exp(-dt*3));const at=z.state==='hit'?Math.sin(clamp(z.st/.95,0,1)*Math.PI):0,lun=z.state==='hit'?smooth(.12,.42,z.st)*smooth(.95,.55,z.st):0;
    b.hips.rotation.set(.04,sw*.10*(1-run*.4),sw*.05+z.limp*.10*Math.max(0,-sw),'YXZ');
    const lean=z.lean+run*.24+lun*.35;
    b.spine.rotation.set(lean*.55+z.imp[0]*.6+Math.sin(t*1.1)*.03,-sw*.10+z.imp[1]*.7+z.tw*.5,z.imp[2]*.5+Math.sin(t*.9)*.05);
    b.chest.rotation.set(lean*.55+z.imp[0]+Math.sin(t*1.7)*.025,-sw*.12+z.imp[1]+z.tw,Math.sin(t*.7+1)*.05-z.limp*.1);
    const jit=Math.max(0,Math.sin(t*2.3)*Math.sin(t*.71)-.55)*1.4;
    b.neck.rotation.set(-lean*.35+z.imp[3]*.8,z.tilt*.3,z.tilt*.5);b.head.rotation.set(-lean*.45-.05+z.imp[3]+lun*-.25+Math.sin(t*13)*jit*.06,Math.sin(t*.53)*.28*(1-near)-z.tilt*.3,z.tilt*.6+Math.sin(t*17)*jit*.09);
    const arm=(S,E,W,sgn,base,ph,ax)=>{const r=clamp(base*.62+z.reach*.85+run*.25,0,1.75)+at*.35,fx=r+Math.sin(ph)*lerp(.16,.42,run)*(1-z.reach*.7)+Math.sin(t*1.3+sgn)*.05,el=lerp(.28,.62,Math.min(1,base))+run*.5+z.reach*.12-lun*.45;
      e1.set(-fx,sgn*-.10*z.reach,sgn*(-A40+.10+z.reach*-.06),'XYZ');S.quaternion.setFromEuler(e1);E.quaternion.setFromAxisAngle(ax,-el);W.rotation.set(.25*(1-z.reach)-.35*z.reach+Math.sin(t*2+sgn)*.08,0,sgn*.12)};
    arm(b.lSh,b.lEl,b.lWr,1,z.armA,f+Math.PI,axL);arm(b.rSh,b.rEl,b.rWr,-1,z.armB,f,axR);
  }
  kill(z,dir,part,power){
    z.dead=.001;z.fall=0;z.fv=0;z.settle=0;const f=Math.sin(z.yaw)*dir.x+Math.cos(z.yaw)*dir.z; // f<0: shot from the front
    z.mode=part==='head'?(Math.random()<.45?'crumple':'back'):f<0?(Math.random()<.62?'back':'crumple'):'front';if(z.run&&Math.random()<.6)z.mode='front';
    z.side=rnd(-.5,.5);z.fv=power*(z.mode==='crumple'?.35:.9);z.from=z.bs.map(o=>o.quaternion.clone());z.oy0=z.oy||0;z.limb=[rnd(.5,1.35),rnd(.5,1.35),rnd(0,1),rnd(0,1),rnd(-.6,.6)];z.slide=clamp(Math.hypot(z.vx,z.vz)*.35,0,1.2);z.dx=z.vx;z.dz=z.vz;
  }
  fallStep(z,dt){ // inverted-pendulum topple with loosening joints
    if(z.settle>1)return;const m=z.mode,lim=m==='front'||m==='crumple'?1.50:1.545;
    z.fv+=(m==='crumple'?(z.dead>.28?8.5:0):7.6)*Math.max(.09,Math.sin(z.fall+.06))*dt*1.25;z.fall+=z.fv*dt;let hit=false;if(z.fall>lim){z.fall=lim;if(z.fv>1.4)hit=true;z.fv*=-.16;if(Math.abs(z.fv)<.12){z.fv=0;z.settle+=dt*1.2}}
    if(hit)this.ev.push({k:'thud',z,d:z.d});
    const u=clamp(z.dead/.42,0,1),k=u*u*(3-2*u),g=z.fall/lim,b=z.b,L=z.limb;
    const kneel=m==='crumple'?smooth(0,.34,z.dead)*(1-g*.55):.12*k;
    const T=(o,i,x,y,w)=>{e1.set(x,y,w,'XYZ');q1.setFromEuler(e1);o.quaternion.copy(z.from[i]).slerp(q1,k)};
    const s=m==='back'?1:-1,flop=Math.sin(Math.min(1,g*1.15)*Math.PI);
    T(b.hips,0,0,z.side*.4*g,0);T(b.spine,1,s*-.10*g+.34*kneel+flop*.16*s,z.side*.3,z.side*.2);T(b.chest,2,s*-.06*g+.30*kneel+flop*.14*s,z.side*.4,z.side*.25*g);T(b.neck,3,.25*flop*s,0,0);T(b.head,4,m==='back'?-.12+.5*flop:-.10-.3*g,L[4]*g*1.3,L[4]*.5);
    const hipx=(q)=>-1.25*kneel-(m==='back'?.22*q*g:-.06*g);
    T(b.lHp,8,hipx(L[2]),.35*g*L[2],.16+.16*g);T(b.rHp,14,hipx(L[3]),-.35*g*L[3],-.12-.2*g*L[3]);T(b.lKn,9,2.2*kneel+.55*L[2]*g*(m==='back'?1:.1),0,0);T(b.rKn,15,2.2*kneel+.7*L[3]*g*(m==='back'?1:.1),0,0);T(b.lAn,10,.5*g,0,0);T(b.rAn,16,.55*g,0,0);
    const lift=(m==='back'?-.45:-1.15)*flop;
    T(b.lSh,5,lift+(m==='back'?.30:-.24)*g,0,-A40+.15+L[0]*g);T(b.rSh,11,lift+(m==='back'?.30:-.24)*g,0,A40-.15-L[1]*g);
    const bk=m==='back'?.25:1;q1.setFromAxisAngle(axL,-.35*(1-g*.6)-.5*flop-.25*g*bk);b.lEl.quaternion.copy(z.from[6]).slerp(q1,k);q1.setFromAxisAngle(axR,-.35*(1-g*.6)-.4*flop-.5*L[1]*g*bk);b.rEl.quaternion.copy(z.from[12]).slerp(q1,k);
    z.m.rotation.set(m==='back'?-z.fall:z.fall,z.yaw,z.side*.12*g,'YXZ');
    const legs=.415*Math.cos(1.25*kneel)+.41*Math.cos(.95*kneel);const drop=(.825-legs)*(1-g);
    z.oy=lerp(z.oy0,-drop,k)*Math.cos(z.fall)+Math.sin(z.fall)*(m==='back'?.105:.125);
    const sl=Math.max(0,1-z.dead*1.4);z.x+=z.dx*sl*dt;z.z+=z.dz*sl*dt;const dd=(m==='back'?-1:1)*Math.sin(z.fall)*.8;z.bx=Math.sin(z.yaw)*dd;z.bz=Math.cos(z.yaw)*dd;
  }
  // nearest body part on the ray
  hit(o,d,max){
    let best=null;const seg=(z,a,b2,r,part)=>{v1.setFromMatrixPosition(a.matrixWorld);if(b2)v2.setFromMatrixPosition(b2.matrixWorld);else v2.copy(v1);
      if(part==='head'){v3.set(0,.085,.02).applyQuaternion(a.getWorldQuaternion(q2));v1.add(v3);v2.copy(v1)}
      // closest approach between ray and segment
      const ux=v2.x-v1.x,uy=v2.y-v1.y,uz=v2.z-v1.z,wx=o.x-v1.x,wy=o.y-v1.y,wz=o.z-v1.z,A=ux*ux+uy*uy+uz*uz,B=ux*d.x+uy*d.y+uz*d.z,D=ux*wx+uy*wy+uz*wz,E=d.x*wx+d.y*wy+d.z*wz,den=A-B*B;
      let s=A<1e-6?0:clamp(den<1e-6?0:(D-B*E)/den,0,1),t=B*s-E;if(t<0||t>max)return;
      const x=o.x+d.x*t-(v1.x+ux*s),y=o.y+d.y*t-(v1.y+uy*s),w=o.z+d.z*t-(v1.z+uz*s),q=x*x+y*y+w*w;if(q<r*r){const tt=t-Math.sqrt(r*r-q);if(!best||tt<best.t||(part==='head'&&best.z===z&&tt<best.t+.12))best={z,t:tt,part}}};
    for(const z of this.list){if(z.dead&&z.dead>1.2)continue;const ex=z.x-o.x,ez=z.z-o.z,al=ex*d.x+ez*d.z,pe=ex*ex+ez*ez-al*al;if(pe>2.6||al<-1)continue;const b=z.b;z.m.updateMatrixWorld(true);
      seg(z,b.head,null,.128,'head');seg(z,b.chest,b.neck,.185,'chest');seg(z,b.hips,b.chest,.17,'gut');seg(z,b.lHp,b.lKn,.095,'leg');seg(z,b.lKn,b.lAn,.075,'leg');seg(z,b.rHp,b.rKn,.095,'leg');seg(z,b.rKn,b.rAn,.075,'leg');seg(z,b.lSh,b.lEl,.065,'arm');seg(z,b.rSh,b.rEl,.065,'arm');seg(z,b.lEl,b.lWr,.055,'arm');seg(z,b.rEl,b.rWr,.055,'arm')}
    return best}
  damage(h,dir,pt){const z=h.z,M={head:4.2,chest:1,gut:.8,leg:.5,arm:.4}[h.part],dmg=30*M;
    z.m.worldToLocal(v1.copy(pt));const H=z.mat.userData.hit.value[z.hits++&3];
    const rest={head:[0,1.66,.05],chest:[0,1.30,.08],gut:[0,1.08,.08],leg:[.1*(v1.x>0?1:-1),.6,.05],arm:[.36*(v1.x>0?1:-1),1.2,0]}[h.part];H.set(h.part==='leg'||h.part==='arm'?rest[0]:clamp(v1.x,-.15,.15),h.part==='head'?1.66:h.part==='chest'?clamp(v1.y,1.18,1.42):rest[1],v1.z<0?-.09:rest[2],h.part==='head'?.10:.13);
    if(z.dead)return false;
    const lx=Math.cos(z.yaw)*dir.x-Math.sin(z.yaw)*dir.z,lz=Math.sin(z.yaw)*dir.x+Math.cos(z.yaw)*dir.z,k=h.part==='head'?1.5:1;
    if(h.part==='head')z.iv[3]+=lz*9;else{z.iv[0]+=lz*4.2*k;z.iv[1]+=(v1.x>0?-1:1)*lz*3.4;z.iv[2]+=-lx*3}
    if(h.part==='leg'){z.legs=1;z.stag=.55}else if(h.part!=='arm')z.stag=Math.max(z.stag,z.run?.12:.26);
    z.hp-=dmg*rnd(.85,1.15);if(z.hp<=0){this.kill(z,dir,h.part,h.part==='head'?1.5:1.1);return true}return false}
}
