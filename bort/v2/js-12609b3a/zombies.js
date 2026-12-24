// The infected: skinned bodies, procedural animation, flow-field navigation, hits and falls.
import * as THREE from 'three';
import{bytes,json,tex,SHF,newSH}from'./world.js';
const A40=.70,c40=Math.cos(A40),s40=Math.sin(A40),rnd=(a,b)=>a+Math.random()*(b-a),clamp=(x,a,b)=>x<a?a:x>b?b:x,lerp=(a,b,t)=>a+(b-a)*t;
const q1=new THREE.Quaternion(),q2=new THREE.Quaternion(),e1=new THREE.Euler(),v1=new THREE.Vector3(),v2=new THREE.Vector3(),v3=new THREE.Vector3();
const axL=new THREE.Vector3(c40,s40,0),axR=new THREE.Vector3(c40,-s40,0);
const UP=new THREE.Vector3(0,1,0),smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
function skinMat(map,nrm,hair,ud){
  const m=new THREE.MeshStandardMaterial({map,normalMap:nrm,roughness:1,metalness:0,envMapIntensity:.8,...(hair?{alphaTest:.42,side:THREE.DoubleSide}:{})});m.userData=ud;
  m.onBeforeCompile=s=>{
    s.uniforms.uTint=m.userData.tint;s.uniforms.uSH=m.userData.sh;s.uniforms.uHit=m.userData.hit;
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vRest;attribute float part;varying float vPart;').replace('#include <begin_vertex>','#include <begin_vertex>\nvRest=position;vPart=part;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform vec3 uTint;uniform vec4 uHit[4];varying vec3 vRest;varying float vPart;float gB;'+SHF).replace('#include <lights_fragment_maps>',`irradiance+=shE(inverseTransformDirection(normal,viewMatrix));\n#ifdef USE_ENVMAP\nradiance+=getIBLRadiance(geometryViewDir,geometryNormal,max(material.roughness,.45))*.08;\n#endif`)
     .replace('#include <map_fragment>',`#include <map_fragment>
       diffuseColor.rgb*=mix(vec3(uTint.x*.35+.65),uTint,vPart);
       gB=0.;for(int i=0;i<4;i++){if(uHit[i].w>0.){vec3 d=vRest-uHit[i].xyz;d.y*=d.y<0.?.45:1.2;float k=length(d);gB=max(gB,smoothstep(uHit[i].w,uHit[i].w*.25,k+sin(vRest.x*90.+vRest.y*70.)*.006));}}
       diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.085,.004,.003),gB*.92);`)
     .replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(texture2D(normalMap,vNormalMapUv).b,.22,gB*.8);')
     .replace('#include <normal_fragment_maps>','vec3 mapN;mapN.xy=(texture2D(normalMap,vNormalMapUv).xy*2.-1.)*1.25;mapN.z=sqrt(max(.05,1.-dot(mapN.xy,mapN.xy)));normal=normalize(tbn*mapN);');
  };m.customProgramCacheKey=()=>'zomb'+(hair?1:0);return m;
}
export class Horde{
  constructor(scene,world,r,q){this.scene=scene;this.w=world;this.r=r;this.q=q;this.list=[];this.pool=[];this.stat=[];this.geo=[];this.mat=[];this.ev=[];
    this.R=64;this.N=this.R*4;this.flow=new Int32Array(this.N*this.N);this.queue=new Int32Array(this.N*this.N);this.fx=0;this.fz=0;this.ft=0}
  async load(prog,kinds){this.env=this.w.env.S;
    const meta=await json('data/zombies.json');this.meta=meta.v;
    await Promise.all(kinds.map(async k=>{const h=meta.v[k],o={max:Math.min(1024,this.q.tex),wrap:false,flip:false},[b,m,n]=await Promise.all([bytes(`data/z${k}.zb`,prog),tex(this.r,`tex/z${k}.webp`,o,prog),tex(this.r,`tex/z${k}n.webp`,{...o,srgb:false},prog)]);
      const g=new THREE.BufferGeometry(),A=(T,x,n,z)=>new THREE.BufferAttribute(new T(b,h[x][0],h[x][1]),n,z);
      g.setAttribute('position',A(Float32Array,'p',3));g.setAttribute('uv',A(Float32Array,'u',2));g.setIndex(A(Uint16Array,'x',1));g.setAttribute('skinIndex',A(Uint8Array,'j',4));g.setAttribute('skinWeight',A(Uint8Array,'w',4,true));
      const ib=new THREE.InterleavedBuffer(new Int8Array(b,h.n[0],h.n[1]),4);g.setAttribute('normal',new THREE.InterleavedBufferAttribute(ib,3,0,true));g.setAttribute('part',new THREE.InterleavedBufferAttribute(ib,1,3,true));g.clearGroups();g.addGroup(0,h.hair[0],0);if(h.hair[1])g.addGroup(h.hair[0],h.hair[1],1);this.geo[k]=g;this.mat[k]=[m,n]}));
    const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),gr=x.createRadialGradient(32,32,2,32,32,31);gr.addColorStop(0,'rgba(0,0,0,.72)');gr.addColorStop(.45,'rgba(0,0,0,.4)');gr.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=gr;x.fillRect(0,0,64,64);
    this.blobM=new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-6,polygonOffsetUnits:-6,fog:true});this.blobG=new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2);
  }
  make(kind){
    const M=this.meta[kind],BO=M.bones,bs=BO.map(b=>{const o=new THREE.Bone();o.name=b[0];return o});
    BO.forEach((b,i)=>{const p=b[1];if(p>=0){bs[p].add(bs[i]);bs[i].position.set(b[2]-BO[p][2],b[3]-BO[p][3],b[4]-BO[p][4])}else bs[i].position.set(b[2],b[3],b[4])});
    const ud={sh:newSH(),tint:{value:new THREE.Vector3(1,1,1)},hit:{value:[0,1,2,3].map(()=>new THREE.Vector4())}},mat=skinMat(...this.mat[kind],false,ud),mh=M.hair[1]?skinMat(...this.mat[kind],true,ud):null;mat.envMap=this.env||null;if(mh)mh.envMap=mat.envMap;
    const m=new THREE.SkinnedMesh(this.geo[kind],mh?[mat,mh]:[mat]);m.add(bs[0]);bs[0].updateMatrixWorld(true);m.bind(new THREE.Skeleton(bs),new THREE.Matrix4());m.frustumCulled=false;m.castShadow=true;m.receiveShadow=true;
    const blob=new THREE.Mesh(this.blobG,this.blobM);blob.renderOrder=20;this.scene.add(m,blob);const b={};bs.forEach(o=>b[o.name]=o);
    return{kind,m,b,bs,blob,mat,hy:M.head,live:false};
  }
  spawn(x,z,o={}){
    let kind=o.kind??0,i=this.pool.findIndex(p=>p.kind===kind),b=i>=0?this.pool.splice(i,1)[0]:this.make(kind);
    const run=o.run??false;
    Object.assign(b,{live:true,x,z,y:o.y??this.w.groundY(x,z,o.y??0),yaw:rnd(0,6.28),hp:o.hp??100,run,spd:o.spd??(run?rnd(3.1,4.1):rnd(.85,1.35)),ph:rnd(0,6),t:rnd(0,50),state:o.state||'walk',st:0,on:o.on||null,vx:0,vz:0,
      lean:rnd(.10,.34),tilt:rnd(-.35,.35),limp:rnd(.0,.45),armA:rnd(.2,1.3),armB:rnd(.1,1.5),tw:rnd(-.2,.2),imp:[0,0,0,0],iv:[0,0,0,0],stag:0,reach:0,cd:0,lure:null,lh:0,hop:0,lp:0,back:0,bs2:0,path:null,pi:0,pk:undefined,end:null,onHop:null,tag:null,see:0,sx:undefined,sz:undefined,sc:0,dv:null,nudge:0,slope:0,dead:0,fall:0,grow:rnd(.95,1.04),hits:0,moan:rnd(1,6),legs:0});
    const t=rnd(.62,1.1);b.mat.userData.tint.value.set(t*rnd(.86,1.12),t*rnd(.9,1.06),t*rnd(.86,1.12));b.mat.userData.hit.value.forEach(h=>h.set(0,0,0,0));
    b.yaw=o.yaw??b.yaw;b.gx=b.gz=0;b.oy=0;b.sink=0;b.bx=b.bz=0;this.w.light(b.mat.userData.sh,x,b.y+1.1,z);b.m.visible=b.blob.visible=true;b.m.scale.setScalar(b.grow);b.m.rotation.set(0,b.yaw,0,'YXZ');this.list.push(b);return b;
  }
  free(b){b.live=false;b.m.visible=b.blob.visible=false;this.list.splice(this.list.indexOf(b),1);this.pool.push(b)}
  clear(){while(this.list.length)this.free(this.list[0]);for(const b of this.stat){b.m.visible=b.blob.visible=false;b.m.matrixAutoUpdate=true;this.pool.push(b)}this.stat=[]}
  // a body that only lies or sits there: o {kind,x,y,z,yaw,pose:'sit'|'back'|'front'|'side',tint}
  corpse(o){const z=this.spawn(o.x,o.z,{kind:o.kind,y:o.y,yaw:o.yaw});this.list.pop();this.stat.push(z);if(o.tint)z.mat.userData.tint.value.set(...o.tint);const b=z.b,R=(n,x=0,y=0,w=0)=>b[n].rotation.set(x,y,w,'XYZ'),hy=b.hips.position.y,s=o.seed??(o.x*7+o.z*3),v=k=>Math.sin(s*12.9+k*78.2)*.5+.5;for(const q of z.bs)q.rotation.set(0,0,0);
    if(o.pose==='sit'){R('hips',-.16);R('spine',.10,.04,.05);R('chest',.16,0,.06);R('neck',.32,.1,.10);R('head',.42,.18,.20);R('jaw',.22);R('lHp',-1.36,.22,.06);R('rHp',-1.30,-.34,-.08);R('lKn',.10,0,0);R('rKn',.34,0,0);R('lAn',.40,.2,0);R('rAn',.30,-.3,0);R('lSh',.10,.1,-A40+.20);R('rSh',-.06,-.1,A40-.30);b.lEl.quaternion.setFromAxisAngle(axL,-.55);b.rEl.quaternion.setFromAxisAngle(axR,-.32);z.m.position.set(o.x,o.y-(hy-.105)*z.grow,o.z);z.m.rotation.set(0,o.yaw,0)}
    else{const f=o.pose==='front';R('spine',f?-.10:.06,v(1)*.4-.2,v(2)*.3-.15);R('chest',f?-.08:.05,v(3)*.4-.2,0);R('neck',f?-.25:-.05,0,0);R('head',f?-.15:-.05,v(4)*1.6-.8,v(5)*.6-.3);R('jaw',.2);R('lHp',-.25*v(6),.3,.12+.2*v(7));R('rHp',-.25*v(8),-.3,-.10-.2*v(9));R('lKn',(f?.15:.75)*v(6),0,0);R('rKn',(f?.15:.75)*v(8),0,0);R('lAn',.5,0,0);R('rAn',.5,0,0);R('lSh',f?-.2:.28,0,-A40+.2+v(10)*1.6);R('rSh',f?-.2:.28,0,A40-.2-v(11)*1.4);b.lEl.quaternion.setFromAxisAngle(axL,-.3-.6*v(12));b.rEl.quaternion.setFromAxisAngle(axR,-.3-.6*v(13));z.m.position.set(o.x+(f?-1:1)*Math.sin(o.yaw)*.9,o.y+(f?.125:.11),o.z+(f?-1:1)*Math.cos(o.yaw)*.9);z.m.rotation.set((f?1:-1)*Math.PI/2,o.yaw,0,'YXZ')}
    z.blob.position.set(o.x+Math.sin(o.yaw)*(o.pose==='sit'?.4:0),o.y+.012,o.z+Math.cos(o.yaw)*(o.pose==='sit'?.4:0));z.blob.scale.set(1.7,1,1.7);z.blob.visible=true;z.m.updateMatrixWorld(true);return z}
  // how far a falling body can go before a wall
  free1(z,dx,dz){for(let s=.35;s<1.8;s+=.15)for(const w of[-.2,.2]){const x=z.x+dx*s-dz*w,q=z.z+dz*s+dx*w;if(this.w.solidAt(x,q,z.y+.35,1))return s-.1}return 1.85}
  // a bang: everyone near who is not already on the player goes to look
  noise(x,z,r){for(const q of this.list){if(q.dead||q.state==='path')continue;const d=Math.hypot(q.x-x,q.z-z);if(d<r&&!(q.d<2.6&&q.state!=='idle')){q.lure={x:x+rnd(-.9,.9),z:z+rnd(-.9,.9),t:rnd(17,21)};q.state='walk';this.ev.push({k:'moan',z:q,d:q.d})}}}
  alive(){let n=0;for(const z of this.list)if(!z.dead)n++;return n}
  // the stairwell as one line from the yard door to the third floor; walkers follow it when they cannot see the player
  s2p(s){const L=this.line,k=Math.max(0,Math.min(L.length-1.001,s)),i=k|0,f=k-i;return[L[i][0]+(L[i+1][0]-L[i][0])*f,L[i][1]+(L[i+1][1]-L[i][1])*f,L[i][2]+(L[i+1][2]-L[i][2])*f]}
  near(x,y,z){const L=this.line;let b=1e9,r=0;for(let i=0;i<L.length-1;i++)for(let k=0;k<8;k++){const f=k/8,a=L[i],c=L[i+1],d=(a[0]+(c[0]-a[0])*f-x)**2+((a[1]+(c[1]-a[1])*f-y)*2.5)**2+(a[2]+(c[2]-a[2])*f-z)**2;if(d<b){b=d;r=i+f}}return r}
  update(dt,p,now){
    for(let n=this.list.length-1;n>=0;n--){const z=this.list[n];z.t+=dt;z.st+=dt;const dx=p.x-z.x,dz=p.z-z.z,dy=p.gy-z.y,d=Math.hypot(dx,dz,dy*2);z.d=d;
      if(z.dead){z.dead+=dt;this.fallStep(z,dt)}
      else if(z.state==='idle'){z.vx=z.vz=0;this.pose(z,dt);z.head=0;if(z.on?.(z,d)){z.state='walk';this.ev.push({k:'moan',z,d,loud:1})}else if((z.moan-=dt)<0){z.moan=rnd(3,6);this.ev.push({k:'moan',z,d})}}
      else if(z.state==='path')this.follow(z,dt);
      else{
        z.cd-=dt;z.stag=Math.max(0,z.stag-dt);let sp=z.spd*(z.legs?.45:1);
        const turn=(want,k)=>{let da=((want-z.yaw+Math.PI)%6.2832+6.2832)%6.2832-Math.PI;z.yaw+=clamp(da,-dt*k,dt*k);return da};
        if(z.state==='leap'){const u=z.st;if(u<.20){z.gx=z.gz=0;turn(Math.atan2(dx,dz),14);z.lp=u/.2;z.lv=null}else if(u<.66){z.lv??=[dx/d,dz/d];const w=(u-.2)/.46;z.gx=z.lv[0]*7.6;z.gz=z.lv[1]*7.6;z.vx=z.gx;z.vz=z.gz;z.hop=Math.sin(w*Math.PI)*.5;z.lp=1;if(!z.did&&d<1.02){z.did=true;this.ev.push({k:'bite',z,d});z.st=.66}}else{z.hop=0;z.lp=Math.max(0,1-(u-.66)/.5);z.gx*=.8;z.gz*=.8;if(u>1.15){z.state='walk';z.cd=rnd(.9,1.6);z.back=rnd(.4,.9);z.bs2=rnd(-1.1,1.1)}}}
        if(z.state==='walk'){
          const L=z.lure;if(L){L.t-=dt;const lx=L.x-z.x,lz=L.z-z.z,ld=Math.hypot(lx,lz);if(d<1.5||z.hits>(z.lh??0))z.lure=null;else if(L.t<0){z.lure=null;if(d>6||!z.on)z.state='idle'}else if(ld<.7){sp=0;v1.set(Math.sin(z.yaw+Math.sin(z.t*.8)*.02),0,Math.cos(z.yaw+Math.sin(z.t*.8)*.02))}else if(this.w.clearLine(z.x,z.y,z.z,L.x,z.y,L.z)||!this.nav?.dir('lure',z.x,z.z,v1))v1.set(lx,0,lz).normalize();z.lh=z.hits}
          if(z.lure);else if(Math.abs(dy)<1.5&&d<9&&this.w.clearLine(z.x,z.y,z.z,p.x,p.gy,p.z)){v1.set(dx,0,dz).normalize();
            if(z.run){z.see=1;if(d>3.1&&d<11){const a=Math.sin(z.t*1.9+z.ph)*.75;v1.applyAxisAngle(UP,a)}if(d<3.5&&d>1.25&&z.cd<=0&&z.stag<=0){z.state='leap';z.st=0;z.did=false;this.ev.push({k:'scream',z,d})}if(z.back>0){z.back-=dt;v1.set(-dx,0,-dz).normalize().applyAxisAngle(UP,z.bs2)}}}
          else if(this.nav){if(!this.nav.dir('p',z.x,z.z,v1))v1.set(dx,0,dz).normalize()}
          else{const a=this.near(z.x,z.y,z.z),b=this.near(p.x,p.gy,p.z),q=this.s2p(a+Math.sign(b-a)*.55);v1.set(q[0]-z.x,0,q[2]-z.z);if(v1.lengthSq()<1e-4)v1.set(dx,0,dz);v1.normalize()}
          for(const o of this.list)if(o!==z&&!o.dead&&Math.abs(o.y-z.y)<1){const ax=z.x-o.x,az=z.z-o.z,l=Math.hypot(ax,az);if(l<.6&&l>1e-3){const k=(.6-l)*1.4;v1.x+=ax/l*k;v1.z+=az/l*k}}
          // caught on something: step aside for a moment
          if((z.sc=(z.sc||0)-dt)<0){z.sc=.9;if(sp>.3&&d>1.5&&!(z.lure&&Math.hypot(z.lure.x-z.x,z.lure.z-z.z)<.9)&&Math.hypot(z.x-(z.sx??1e9),z.z-(z.sz??1e9))<.22)z.dv=[rnd(.9,1.9)*(Math.random()<.5?-1:1),.8];z.sx=z.x;z.sz=z.z}if(z.dv){v1.applyAxisAngle(UP,z.dv[0]);if((z.dv[1]-=dt)<0)z.dv=null}
          const da=turn(Math.atan2(v1.x,v1.z),z.run?7:4);sp*=clamp(1.15-Math.abs(da)*.55,.25,1)*(z.stag>0?.12:1);if(!z.lure&&d<.95&&!(z.back>0))sp=0;
          z.gx=Math.sin(z.yaw)*sp;z.gz=Math.cos(z.yaw)*sp;if(!z.lure&&d<1.3&&z.cd<=0&&z.stag<=0){z.state='hit';z.st=0;z.did=false;this.ev.push({k:'swipe',z,d})}
        }else if(z.state==='hit'){z.gx*=.9;z.gz*=.9;turn(Math.atan2(dx,dz),5);if(z.st>.46&&!z.did){z.did=true;if(d<1.55&&z.stag<=0)this.ev.push({k:'bite',z,d})}if(z.st>1){z.state='walk';z.cd=rnd(.3,.8)}}
        z.vx=lerp(z.vx,z.gx||0,1-Math.exp(-dt*7));z.vz=lerp(z.vz,z.gz||0,1-Math.exp(-dt*7));z.x+=z.vx*dt;z.z+=z.vz*dt;v2.set(z.x,0,z.z);this.w.push(v2,.26,z.y);z.x=v2.x;z.z=v2.z;
        const g=this.w.groundY(z.x,z.z,z.y);z.y+=clamp(g-z.y,-dt*3.2,dt*3.2);z.moan-=dt;if(z.moan<0){z.moan=rnd(3.5,9);this.ev.push({k:'moan',z,d})}this.pose(z,dt)}
      if(d<16&&(z.lt=(z.lt||0)-dt)<0){z.lt=.12;this.w.light(z.mat.userData.sh,z.x,z.y+1.1,z.z,.35)}
      z.m.position.set(z.x,z.y+(z.oy||0)+(z.dead?0:z.hop||0),z.z);if(!z.dead)z.m.rotation.set(0,z.yaw,0);
      const bl=z.blob;bl.position.set(z.x+(z.bx||0),z.y+.015,z.z+(z.bz||0));const s=z.dead?1.1+z.fall*.7:1.05;bl.scale.set(s,1,s)}}
  // scripted run: points [x, north, height, hop height]
  follow(z,dt){const a=z.path[z.pi],b=z.path[z.pi+1];if(!b){z.path=null;z.hop=0;if(z.end==='gone'){this.free(z);return}z.state='walk';z.cd=.5;return}
    const dx=b[0]-a[0],dz=-(b[1]-a[1]),l=Math.hypot(dx,dz);if(z.pk===undefined){z.pk=0;if(b[3])z.onHop?.()}const v=b[3]?5.6:z.pv||5;z.pk+=dt*v/l;const u=Math.min(1,z.pk);z.x=a[0]+dx*u;z.z=-a[1]+dz*u;z.y=a[2]+(b[2]-a[2])*(b[3]?u*u:u);z.hop=b[3]?Math.sin(u*Math.PI)*b[3]:0;z.lp=b[3]?1:Math.max(0,(z.lp||0)-dt*4);z.vx=dx/l*v;z.vz=dz/l*v;const w=Math.atan2(dx,dz);z.yaw+=clamp(((w-z.yaw+Math.PI)%6.2832+6.2832)%6.2832-Math.PI,-dt*12,dt*12);z.st=0;this.pose(z,dt);if(u>=1){z.pi++;z.pk=undefined}}
  spring(z,dt){for(let i=0;i<4;i++){z.iv[i]+=(-z.imp[i]*95-z.iv[i]*11)*dt;z.imp[i]+=z.iv[i]*dt}}
  pose(z,dt){
    const b=z.b,sp=Math.hypot(z.vx,z.vz),run=clamp((sp-1.4)/1.8,0,1),amp=lerp(clamp(.20+sp*.17,.02,.42),.78,run)*clamp(sp*2.4,0,1),L=.825;
    z.ph+=dt*sp/(Math.max(.16,Math.sin(Math.max(amp,.12))*L*4))*6.2832;const f=z.ph,t=z.t;{const n=Math.floor(f/Math.PI);if(n!==z.fn&&sp>.3){z.fn=n;if(z.d<14)this.ev.push({k:'step',z,d:z.d,g:.35+run*.6})}}this.spring(z,dt);
    const leg=(H,K,A,ph,lim)=>{const s=Math.sin(ph),c=Math.cos(ph),th=-amp*s*(1-lim*.5)-.10-run*.22,kn=.16+run*.28+(lerp(.55,1.45,run)*(1-lim*.6))*Math.pow(Math.max(0,c),1.4)*clamp(sp*2,0,1);H.rotation.set(th,0,lim*.10);K.rotation.set(kn,0,0);A.rotation.set(-(th+kn)*.72+.12*Math.max(0,-c),lim*.5,0);return .415*Math.cos(th)+.41*Math.cos(th+kn)};
    const a=leg(b.lHp,b.lKn,b.lAn,f,0),c=leg(b.rHp,b.rKn,b.rAn,f+Math.PI,z.limp+(z.legs?.5:0));
    z.oy=-(L-Math.max(a,c))*z.grow+.005;
    const sw=Math.sin(f),near=smooth(6,1.6,z.d);z.reach=lerp(z.reach,near,1-Math.exp(-dt*3));const at=z.state==='hit'?Math.sin(clamp(z.st/.95,0,1)*Math.PI):0,lun=z.state==='hit'?smooth(.12,.42,z.st)*smooth(.95,.55,z.st):0;
    b.hips.rotation.set(.04,sw*.10*(1-run*.4),sw*.05+z.limp*.10*Math.max(0,-sw),'YXZ');
    const lean=z.lean+run*.24+lun*.35;
    b.spine.rotation.set(lean*.55+z.imp[0]*.6+Math.sin(t*1.1)*.03,-sw*.10+z.imp[1]*.7+z.tw*.5,z.imp[2]*.5+Math.sin(t*.9)*.05);
    b.chest.rotation.set(lean*.55+z.imp[0]+Math.sin(t*1.7)*.025,-sw*.12+z.imp[1]+z.tw,Math.sin(t*.7+1)*.05-z.limp*.1);
    const jit=Math.max(0,Math.sin(t*2.3)*Math.sin(t*.71)-.55)*1.4;
    b.neck.rotation.set(-lean*.35+z.imp[3]*.8,z.tilt*.3,z.tilt*.5);b.jaw.rotation.x=.10+.10*Math.sin(t*1.9)+near*.16+.42*at+.5*Math.max(0,1-Math.abs(z.st2||9)*1.2);b.head.rotation.set(-lean*.45-.05+z.imp[3]+lun*-.25+Math.sin(t*13)*jit*.06,Math.sin(t*.53)*.28*(1-near)-z.tilt*.3,z.tilt*.6+Math.sin(t*17)*jit*.09);
    const arm=(S,E,W,sgn,base,ph,ax)=>{const r=clamp(base*.62+z.reach*.85+run*.25,0,1.75)+at*.35,fx=r+Math.sin(ph)*lerp(.16,.42,run)*(1-z.reach*.7)+Math.sin(t*1.3+sgn)*.05,el=lerp(.28,.62,Math.min(1,base))+run*.5+z.reach*.12-lun*.45;
      e1.set(-fx,sgn*-.10*z.reach,sgn*(-A40+.10+z.reach*-.06),'XYZ');S.quaternion.setFromEuler(e1);E.quaternion.setFromAxisAngle(ax,-el);W.rotation.set(.25*(1-z.reach)-.35*z.reach+Math.sin(t*2+sgn)*.08,0,sgn*.12)};
    if(z.lp>0){const k=z.lp;z.reach=Math.max(z.reach,k);b.spine.rotation.x+=.35*k;b.chest.rotation.x+=.2*k;b.head.rotation.x-=.45*k;b.lHp.rotation.x+=(-.9-b.lHp.rotation.x)*k*.8;b.lKn.rotation.x+=(1.3-b.lKn.rotation.x)*k*.8;b.rHp.rotation.x+=(.35-b.rHp.rotation.x)*k*.8;b.rKn.rotation.x+=(.6-b.rKn.rotation.x)*k*.8;b.jaw.rotation.x=.55*k}
    arm(b.lSh,b.lEl,b.lWr,1,z.armA,f+Math.PI,axL);arm(b.rSh,b.rEl,b.rWr,-1,z.armB,f,axR);
  }
  kill(z,dir,part,power){
    z.hop=0;z.lp=0;if(z.state==='path')z.y=this.w.groundY(z.x,z.z,z.y);z.state='walk';    z.dead=.001;z.fall=0;z.fv=0;z.settle=0;const f=Math.sin(z.yaw)*dir.x+Math.cos(z.yaw)*dir.z; // f<0: shot from the front
    z.mode=part==='head'?(Math.random()<.45?'crumple':'back'):f<0?(Math.random()<.62?'back':'crumple'):'front';if(z.run&&Math.random()<.6)z.mode='front';
    const fx=Math.sin(z.yaw),fz=Math.cos(z.yaw),bf=this.free1(z,-fx,-fz),ff=this.free1(z,fx,fz);if(z.mode==='back'&&bf<1.7&&ff>bf+.2)z.mode=ff>1.6?'front':'crumple';else if(z.mode!=='back'&&ff<1.7&&bf>ff+.2)z.mode='back';
    {const d=z.mode==='back'?-1:1,q=d<0?bf:ff;z.nudge=Math.max(0,1.72-q);z.nx=-d*fx;z.nz=-d*fz;const g=this.w.groundY(z.x+d*fx*1.5,z.z+d*fz*1.5,z.y);z.slope=Math.abs(g-z.y)<1.4?Math.atan2(g-z.y,1.5):0}
    z.side=rnd(-.5,.5);z.fv=power*(z.mode==='crumple'?.35:.9);z.from=z.bs.map(o=>o.quaternion.clone());z.oy0=z.oy||0;z.limb=[rnd(.5,1.35),rnd(.5,1.35),rnd(0,1),rnd(0,1),rnd(-.6,.6)];z.slide=clamp(Math.hypot(z.vx,z.vz)*.35,0,1.2);z.dx=z.vx;z.dz=z.vz;
  }
  fallStep(z,dt){ // inverted-pendulum topple with loosening joints
    if(z.settle>1)return;const m=z.mode,lim=(m==='front'||m==='crumple'?1.50:1.545)-(z.slope||0);if(z.nudge>0){const k=Math.min(z.nudge,dt*1.9);z.nudge-=k;v2.set(z.x+z.nx*k,0,z.z+z.nz*k);this.w.push(v2,.2,z.y);z.x=v2.x;z.z=v2.z}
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
  damage(h,dir,pt){const z=h.z,M={head:4.2,chest:1,gut:.8,leg:.5,arm:.4}[h.part],dmg=(h.dmg||30)*M;
    z.m.worldToLocal(v1.copy(pt));const H=z.mat.userData.hit.value[z.hits++&3];
    const rest={head:[0,z.hy,.05],chest:[0,1.30,.08],gut:[0,1.08,.08],leg:[.1*(v1.x>0?1:-1),.6,.05],arm:[.36*(v1.x>0?1:-1),1.2,0]}[h.part];H.set(h.part==='leg'||h.part==='arm'?rest[0]:clamp(v1.x,-.15,.15),h.part==='head'?z.hy:h.part==='chest'?clamp(v1.y,1.18,1.42):rest[1],v1.z<0?-.09:rest[2],h.part==='head'?.10:.13);
    if(z.dead)return false;
    const lx=Math.cos(z.yaw)*dir.x-Math.sin(z.yaw)*dir.z,lz=Math.sin(z.yaw)*dir.x+Math.cos(z.yaw)*dir.z,k=h.part==='head'?1.5:1;
    if(h.part==='head')z.iv[3]+=lz*9;else{z.iv[0]+=lz*4.2*k;z.iv[1]+=(v1.x>0?-1:1)*lz*3.4;z.iv[2]+=-lx*3}
    if(h.part==='leg'){z.legs=1;z.stag=.55}else if(h.part!=='arm')z.stag=Math.max(z.stag,z.run?.12:.26);
    z.hp-=dmg*rnd(.85,1.15);if(z.hp<=0){this.kill(z,dir,h.part,h.part==='head'?1.5:1.1);return true}return false}
}
