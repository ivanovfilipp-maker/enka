// The infected: skinned bodies moved by motion capture (moves.js), flow-field navigation, hits and falls.
import {damageView,repair,wound,flight,HEAD,LEFT_ARM,RIGHT_ARM,LEFT_LEG,RIGHT_LEG} from './impact.js';
import * as THREE from 'three';
import{bytes,json,tex,SHF,newSH}from'./world.js';
import{Clips,BN,MASK,mix,leg,ankle,gaze,grasp,Rag}from'./moves.js';
const qa=new Float32Array(68),qb=new Float32Array(68),ra=[0,0,0],rb=[0,0,0],rc=[0,0,0];
// who walks how: recordings picked by body and by the speed asked for
const GAIT={0:['zomb','limp','clumsy','stumble'],1:['limp','drag','hobble'],2:['clumsy','zomb','stumble','hunch'],3:['hobble','hunch','drag'],4:['spastic'],5:['drag','limp','hunch','stumble']},IDLE=['idleA','idleB','idleC'];
const A40=.70,c40=Math.cos(A40),s40=Math.sin(A40),rnd=(a,b)=>a+Math.random()*(b-a),clamp=(x,a,b)=>x<a?a:x>b?b:x,lerp=(a,b,t)=>a+(b-a)*t;
const q1=new THREE.Quaternion(),q2=new THREE.Quaternion(),e1=new THREE.Euler(),v1=new THREE.Vector3(),v2=new THREE.Vector3(),v3=new THREE.Vector3();
const axL=new THREE.Vector3(c40,s40,0),axR=new THREE.Vector3(c40,-s40,0);
const TINT={ls:[.62,.66,.70],sc:[1.25,1.2,1.15],br:[.30,.29,.27]};
const UP=new THREE.Vector3(0,1,0),smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
function listen(z,p){
  if(!z.lure||z.lure.ox!=null)z.lure={};
  const L=z.lure;
  L.x=p.x;L.z=p.z;L.t=5;z.lh=z.hits
}
// Direct pursuit and leaping must respect the same fire as the shared flow field.
function crossesFire(fires,z,target){
  const dx=target.x-z.x,dz=target.z-z.z,len=dx*dx+dz*dz||1;
  for(const f of fires){
    if(Math.abs(z.y-f.y)>=2.2)continue;
    const x=f.x-z.x,y=f.z-z.z,t=clamp((x*dx+y*dz)/len,0,1);
    if((x-t*dx)**2+(y-t*dz)**2<2.65**2)return true
  }
  return false
}
function skinMat(map,nrm,hair,ud){
  const m=new THREE.MeshStandardMaterial({map,normalMap:nrm,roughness:1,metalness:0,envMapIntensity:.8,...(hair?{alphaTest:.42,side:THREE.DoubleSide}:{})});m.userData=ud;
  m.onBeforeCompile=s=>{
    s.uniforms.uTint=m.userData.tint;s.uniforms.uSH=m.userData.sh;s.uniforms.uHit=m.userData.hit;
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vRest;attribute float part;varying float vPart;').replace('#include <begin_vertex>','#include <begin_vertex>\nvRest=position;vPart=part;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform vec3 uTint;uniform vec4 uHit[4];varying vec3 vRest;varying float vPart;float gB;'+SHF).replace('#include <lights_fragment_maps>',`irradiance+=shE(inverseTransformDirection(normal,viewMatrix));\n#ifdef USE_ENVMAP\nradiance+=getIBLRadiance(geometryViewDir,geometryNormal,max(material.roughness,.45))*.08;\n#endif`)
     .replace('#include <map_fragment>',`#include <map_fragment>
       float face=clamp((vRest.y-1.46)*1.4,0.,.16)*clamp(vRest.z*19.,0.,1.);
       diffuseColor.rgb*=mix(vec3(uTint.x*.35+.65+face),uTint,vPart);
       gB=max(0.,-vPart);for(int i=0;i<4;i++){if(uHit[i].w>0.){vec3 d=vRest-uHit[i].xyz;d.y*=d.y<0.?.45:1.2;float k=length(d);gB=max(gB,1.-smoothstep(uHit[i].w*.25,uHit[i].w,k+sin(vRest.x*90.+vRest.y*70.)*.006));}}
       diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.085,.004,.003),gB*.92);`)
     .replace('#include <roughnessmap_fragment>','vec3 skinMap=texture2D(normalMap,vNormalMapUv).rgb;float roughnessFactor=mix(skinMap.b,.22,gB*.8);')
     .replace('#include <normal_fragment_maps>','vec3 mapN;mapN.xy=(skinMap.xy*2.-1.)*1.25;mapN.z=sqrt(max(.05,1.-dot(mapN.xy,mapN.xy)));normal=normalize(tbn*mapN);');
  };m.customProgramCacheKey=()=>'zomb'+(hair?1:0);return m;
}
export class Horde{
  constructor(scene,world,r,q){this.scene=scene;this.w=world;this.r=r;this.q=q;this.list=[];this.pool=[];this.stat=[];this.geo=[];this.views=[];this.mat=[];this.ev=[];
    this.R=64;this.N=this.R*4;this.flow=new Int32Array(this.N*this.N);this.queue=new Int32Array(this.N*this.N);this.fx=0;this.fz=0;this.ft=0}
  async load(prog,kinds){this.env=this.w.envAny;await Clips.load(prog);
    const meta=await json('data/zombies.json');this.meta=meta.v;
    await Promise.all(kinds.map(async k=>{const h=meta.v[k],o={max:Math.min(1024,this.q.tex),wrap:false,flip:false},[b,m,n]=await Promise.all([bytes(`data/z${k}.zb`,prog),tex(this.r,`tex/z${k}.webp`,o,prog),tex(this.r,`tex/z${k}n.webp`,{...o,srgb:false},prog)]);
      const g=new THREE.BufferGeometry(),A=(T,x,n,z)=>new THREE.BufferAttribute(new T(b,h[x][0],h[x][1]),n,z);
      g.setAttribute('position',A(Float32Array,'p',3));g.setAttribute('uv',A(Float32Array,'u',2));g.setIndex(A(Uint16Array,'x',1));g.setAttribute('skinIndex',A(Uint8Array,'j',4));g.setAttribute('skinWeight',A(Uint8Array,'w',4,true));
      const ib=new THREE.InterleavedBuffer(new Int8Array(b,h.n[0],h.n[1]),4);g.setAttribute('normal',new THREE.InterleavedBufferAttribute(ib,3,0,true));g.setAttribute('part',new THREE.InterleavedBufferAttribute(ib,1,3,true));g.clearGroups();g.addGroup(0,h.hair[0],0);if(h.hair[1])g.addGroup(h.hair[0],h.hair[1],1);this.views[k]=damageView(g,h);this.geo[k]=g;this.mat[k]=[m,n]}));
    const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),gr=x.createRadialGradient(32,32,2,32,32,31);gr.addColorStop(0,'rgba(0,0,0,.72)');gr.addColorStop(.45,'rgba(0,0,0,.4)');gr.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=gr;x.fillRect(0,0,64,64);
    this.blobM=new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-6,polygonOffsetUnits:-6,fog:true});this.blobG=new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2);
  }
  make(kind){
    const M=this.meta[kind],BO=M.bones,bs=BO.map(b=>{const o=new THREE.Bone();o.name=b[0];return o});
    BO.forEach((b,i)=>{const p=b[1];if(p>=0){bs[p].add(bs[i]);bs[i].position.set(b[2]-BO[p][2],b[3]-BO[p][3],b[4]-BO[p][4])}else bs[i].position.set(b[2],b[3],b[4])});
    const ud={sh:newSH(),tint:{value:new THREE.Vector3(1,1,1)},hit:{value:[0,1,2,3].map(()=>new THREE.Vector4())}},mat=skinMat(...this.mat[kind],false,ud),mh=M.hair[1]?skinMat(...this.mat[kind],true,ud):null;mat.envMap=this.env||null;if(mh)mh.envMap=mat.envMap;
    const m=new THREE.SkinnedMesh(this.geo[kind],mh?[mat,mh]:[mat]);m.add(bs[0]);bs[0].updateMatrixWorld(true);m.bind(new THREE.Skeleton(bs),new THREE.Matrix4());
      // A conservative local bound follows the pelvis through all clips and falls.
    // It also works in the shadow pass, without CPU skinning every vertex.
    m.boundingSphere=new THREE.Sphere(bs[0].position,2.1);m.castShadow=true;m.receiveShadow=true;
    const blob=new THREE.Mesh(this.blobG,this.blobM);blob.renderOrder=20;this.scene.add(m,blob);const b={};bs.forEach(o=>b[o.name]=o);
    return{kind,m,b,bs,blob,mat,viewData:this.views[kind],missing:0,flying:null,hy:M.head,live:false,hp0:b.hips.position.clone(),lq:new Float32Array(68),fq:new Float32Array(68),pp:new Float64Array(48),pn:new Float64Array(48),jv:new Float64Array(48)};
  }
  spawn(x,z,o={}){
    let kind=o.kind??0,i=this.pool.findIndex(p=>p.kind===kind),b=i>=0?this.pool.splice(i,1)[0]:this.make(kind);
    const run=o.run??false;
    Object.assign(b,{live:true,x,z,y:o.y??this.w.groundY(x,z,o.y??0),yaw:rnd(0,6.28),hp:o.hp??100,run,spd:o.spd??(run?rnd(3.1,4.1):rnd(.85,1.35)),ph:rnd(0,6),t:rnd(0,50),state:o.state||'walk',st:0,on:o.on||null,vx:0,vz:0,
      imp:[0,0,0,0],iv:[0,0,0,0],stag:0,reach:0,cd:0,lure:null,lh:0,hop:0,lp:0,back:0,bs2:0,path:null,pi:0,pk:undefined,end:null,onHop:null,tag:null,see:0,sx:undefined,sz:undefined,sc:0,dv:null,nudge:0,slope:0,dead:0,fall:0,type:o.type||'',burn:0,scd:0,yell:0,hold:!!o.hold,onEnd:o.onEnd||null,onDie:o.onDie||null,onLand:null,stk:0,grow:o.type==='br'?1.34:o.type==='sc'?1.05:rnd(.95,1.04),hits:0,moan:rnd(1,6),legs:0,
      crawl:0,mw:0,rate:1,gt:rnd(0,6),it:rnd(0,9),mir:o.mir??Math.random()<.5,ft:0,fd:1,fy:0,ly:0,ov:null,arms:Math.random()<.3?'arms':Math.random()<.5?'lArm':'rArm',ra:rnd(.55,1),kx:0,kz:0,rag:null,gp:null,gw:0,gl:rnd(0,3),gd:new THREE.Vector3(0,0,1),fl:0,fr:0,drop:0,pt:-1,fc:0,pg:null,rs:0,th:0,push:0});
    // These are visual cues only. Clear them on every reuse, including static bodies.
    b.voice=0;b.lg=null;b.legSide=b.armSide=0;
    b.buckleAt=b.armAt=b.flinchAt=b.glanceAt=b.lastSight=-Infinity;
    const sp0=b.spd,G=GAIT[kind]||GAIT[0],cand=G.filter(g=>Clips.C[g].v*1.75>=sp0&&Clips.C[g].v*.6<=sp0);b.gait=o.gait||(run?'spastic':(cand.length?cand:['stumble','clumsy'])[Math.random()*(cand.length||2)|0]);b.idle=o.idle||IDLE[Math.random()*3|0];b.b.hips.position.copy(b.hp0);
    const t=rnd(.62,1.1);b.mat.userData.tint.value.set(t*rnd(.86,1.12),t*rnd(.9,1.06),t*rnd(.86,1.12));b.mat.userData.hit.value.forEach(h=>h.set(0,0,0,0));
    b.yaw=o.yaw??b.yaw;b.gx=b.gz=0;b.oy=0;b.sink=0;b.bx=b.bz=0;this.w.light(b.mat.userData.sh,x,b.y+1.1,z);b.m.visible=b.blob.visible=true;b.m.scale.setScalar(b.grow);if(b.type==='br')b.m.scale.x=b.m.scale.z=b.grow*1.17;if(TINT[b.type])b.mat.userData.tint.value.set(...TINT[b.type]);b.m.rotation.set(0,b.yaw,0,'YXZ');this.list.push(b);return b;
  }
  free(b){repair(b);b.live=false;b.m.visible=b.blob.visible=false;this.list.splice(this.list.indexOf(b),1);this.pool.push(b)}
  clear(){while(this.list.length)this.free(this.list[0]);for(const b of this.stat){repair(b);b.m.visible=b.blob.visible=false;b.m.matrixAutoUpdate=true;this.pool.push(b)}this.stat=[]}
  // a body that only lies or sits there: o {kind,x,y,z,yaw,pose:'sit'|'back'|'front'|'side',tint}
  corpse(o){const z=this.spawn(o.x,o.z,{kind:o.kind,y:o.y,yaw:o.yaw});this.list.pop();this.stat.push(z);if(o.tint)z.mat.userData.tint.value.set(...o.tint);const b=z.b,R=(n,x=0,y=0,w=0)=>b[n].rotation.set(x,y,w,'XYZ'),hy=b.hips.position.y,s=o.seed??(o.x*7+o.z*3),v=k=>Math.sin(s*12.9+k*78.2)*.5+.5;for(const q of z.bs)q.rotation.set(0,0,0);b.hips.position.copy(z.hp0);
    if(o.pose==='sit'){R('hips',-.16);R('spine',.10,.04,.05);R('chest',.16,0,.06);R('neck',.32,.1,.10);R('head',.42,.18,.20);R('jaw',.22);R('lHp',-1.36,.22,.06);R('rHp',-1.30,-.34,-.08);R('lKn',.10,0,0);R('rKn',.34,0,0);R('lAn',.40,.2,0);R('rAn',.30,-.3,0);R('lSh',.10,.1,-A40+.20);R('rSh',-.06,-.1,A40-.30);b.lEl.quaternion.setFromAxisAngle(axL,-.55);b.rEl.quaternion.setFromAxisAngle(axR,-.32);z.m.position.set(o.x,o.y-(hy-.105)*z.grow,o.z);z.m.rotation.set(0,o.yaw,0)}
    else{const f=o.pose==='front';R('spine',f?-.10:.06,v(1)*.4-.2,v(2)*.3-.15);R('chest',f?-.08:.05,v(3)*.4-.2,0);R('neck',f?-.25:-.05,0,0);R('head',f?-.15:-.05,v(4)*1.6-.8,v(5)*.6-.3);R('jaw',.2);R('lHp',-.25*v(6),.3,.12+.2*v(7));R('rHp',-.25*v(8),-.3,-.10-.2*v(9));R('lKn',(f?.15:.75)*v(6),0,0);R('rKn',(f?.15:.75)*v(8),0,0);R('lAn',.5,0,0);R('rAn',.5,0,0);R('lSh',f?-.2:.28,0,-A40+.2+v(10)*1.6);R('rSh',f?-.2:.28,0,A40-.2-v(11)*1.4);b.lEl.quaternion.setFromAxisAngle(axL,-.3-.6*v(12));b.rEl.quaternion.setFromAxisAngle(axR,-.3-.6*v(13));z.m.position.set(o.x+(f?-1:1)*Math.sin(o.yaw)*.9,o.y+(f?.125:.11),o.z+(f?-1:1)*Math.cos(o.yaw)*.9);z.m.rotation.set((f?1:-1)*Math.PI/2,o.yaw,0,'YXZ')}
    z.blob.position.set(o.x+Math.sin(o.yaw)*(o.pose==='sit'?.4:0),o.y+.012,o.z+Math.cos(o.yaw)*(o.pose==='sit'?.4:0));z.blob.scale.set(1.7,1,1.7);z.blob.visible=true;z.m.updateMatrixWorld(true);return z}
  // a bang: everyone near who is not already on the player goes to look
  noise(x,z,r,sh){for(const q of this.list){if(q.dead||q.state==='path'||q.state==='leap'||q.state==='scream'||q.hold||q.type==='sc'||sh&&q.state==='lie')continue;const d=Math.hypot(q.x-x,q.z-z);if(q.state==='lie'){if(d<r*.5)q.rs=q.rs||.01;continue}
    if(d<r&&!(q.d<2.6&&q.state!=='idle')){
      const spread=q.type==='ls'?.3:.9;
      q.lure={x:x+rnd(-spread,spread),z:z+rnd(-spread,spread),ox:x,oz:z,t:rnd(17,21)};
      q.lh=q.hits;q.state='walk';q.dv=null;if(!q.voice){q.voice=.8;this.ev.push({k:'moan',z:q,d:q.d})}
    }}}
  // A glance must not wake an idle enemy, change its heading or override a bottle.
  // Record a position rather than a reference to a body that may be recycled.
  cry(source,radius){
    for(const z of this.list){
      if(z===source||z.dead||z.hold||z.type||z.lure||z.crawl||z.state!=='idle'&&z.state!=='walk')continue;
      const r2=(source.x-z.x)**2+(source.z-z.z)**2;
      if(r2>radius*radius||Math.abs(source.y-z.y)>2.4||z.t-z.glanceAt<1.2)continue;
      z.glanceX=source.x;z.glanceZ=source.z;z.glanceAt=z.t+.05+.03*z.ph;
    }
  }
  alive(){let n=0;for(const z of this.list)if(!z.dead)n++;return n}
  // the stairwell as one line from the yard door to the third floor; walkers follow it when they cannot see the player
  s2p(s){const L=this.line,k=Math.max(0,Math.min(L.length-1.001,s)),i=k|0,f=k-i;return[L[i][0]+(L[i+1][0]-L[i][0])*f,L[i][1]+(L[i+1][1]-L[i][1])*f,L[i][2]+(L[i+1][2]-L[i][2])*f]}
  near(x,y,z){const L=this.line;let b=1e9,r=0;for(let i=0;i<L.length-1;i++)for(let k=0;k<8;k++){const f=k/8,a=L[i],c=L[i+1],d=(a[0]+(c[0]-a[0])*f-x)**2+((a[1]+(c[1]-a[1])*f-y)*2.5)**2+(a[2]+(c[2]-a[2])*f-z)**2;if(d<b){b=d;r=i+f}}return r}
  update(dt,p,now){this.fr0=(this.fr0||0)+1;this.pl=p;
    const fire=this.fires?.length;
    if(fire||this.nav?.flames?.length)this.nav?.setFires(this.fires);
    for(let n=this.list.length-1;n>=0;n--){const z=this.list[n];z.t+=dt;z.st+=dt;const dx=p.x-z.x,dz=p.z-z.z,dy=p.gy-z.y-(z.hop||0),ad=Math.abs(dy),d=Math.hypot(dx,dz,ad<1.7?Math.max(0,ad-.95)*2:ad*2);z.d=d;
      if(!z.dead&&z.burn>0){z.burn-=dt;z.hp-=dt*(z.type==='br'?55:30);this.ev.push({k:'burn',z,d});if(z.hp<=0){this.kill(z,{x:0,z:0},'chest',.4);this.ev.push({k:'burnt',z,d})}}z.scd-=dt;
      if(z.dead){z.dead+=dt;this.fallStep(z,dt)}
      else if(z.state==='lie'){this.lie(z,dt,d)}
      else if(z.state==='idle'){z.vx=z.vz=0;this.anim(z,dt,0);this.go(z,dt,1);z.head=0;if(!z.hold&&(z.type==='ls'?d<.95||p.noise>d&&ad<2.4&&!p.dead:z.on?.(z,d))){z.state='walk';if(z.type==='ls')listen(z,p);z.voice=.8;this.ev.push({k:'moan',z,d,loud:1})}else if((z.moan-=dt)<0){z.moan=rnd(3,6);z.voice=.8;this.ev.push({k:'moan',z,d})}}
      else if(z.state==='path')this.follow(z,dt);
      else{
        z.cd-=dt;z.stag=Math.max(0,z.stag-dt);let sp=z.crawl?.42:z.spd*(z.legs?.62:1);z.want=0;
        const turn=(want,k)=>{let da=((want-z.yaw+Math.PI)%6.2832+6.2832)%6.2832-Math.PI;z.yaw+=clamp(da,-dt*k,dt*k);return da};
        if(z.state==='leap'){const u=z.st;if(u<.20){z.gx=z.gz=0;turn(Math.atan2(dx,dz),14);z.lp=u/.2;z.lt2=.05*z.lp;z.lv=null}else if(u<.66){z.lv??=[dx/(d||1),dz/(d||1)];const w=(u-.2)/.46;z.gx=z.lv[0]*7.6;z.gz=z.lv[1]*7.6;z.vx=z.gx;z.vz=z.gz;z.hop=Math.sin(w*Math.PI)*.34+Math.max(0,Math.min(1.5,p.gy-z.y))*Math.sin(Math.min(1,w*1.15)*Math.PI*.5);z.lp=1;z.lt2=.12+w*.62;if(!z.did&&d<1.02&&this.w.clearLine(z.x,z.y,z.z,p.x,p.gy,p.z)){z.did=true;this.ev.push({k:'bite',z,d});z.st=.66}}else{z.hop=0;z.lp=Math.max(0,1-(u-.66)/.4);z.lt2=.74+(u-.66)*.3;z.gx*=.8;z.gz*=.8;if(u>1.15){z.state='walk';z.cd=rnd(.9,1.6);z.back=rnd(.4,.9);z.bs2=rnd(-1.1,1.1)}}}
        if(z.state==='scream'){turn(Math.atan2(dx,dz),4);z.yell+=((z.st<1.9?1:0)-z.yell)*(1-Math.exp(-dt*6));if(z.st>2.5){z.state='walk';z.yell=0;z.scd=19;const f=z.onEnd;z.onEnd=null;f?.()}}
        if(z.state==='walk'){
          const blind=z.type==='ls';
          if(blind){if(p.noise>d*.9&&ad<2.4&&!p.dead){if(d<1.45)z.lure=null;else listen(z,p)}else if(!z.lure&&d>1.5){z.state='idle';z.st=0}}
          if(z.type==='sc'&&z.scd<=0&&d<22&&!z.lure){z.state='scream';z.st=0;this.cry(z,20);this.ev.push({k:'yell',z,d})}
          const L=z.lure;
          if(L){
            L.t-=dt;
            if(z.hits>z.lh||d<(blind?.95:1.5)&&this.w.clearLine(z.x,z.y,z.z,p.x,p.gy,p.z))z.lure=null;
            else if(L.t<0){z.lure=null;if(blind||z.on&&d>6)z.state='idle'}
            z.lh=z.hits
          }
          const blocked=fire&&z.type!=='br'&&crossesFire(this.fires,z,z.lure||p);
          if(z.state==='idle'){sp=0;v1.set(Math.sin(z.yaw),0,Math.cos(z.yaw))}
          else if(z.lure){
            const lx=L.x-z.x,lz=L.z-z.z;
            if(lx*lx+lz*lz<.49){sp=0;v1.set(Math.sin(z.yaw),0,Math.cos(z.yaw))}
            else if(!blocked&&this.w.clearLine(z.x,z.y,z.z,L.x,z.y,L.z)&&this.w.walkLine(z.x,z.z,L.x,L.z)||!this.nav?.soundDir(L,z.x,z.z,v1))v1.set(lx,0,lz).normalize()
          }
          else if(!blocked&&Math.abs(dy)<(this.way?.7:1.5)&&d<(this.nav?16:9)&&this.w.clearLine(z.x,z.y,z.z,p.x,p.gy,p.z)&&(!this.nav||d<1.5||this.w.walkLine(z.x,z.z,p.x,p.z))){v1.set(dx,0,dz).normalize();
            if(!blind){z.sightX=p.x;z.sightZ=p.z;z.lastSight=z.t}
            if(z.run&&!z.crawl){z.see=1;if(d>3.1&&d<11){const a=Math.sin(z.t*1.9+z.ph)*.75;v1.applyAxisAngle(UP,a)}if(d<3.5&&d>1.25&&z.cd<=0&&z.stag<=0){z.state='leap';z.st=0;z.did=false;this.cry(z,9);this.ev.push({k:'scream',z,d})}if(z.back>0){z.back-=dt;v1.set(-dx,0,-dz).normalize().applyAxisAngle(UP,z.bs2)}}}
          else if(this.nav){if(!this.nav.dir('p',z.x,z.z,v1))v1.set(dx,0,dz).normalize()}
          else if(this.way?.dir(z.x,z.z,z.y,v1));
          else{const a=this.near(z.x,z.y,z.z),b=this.near(p.x,p.gy,p.z),q=this.s2p(a+Math.sign(b-a)*.55);v1.set(q[0]-z.x,0,q[2]-z.z);if(v1.lengthSq()<1e-4)v1.set(dx,0,dz);v1.normalize()}
          for(const o of this.list)if(o!==z&&!o.dead&&Math.abs(o.y-z.y)<1){const ax=z.x-o.x,az=z.z-o.z,l=Math.hypot(ax,az);if(l<.6&&l>1e-3){const k=(.6-l)*1.4;v1.x+=ax/l*k;v1.z+=az/l*k}}
          // caught on something: step aside for a moment
          if((z.sc=(z.sc||0)-dt)<0){z.sc=.9;if(sp>.3&&d>1.5&&!(z.lure&&Math.hypot(z.lure.x-z.x,z.lure.z-z.z)<.9)&&Math.hypot(z.x-(z.sx??1e9),z.z-(z.sz??1e9))<.22)z.dv=[rnd(.9,1.9)*(Math.random()<.5?-1:1),.8];z.sx=z.x;z.sz=z.z}if(z.dv){v1.applyAxisAngle(UP,z.dv[0]);if((z.dv[1]-=dt)<0)z.dv=null}
          if(blocked)z.stk=0; // waiting at a blocked lane is intentional, no offscreen unsticking
          const da=turn(Math.atan2(v1.x,v1.z),z.run?7:4);sp*=clamp(1.15-Math.abs(da)*.55,.25,1)*(z.stag>0?.12:1);if(!z.lure&&(d<1.02||z.type==='sc'&&d<9)&&!(z.back>0))sp=0;
          z.want=sp;if(!z.lure&&d<(z.crawl?1.12:1.3)&&z.cd<=0&&z.stag<=0&&this.w.clearLine(z.x,z.y,z.z,p.x,p.gy,p.z)){z.state='hit';z.st=0;z.did=false;this.strike(z);this.ev.push({k:'swipe',z,d})}
        }else if(z.state==='hit'){z.push=z.crawl?0:smooth(.08,.26,z.st)*smooth(.60,.42,z.st)*(d>.8?1.15:.2);turn(Math.atan2(dx,dz),5);if(z.st>.46&&!z.did){z.did=true;if(d<1.55&&z.stag<=0&&this.w.clearLine(z.x,z.y,z.z,p.x,p.gy,p.z))this.ev.push({k:'bite',z,d})}if(z.st>1.02){z.state='walk';z.cd=rnd(.3,.8)}}
        this.anim(z,dt,z.state==='walk'?z.want:0);this.go(z,dt,z.state==='leap'?0:1);{const x=z.x-p.x,q=z.z-p.z,l=Math.hypot(x,q)||1,m=z.crawl?.8:.84;if(l<m&&Math.abs(dy)<1&&!(p.dead)){const k=(m-l)*Math.min(1,dt*9)/l;v2.set(z.x+x*k,0,z.z+q*k);this.w.push(v2,.26,z.y);z.x=v2.x;z.z=v2.z}}
        const g=this.w.groundY(z.x,z.z,z.y);z.y+=clamp(g-z.y,-dt*3.2,dt*3.2);z.moan-=dt;if(z.moan<0){z.moan=rnd(3.5,9);z.voice=.8;this.ev.push({k:'moan',z,d})}}
      if(z.flying)flight(z,this.w,dt);
      if(z.missing&&!z.m.frustumCulled&&!z.flying&&z.dead&&z.settle>1){
        const center=v1.copy(z.b.hips.position);
        z.m.localToWorld(center);
        // The root no longer moves. Include all fragments, also on stairs.
        const mid=z.landed.getCenter(v2);
        z.m.boundingSphere.radius=2.1+(center.distanceTo(mid)+mid.distanceTo(z.landed.max))/z.grow;
        z.m.frustumCulled=true
      }
      if(d<16&&(z.lt=(z.lt||0)-dt)<0){z.lt=.12;this.w.light(z.mat.userData.sh,z.x,z.y+1.1,z.z,.35)}
      if(!z.dead){z.m.position.set(z.x,z.y+(z.hop||0),z.z);z.m.rotation.set(0,z.yaw,0,'YXZ');
        // joint speeds, so that a body falls the way it was moving
        if(d<22){const a=z.pp;z.pp=z.pn;z.pn=Rag.read(z,a);if(z.pt===this.fr0-1)for(let i=0;i<48;i++)z.jv[i]+=((z.pn[i]-z.pp[i])/dt-z.jv[i])*.6;else z.jv.fill(0);z.pt=this.fr0}}
      const bl=z.blob;bl.position.set(z.x+(z.bx||0),z.y+.015,z.z+(z.bz||0));const s=z.dead||z.crawl||z.state==='lie'?1.55:1.05;bl.scale.set(s,1,s)}}
  // scripted run: points [x, north, height, hop height]
  follow(z,dt){const a=z.path[z.pi],b=z.path[z.pi+1];if(!b){z.path=null;z.hop=0;if(z.end==='gone'){this.free(z);return}z.pg=null;z.state=z.hold?'idle':'walk';z.cd=.5;if(z.type!=='sc'){const f=z.onEnd;z.onEnd=null;f?.()}return}
    const dx=b[0]-a[0],dz=-(b[1]-a[1]),l=Math.hypot(dx,dz);if(z.pk===undefined){z.pk=0;if(b[3])z.onHop?.()}const v=b[3]?5.6:z.pv||5;z.pk+=dt*v/l;const u=Math.min(1,z.pk);z.x=a[0]+dx*u;z.z=-a[1]+dz*u;z.y=a[2]+(b[2]-a[2])*(b[3]?u*u:u);z.hop=b[3]?Math.sin(u*Math.PI)*b[3]:0;if(b[3]){z.lp=Math.min(1,(z.lp||0)+dt*9);z.lt2=.10+u*.66}else z.lp=Math.max(0,(z.lp||0)-dt*5);z.vx=dx/l*v;z.vz=dz/l*v;const w=Math.atan2(dx,dz);z.yaw+=clamp(((w-z.yaw+Math.PI)%6.2832+6.2832)%6.2832-Math.PI,-dt*12,dt*12);z.st=0;z.pg=v>3?'run':null;this.anim(z,dt,v);if(u>=1){z.pi++;z.pk=undefined;if(b[3]){z.hop=0;this.ev.push({k:'thud',z,d:z.d,soft:1});z.onLand?.(z)}}}
  spring(z,dt){for(let i=0;i<4;i++){z.iv[i]+=(-z.imp[i]*95-z.iv[i]*11)*dt;z.imp[i]+=z.iv[i]*dt}}
  // move by what the recording did with the feet on the floor
  go(z,dt,k){const c=Math.cos(z.yaw),s=Math.sin(z.yaw),g=z.grow,f=(ra[1]*g+(z.push||0))*k,l=ra[0]*g*k,e=Math.exp(-dt*7);z.push=0;z.kx*=e;z.kz*=e;
    if(k){z.vx=l*c+f*s;z.vz=-l*s+f*c}else{z.vx=lerp(z.vx,z.gx||0,1-Math.exp(-dt*7));z.vz=lerp(z.vz,z.gz||0,1-Math.exp(-dt*7))}
    v2.set(z.x+(z.vx+z.kx)*dt,0,z.z+(z.vz+z.kz)*dt);this.w.push(v2,.26,z.y);
    // Keep inertial steps on the cool side. Those caught by the throw can still flee.
    if(this.fires?.length&&z.type!=='br')for(const f of this.fires){
      const dist=(v2.x-f.x)**2+(v2.z-f.z)**2;
      if(dist<2.38**2&&Math.abs(z.y-f.y)<2.2&&dist<(z.x-f.x)**2+(z.z-f.z)**2){
        z.stk=0;z.mw=0;return
      }
    }
    z.x=v2.x;z.z=v2.z}
  // the arms go for the player
  strike(z){const a=Math.random();z.ov=z.crawl?{n:'hook',a:.35,b:1.25,k:1,m:'up',w:.8}:a<.5?{n:'smash',a:.05,b:1.24,k:1.12,m:'up',w:1}:a<.8?{n:'hook',a:.12,b:1.45,k:1.3,m:'up',w:1}:{n:'reach',a:0,b:1.0,k:1,m:'up',w:1,lun:1};z.ov.t=z.ov.a;z.ov.mir=Math.random()<.5}
  fade(z,d){z.fq.set(z.lq);z.fy=z.ly;z.ft=z.fd=d}
  anim(z,dt,sp){
    const b=z.b,t=z.t,near=smooth(5.2,1.7,z.d),g=z.crawl?'crawl':z.pg||(z.run&&z.state!=='path'?(z.d<11?'spastic':'run'):z.gait),c=Clips.C[g];if(g!==z.lg){if(z.lg)this.fade(z,.28);z.lg=g}this.spring(z,dt);
    // legs: the walk is a recording played faster or slower, and the body goes as far as the feet took it
    const lo=c.v*.62;z.mw+=(clamp(sp/lo,0,1)-z.mw)*(1-Math.exp(-dt*(z.d<1.3?9:5)));z.rate+=(clamp(sp/c.v,.62,g==='crawl'?2.9:1.8)*(1+.10*Math.sin(t*.83+z.ph)+.06*Math.sin(t*2.1))-z.rate)*(1-Math.exp(-dt*4));
    const t0=z.gt;if(!(z.crawl&&z.mw<.05))z.gt+=dt*z.rate*(.2+.8*z.mw);Clips.at(g,z.gt,z.mir,qa,ra);ra[0]*=z.rate*z.mw;ra[1]*=z.rate*z.mw;
    if(z.d<15&&z.mw>.35&&c.s.length){const n=c.n/c.fps,a=t0%n*c.fps,e=z.gt%n*c.fps;for(const q of c.s)if(e>a?q[0]>a&&q[0]<=e:q[0]>a||q[0]<=e){
      // Contact column 0 is the left foot before mirroring the recording.
      if(z.legSide&&z.state==='walk'&&!z.crawl&&z.legSide===((q[1]^z.mir)?-1:1))z.buckleAt=t;
      this.ev.push({k:'step',z,d:z.d,g:z.run?.8:.38});break}}
    if(z.mw<.98&&!z.crawl){z.it+=dt;Clips.at(z.idle,z.it,z.mir,qb,rb);const u=1-z.mw;mix(qa,qb,u);ra[0]+=rb[0]*u;ra[1]+=rb[1]*u;ra[2]+=(rb[2]-ra[2])*u}
    // close by, the hands come up
    const want=z.state==='idle'||z.lure||z.crawl?0:near*z.ra;z.reach+=(want-z.reach)*(1-Math.exp(-dt*2.6));if(z.reach>.02&&!z.lp){Clips.at('reach',z.gt*.8+z.ph,z.mir,qb,rb);mix(qa,qb,z.reach*(z.run?.7:.9),MASK[z.arms])}
    let lun=0;const o=z.ov;if(o){o.t+=dt*o.k;const k=smooth(o.a,o.a+.16,o.t)*smooth(o.b,o.b-.24,o.t)*o.w;if(o.t>=o.b)z.ov=null;else{Clips.at(o.n,o.n==='reach'?z.gt+1:o.t,o.mir,qb,rb);mix(qa,qb,k,MASK[o.m]);lun=k*(o.lun?1:.45)*smooth(0,.35,o.t-o.a)}}
    if(z.lp>0){Clips.at('leap',z.lt2||.2,z.mir,qb,rb);mix(qa,qb,Math.min(1,z.lp*1.2));Clips.at('reach',1,z.mir,qb,rc);mix(qa,qb,z.lp*.85,MASK.arms);ra[2]+=(-.06-ra[2])*z.lp}
    if(z.ft>0){z.ft-=dt;const k=smooth(0,z.fd,z.ft);mix(qa,z.fq,k);ra[2]+=(z.fy-ra[2])*k}
    z.lq.set(qa);z.ly=ra[2];for(let i=0;i<17;i++){const k=i*4;b[BN[i]].quaternion.set(qa[k],qa[k+1],qa[k+2],qa[k+3])}b.hips.position.copy(z.hp0);b.hips.position.y+=ra[2];
    // on top of the recording: blows, tremor, the lunge
    const jit=Math.max(0,Math.sin(t*2.3+z.ph)*Math.sin(t*.71)-.62)*1.6,add=(B,x,y,w)=>{e1.set(x,y,w,'XYZ');B.quaternion.multiply(q1.setFromEuler(e1))};
    add(b.hips,lun*.10,0,0);add(b.spine,z.imp[0]*.6+lun*.30,z.imp[1]*.7,z.imp[2]*.5);add(b.chest,z.imp[0]+lun*.26+Math.sin(t*1.7)*.02,z.imp[1],z.imp[2]*.5);add(b.neck,z.imp[3]*.7,0,Math.sin(t*19)*jit*.07);add(b.head,z.imp[3]+Math.sin(t*13)*jit*.06,Math.sin(t*15+1)*jit*.05,Math.sin(t*17)*jit*.08);
    // Posture stays additive: no change to the stride speed or attack clock.
    let dip=0;
    if(z.d<15&&!z.crawl&&!z.lp&&!z.hold&&(z.state==='idle'||z.state==='walk')){
      const weight=smooth(15,9,z.d),side=z.mir?-1:1;
      const sway=Math.sin(t*(1.08+.10*z.ph)+z.ph),roll=weight*side*(.026*sway+.012*z.ph);
      add(b.spine,weight*.025*sway,0,roll);
      add(b.neck,weight*.018*sway,.35*roll,-.62*roll);
      if(z.legSide){
        const age=t-z.buckleAt,load=weight*smooth(0,.105,age)*smooth(z.run?.25:.43,.11,age);
        dip=load*(z.run?.037:.065);
        add(b.spine,.12*load,0,-.15*z.legSide*load);
        add(b.chest,-.035*load,.07*z.legSide*load,.05*z.legSide*load);
      }
    }
    // Reuse the direct pursuit test for a look back at the last visible corner.
    // Neither look targets nor the short turn towards a scream affect navigation.
    if(z.d<24){const p=this.pl,L=z.lure,free=z.state==='walk'||z.state==='idle';
      const glance=free&&!L&&z.d>2.6&&t>=z.glanceAt&&t-z.glanceAt<.65+.04*z.ph;
      const search=!glance&&!L&&z.state==='walk'&&t>z.lastSight&&t-z.lastSight<2.4;
      const al=!glance&&!search&&z.state!=='idle'&&!L&&z.state!=='path'&&z.d<11;
      const track=glance||search||L&&(L.x-z.x)**2+(L.z-z.z)**2>.8;
      if(al||track){
        const dx=(glance?z.glanceX:search?z.sightX:L?L.x:p.x)-z.x;
        const dz=(glance?z.glanceZ:search?z.sightZ:L?L.z:p.z)-z.z;
        const l=Math.hypot(dx,dz)||1,cy=Math.cos(z.yaw),sy=Math.sin(z.yaw);
        const h=glance?.04:track?-.14:(p.gy+(p.eyeH||1.62)-.12-(z.y+(z.crawl?.55:1.5)))/l;
        if(search&&l<1.1)v1.set(Math.sin((t-z.lastSight)*4+z.ph)*.75,-.1,.8).normalize();
        else v1.set((dx*cy-dz*sy)/l,clamp(h,-1,1),Math.max((glance||search) ? .1 : -1,(dx*sy+dz*cy)/l)).normalize();
      }
      else{if((z.gl-=dt)<0||!z.gp){z.gl=rnd(.8,3.4);const a=rnd(-.9,.9),e=rnd(-.45,.25);z.gp=[Math.sin(a),e,Math.cos(a)]}v1.set(...z.gp).normalize()}
      z.gd.lerp(v1,1-Math.exp(-dt*(al||track?6:2))).normalize();z.gw+=((al?.85:track?.70:L?.55:z.state==='idle'?.35:.25)-z.gw)*(1-Math.exp(-dt*3));v3.copy(z.gd);gaze(b,v3,z.gw,1.15)}
    // hands go for the player, wherever the back is bent
    if(!z.crawl&&z.d<6&&z.state!=='path'){const ok=o?smooth(o.a,o.a+.22,o.t)*smooth(o.b,o.b-.3,o.t):0,rr=z.lp?0:z.reach;if(ok>.02||rr>.05||z.lp>0){const p=this.pl,g=1/z.grow,cy=Math.cos(z.yaw),sy=Math.sin(z.yaw),dx=(p.x-z.x)*g,dz=(p.z-z.z)*g,X=dx*cy-dz*sy,Z=Math.max(.35,dx*sy+dz*cy),Y=(p.gy+(p.eyeH||1.62)-.24-z.y-(z.hop||0))*g,wv=Math.sin(t*2.7+z.ph)*.07;
      for(const q of['l','r']){
        if(z.missing&(q==='l'?LEFT_ARM:RIGHT_ARM))continue;
        const m=(z.missing&(LEFT_ARM|RIGHT_ARM))||z.arms==='arms'||z.arms[0]===q?1:0,wt=Math.max(rr*m*.8,ok*(o&&(o.n==='reach'||(q==='r')===o.mir)?.85:.35),z.lp*.8);if(wt>.02){v3.set(X+(q==='l'?.15:-.15),Y+(q==='l'?wv:-wv),Z);grasp(b,q,v3,wt)}}}}
    // The struck arm pulls in before reaching again. Do not interrupt a scripted leap.
    if(t-z.armAt<1.3&&z.d<15&&!z.crawl&&!z.lp&&z.state!=='path'){
      const u=t-z.armAt,side=z.armSide,left=side>0;
      const pain=smooth(0,.09,u)*smooth(1.3,.18,u)*smooth(15,9,z.d)*(1-.65*lun);
      add(b.chest,.055*pain,.15*side*pain,-.10*side*pain);
      if(z.missing&(left?LEFT_ARM:RIGHT_ARM)){
        add(left?b.lSh:b.rSh,.32*pain,-side*.12*pain,side*.17*pain)
      }else{
        const elbow=left?b.lEl:b.rEl;
        elbow.quaternion.multiply(q1.setFromAxisAngle(left?axL:axR,-.44*pain));
        grasp(b,left?'l':'r',v3.set(side*.24,.93,.22),.83*pain)
      }
    }
    // Close the jaw over the last part of a strike instead of snapping shut in one frame.
    if(z.voice>0)z.voice=Math.max(0,z.voice-dt);
    const call=z.voice?clamp(Math.min((.8-z.voice)*7,z.voice*3),0,1):0;
    const bite=o?smooth(o.a,o.a+.25,o.t)*smooth(o.b,o.b-.3,o.t):0;
    if(bite>0&&(z.missing&(LEFT_ARM|RIGHT_ARM))===(LEFT_ARM|RIGHT_ARM)){
      add(b.spine,.19*bite,0,0);add(b.neck,-.25*bite,0,0)
    }
    b.jaw.rotation.x=Math.min(.82,.08+.065*Math.sin(t*1.9+z.ph)+near*.09+Math.max(call*.26,bite*.43,(z.lp||0)*.4,z.yell*.65));
    if(z.yell>.01){add(b.spine,-.10*z.yell,0,0);add(b.chest,-.26*z.yell,0,0);add(b.neck,-.22*z.yell,0,0);add(b.head,-.30*z.yell+Math.sin(t*31)*.03*z.yell,0,0)}
    // feet find the steps and the kerbs
    if(z.d<16&&!z.crawl&&!(z.hop>0)){const cy=Math.cos(z.yaw),sy=Math.sin(z.yaw),gr=z.grow,F=q=>{ankle(b,q,v2);const x=v2.x*gr,w=v2.z*gr+.05;return clamp((this.w.groundY(z.x+x*cy+w*sy,z.z-x*sy+w*cy,z.y+.1)-z.y)/gr,-.34,.34)},k=1-Math.exp(-dt*14);z.fl+=(F('l')-z.fl)*k;z.fr+=(F('r')-z.fr)*k;const dr=Math.min(0,z.fl,z.fr);z.drop+=(dr-z.drop)*k;
      if(dip>.001||Math.abs(z.fl)>.006||Math.abs(z.fr)>.006){
        const level=z.drop-dip;b.hips.position.y+=level;
        leg(b,'l',z.fl,level);leg(b,'r',z.fr,level)
      }}
  }
  // flat on the floor until something wakes it
  lie(z,dt,d){const up=z.rs>0;if(up)z.rs+=dt*1.25;Clips.at('rise',z.rs,z.mir,qa,ra);z.lq.set(qa);z.ly=ra[2];const b=z.b;for(let i=0;i<17;i++){const k=i*4;b[BN[i]].quaternion.set(qa[k],qa[k+1],qa[k+2],qa[k+3])}b.hips.position.copy(z.hp0);b.hips.position.y+=ra[2];b.jaw.rotation.x=up?.4:.15;
    // Only a living, dormant body can twitch. A corpse never gets another life.
    if(!up&&d<6.2&&z.flinchAt===-Infinity)z.flinchAt=z.t;
    const age=z.t-z.flinchAt;
    if(age<.66){
      const jerk=smooth(0,.07,age)*smooth(.38,.09,age)+.45*smooth(.36,.43,age)*smooth(.66,.46,age);
      (z.mir?b.rWr:b.lWr).rotateX(-.4*jerk);
      (z.mir?b.rEl:b.lEl).rotateOnAxis(z.mir?axR:axL,-.17*jerk);
      b.head.rotateY((z.mir?-.11:.11)*jerk);b.jaw.rotation.x+=.16*jerk;
    }
    if(!up){if(z.on?.(z,d)||z.hits>0){z.rs=.01;this.ev.push({k:'moan',z,d,loud:1})}}else{z.x+=(ra[1]*Math.sin(z.yaw))*dt;z.z+=(ra[1]*Math.cos(z.yaw))*dt;if(z.rs>Clips.dur('rise')-.35){z.state='walk';z.lg=null;this.fade(z,.5)}}}
  // the legs give in: from now on it crawls
  toCrawl(z){z.crawl=1;z.ov=null;z.stag=.7;z.mw=0;z.lp=z.hop=0;z.lg='crawl';z.gt=.3;this.fade(z,.42);if(z.state!=='walk')z.state='walk';this.ev.push({k:'thud',z,d:z.d})}
  kill(z,dir,part,power=1,side=0){
    {const f=z.onDie;z.onDie=null;f?.(z)}z.yell=0;z.hop=0;z.lp=0;if(z.state==='path')z.y=this.w.groundY(z.x,z.z,z.y);z.state='walk';z.dead=.001;z.fall=1;z.settle=0;z.ov=null;z.from=z.bs.map(o=>o.quaternion.clone());const v=z.jv;for(let i=0;i<48;i++)v[i]=clamp(v[i],-6,6);
    const R_=z.rag=new Rag(z,this.w,v),x=dir.x,w=dir.z,P=power,s=rnd(-.5,.5);R_.legs=part==='head'?.10:part==='leg'?.06:.34;R_.tone=part==='head'?.14:.36;
    // the blow lands on one place and the rest is dragged after it
    if(part==='head'){R_.hit(3,x*3.6*P,.5,w*3.6*P);R_.hit(2,x*1.5*P,0,w*1.5*P);R_.hit(1,x*.5,0,w*.5)}
    else if(part==='leg'){const l=side>0?8:14;R_.hit(l,x*3*P,.2,w*3*P);R_.hit(1,x*.5,0,w*.5)}
    else{const L=(side||s)>0?4:10,k=part==='gut'?1.1:1.7;R_.hit(L,x*k*1.5*P,.2,w*k*1.5*P);R_.hit(L===4?10:4,x*k*.5*P,.1,w*k*.5*P);R_.hit(1,x*k*P,.1,w*k*P);R_.hit(2,x*k*P,.1,w*k*P);R_.hit(0,x*k*.5*P,0,w*k*.5*P)}
  }
  fallStep(z,dt){const r=z.rag;if(!r||z.settle>1)return;const live=r.step(dt);r.write(z.from,clamp(z.dead/.10,0,1));z.bx=r.p[0]-z.x;z.bz=r.p[2]-z.z;z.b.jaw.rotation.x+=(.24-z.b.jaw.rotation.x)*.1;if(r.thud&&!z.th){z.th=1;this.ev.push({k:'thud',z,d:z.d})}if(!live)z.settle=2}
  // nearest body part on the ray
  hit(o,d,max){
    let best=null;const seg=(z,a,b2,r,part,fraction=1)=>{v1.setFromMatrixPosition(a.matrixWorld);if(b2)v2.setFromMatrixPosition(b2.matrixWorld);else v2.copy(v1);
      if(fraction!==1)v2.lerp(v1,1-fraction);
      if(part==='head'){v3.set(0,.085,.02).applyQuaternion(a.getWorldQuaternion(q2));v1.add(v3);v2.copy(v1)}
      // closest approach between ray and segment
      const ux=v2.x-v1.x,uy=v2.y-v1.y,uz=v2.z-v1.z,wx=o.x-v1.x,wy=o.y-v1.y,wz=o.z-v1.z,A=ux*ux+uy*uy+uz*uz,B=ux*d.x+uy*d.y+uz*d.z,D=ux*wx+uy*wy+uz*wz,E=d.x*wx+d.y*wy+d.z*wz,den=A-B*B;
      let s=A<1e-6?0:clamp(den<1e-6?0:(D-B*E)/den,0,1),t=B*s-E;if(t<0||t>max)return;
      const x=o.x+d.x*t-(v1.x+ux*s),y=o.y+d.y*t-(v1.y+uy*s),w=o.z+d.z*t-(v1.z+uz*s),q=x*x+y*y+w*w;if(q<r*r){const tt=t-Math.sqrt(r*r-q);if(!best||tt<best.t||(part==='head'&&best.z===z&&tt<best.t+.12))best={z,t:tt,part,side:a.name[0]==='l'?1:a.name[0]==='r'?-1:0}}};
    for(const z of this.list){if(z.dead&&z.dead>40)continue;const ex=z.x-o.x,ez=z.z-o.z,al=ex*d.x+ez*d.z,pe=ex*ex+ez*ez-al*al;if(pe>2.6||al<-1)continue;const b=z.b;z.m.updateMatrixWorld(true);
      const gone=z.missing;
      if(!(gone&HEAD))seg(z,b.head,null,.128,'head');
      seg(z,b.chest,b.neck,.185,'chest');seg(z,b.hips,b.chest,.17,'gut');
      seg(z,b.lHp,b.lKn,.095,'leg',gone&LEFT_LEG?.57:1);
      if(!(gone&LEFT_LEG))seg(z,b.lKn,b.lAn,.075,'leg');
      seg(z,b.rHp,b.rKn,.095,'leg',gone&RIGHT_LEG?.57:1);
      if(!(gone&RIGHT_LEG))seg(z,b.rKn,b.rAn,.075,'leg');
      seg(z,b.lSh,b.lEl,.065,'arm',gone&LEFT_ARM?.62:1);
      seg(z,b.rSh,b.rEl,.065,'arm',gone&RIGHT_ARM?.62:1);
      if(!(gone&LEFT_ARM))seg(z,b.lEl,b.lWr,.055,'arm');
      if(!(gone&RIGHT_ARM))seg(z,b.rEl,b.rWr,.055,'arm')
    }
    return best}
  damage(h,dir,pt){const z=h.z,M=h.mul??{head:4.2,chest:1,gut:.8,leg:.5,arm:.4}[h.part],dmg=(h.dmg||30)*M*(z.type==='br'&&!h.heavy?.55:1);
    z.m.worldToLocal(v1.copy(pt));const H=z.mat.userData.hit.value[z.hits++&3];
    if(z.type==='ls'&&this.pl&&!z.dead)listen(z,this.pl);
    // A hand can cross the body's centreline. Use the struck bone, not the hit's X.
    const side=h.side||(v1.x>0?1:-1);
    const rest={head:[0,z.hy,.05],chest:[0,1.30,.08],gut:[0,1.08,.08],leg:[.1*side,.6,.05],arm:[.36*side,1.2,0]}[h.part];H.set(h.part==='leg'||h.part==='arm'?rest[0]:clamp(v1.x,-.15,.15),h.part==='head'?z.hy:h.part==='chest'?clamp(v1.y,1.18,1.42):rest[1],v1.z<0?-.09:rest[2],h.part==='head'?.10:.13);
    if(z.dead){wound(z,h,dir,side);if(z.rag){
      if(z.missing)z.m.frustumCulled=false;
      const k={head:3,chest:1,gut:0,leg:side>0?8:14,arm:side>0?5:11}[h.part];z.rag.hit(k,dir.x*2.4,.7,dir.z*2.4);z.settle=0;z.rag.t=Math.min(z.rag.t,2)}return false}
    if(h.part==='leg'){z.legSide=side;z.buckleAt=z.t}
    if(h.part==='arm'){z.armSide=side;z.armAt=z.t}
    const lx=Math.cos(z.yaw)*dir.x-Math.sin(z.yaw)*dir.z,lz=Math.sin(z.yaw)*dir.x+Math.cos(z.yaw)*dir.z,k=h.part==='head'?1.5:1;
    if(h.part==='head')z.iv[3]+=lz*9;else{z.iv[0]+=lz*4.2*k;z.iv[1]-=side*lz*3.4;z.iv[2]+=-lx*3}
    if(h.part!=='leg'){const kb=h.part==='arm'?.4:z.run?.5:1.15;z.kx+=dir.x*kb;z.kz+=dir.z*kb}if(h.part==='leg'){z.legs++;z.stag=.55;if(z.legs>1&&!z.crawl&&z.state!=='path'&&z.state!=='lie'&&z.hp>dmg*1.2)this.toCrawl(z)}else if(h.part!=='arm')z.stag=Math.max(z.stag,z.run?.12:.26);
    if(h.heavy&&z.state!=='path'&&z.type!=='br'){z.stag=.75;const k=h.push||2.2;z.kx+=dir.x*k;z.kz+=dir.z*k;if(z.state==='hit'||z.state==='leap'){z.state='walk';z.hop=0;z.cd=.6}}z.hp-=dmg*rnd(.85,1.15);if(z.hp<=0){this.kill(z,dir,h.part,h.dmg>33?1.35:1,side);wound(z,h,dir,side);return true}
    if(h.gun&&h.part==='leg'&&!z.crawl&&(z.state==='walk'||z.state==='hit')&&!z.hold&&!z.type&&!z.hop&&z.viewData)this.toCrawl(z);
    wound(z,h,dir,side);
    return false}
}
