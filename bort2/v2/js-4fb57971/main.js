// «Последний борт»: engine. Input, rules, camera, combat; the chapters live in ch1.js, ch2.js.
import * as THREE from 'three';
import {insideGreenhouse} from './greenhouse.js';
import {setupFullscreen} from './fullscreen.js';
import {mobileProfile,framePolicy,resetProfile} from './mobile-quality.js';
import{World,json,uni,newSH,patch,tex,isOut}from'./world.js';
import{Horde}from'./zombies.js';import{mover}from'./move.js';
import {sunlight} from './sunlight.js';
import {dressStreets} from './streets.js';
import {dressYards} from './yards.js';
import {dressRooms} from './rooms.js';
let roomTick;
import{addRoad}from'./road.js';
import{View}from'./view.js';import{Guide}from'./guide.js';import{Post}from'./post.js';import{Fx}from'./fx.js';import{Sound}from'./audio.js';
const $=i=>document.getElementById(i),cl=(x,a,b)=>x<a?a:x>b?b:x,rnd=(a,b)=>a+Math.random()*(b-a),lerp=(a,b,t)=>a+(b-a)*t,ss=(a,b,x)=>{const t=cl((x-a)/(b-a),0,1);return t*t*(3-2*t)};
// a desktop card that takes the computer tier without a question
function strong(){try{const g=document.createElement('canvas').getContext('webgl2'),e=g.getExtension('WEBGL_debug_renderer_info'),n=g.getParameter(e?e.UNMASKED_RENDERER_WEBGL:g.RENDERER);g.getExtension('WEBGL_lose_context')?.loseContext();return/RTX|RX\s?[679]\d{3}|Arc\S* [AB]\d{3}|Apple M\d/i.test(n)}catch{return false}}
const LS={g(k,d){try{return localStorage.getItem('bort2.'+k)??d}catch{return d}},s(k,v){try{localStorage.setItem('bort2.'+k,v)}catch{}}};
const touch=(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1)||/Android|iPhone|iPad|iPod/i.test(navigator.userAgent)||matchMedia('(pointer:coarse)').matches||'ontouchstart'in window&&!matchMedia('(any-pointer:fine)').matches,APP=window.BORT||null;if(touch)document.documentElement.classList.add('touch');
const Q={pc:{px:8.4e6,ss:2,min:.6,msaa:4,tex:2048,leaf:4096,lm:4096,aniso:16,shadow:2048,sun:4096,fx:1,grass:2,veg:1,hd:1},ultra:{px:3.4e6,min:.6,msaa:4,tex:1024,leaf:4096,lm:4096,aniso:8,shadow:1024,fx:1,grass:1,veg:1},high:{px:2.2e6,min:.55,msaa:4,tex:1024,leaf:2048,lm:2048,aniso:4,shadow:512,fx:1,grass:.6,veg:1},light:{px:1.1e6,min:.5,msaa:0,tex:512,leaf:1024,lm:1024,aniso:2,shadow:0,fx:0,grass:.3,veg:0}};
const NAMES={pc:'Компьютер',ultra:'Ультра',high:'Высокая',light:'Облегчённая'};const CN=Math.max(1,Math.min(4,+LS.g('ch',1)||1)),CK=k=>CN===1?k:k+CN;let ch=null;
const r=new THREE.WebGLRenderer({canvas:$('c'),antialias:false,powerPreference:'high-performance',stencil:false});r.outputColorSpace=THREE.LinearSRGBColorSpace;r.toneMapping=THREE.NoToneMapping;r.info.autoReset=false;
let tier=LS.g('q','auto'),device;
if(!Object.hasOwn(Q,tier))tier='auto';
const crashed=LS.g('loading','')==='1',auto=tier==='auto';
if(auto){
  if(crashed)tier='light';
  else if(touch&&!APP){
    LS.s('loading',1);
    try{device=await mobileProfile(r,LS);tier=device.tier}catch{tier='high'}
  }else tier=APP||strong()?'pc':'ultra';
}
const q={...Q[tier]},adaptive=device?.remember?framePolicy(device,q.min):null;
if(q.shadow){r.shadowMap.enabled=true;r.shadowMap.type=THREE.PCFShadowMap}
const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(66,1,.03,420);cam.rotation.order='YXZ';scene.add(cam);
const post=new Post(r,q.hd);post.u.uFx.value=q.fx;const snd=new Sound(),camSH=newSH();let world,horde,view,fx,scale=1,W=1,H=1;
function size(){const w=innerWidth,h=innerHeight,d=Math.min(devicePixelRatio||1,3),k=Math.sqrt(Math.min(q.ss||1,q.px/(w*h*d*d)))*d*scale;
  if(!w||!h)return;
  const nextW=Math.max(1,Math.round(w*k)),nextH=Math.max(1,Math.round(h*k));
  if(!post.rt||W!==nextW||H!==nextH){
    W=nextW;H=nextH;r.setSize(W,H,false);post.size(W,H,q.msaa);
  }
  cam.aspect=w/h;const v=w/h>1?touch?58:opt.fov:cl(58+(1-w/h)*30,58,74);cam.userData.f=v;cam.fov=v;cam.updateProjectionMatrix()}
// lights: torch, muzzle flash, yard sun
const torch=new THREE.SpotLight(0xfff0dc,0,18,.66,.6,1.5);torch.castShadow=!!q.shadow;if(q.shadow){torch.shadow.mapSize.set(q.shadow,q.shadow);torch.shadow.camera.near=.12;torch.shadow.camera.far=14;torch.shadow.bias=-.002;torch.shadow.normalBias=.015;torch.shadow.radius=2.5}
{const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d'),g=x.createRadialGradient(128,128,0,128,128,126);g.addColorStop(0,'#fff');g.addColorStop(.16,'#fffaf0');g.addColorStop(.34,'#a59c90');g.addColorStop(.62,'#5a554f');g.addColorStop(.9,'#24221f');g.addColorStop(1,'#000');x.fillStyle=g;x.fillRect(0,0,256,256);x.globalAlpha=.035;x.strokeStyle='#000';for(let i=0;i<9;i++){x.lineWidth=2+i%3*2;x.beginPath();x.arc(128+i%3,128-i%2*2,16+i*11,0,7);x.stroke()}const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;if(q.shadow)torch.map=t}
scene.add(torch,torch.target);const flash=new THREE.PointLight(0xffb469,0,9,1.7);scene.add(flash);
const sun=new THREE.DirectionalLight(0xffd9a0,0),SD=new THREE.Vector3(-.432,.638,.638);sun.castShadow=!!q.shadow;if(q.shadow){sun.shadow.mapSize.set(q.sun||2048,q.sun||2048);const c=sun.shadow.camera;c.left=-26;c.right=26;c.top=26;c.bottom=-26;c.near=1;c.far=120;sun.shadow.bias=-.0008;sun.shadow.normalBias=.06}sun.position.copy(SD).multiplyScalar(60).add(new THREE.Vector3(0,0,14));sun.target.position.set(0,0,14);sun.shadow.autoUpdate=!!q.hd;scene.add(sun,sun.target);scene.fog=new THREE.FogExp2(0xffffff,.0052);scene.fog.color.setRGB(1.25,1.12,.92);
// the sun is baked, so the infected get a shadow map of their own
let dsR=null,dsC=null,dsM=null;const dsV=new THREE.Vector3(),dsB=new THREE.Matrix4().set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1);
function dynShadow(){if(!q.fx||!horde)return;const zn=world.zoneAt(P.x,P.gy,P.z),n=isOut(zn)&&horde.list.some(z=>Math.hypot(z.x-P.x,z.z-P.z)<24);uni.uDK.value=n?1:0;if(!n)return;
  if(!dsR){const S=q.hd?2048:1024;dsR=new THREE.WebGLRenderTarget(S,S,{depthTexture:new THREE.DepthTexture(S,S,THREE.UnsignedIntType)});dsC=new THREE.OrthographicCamera(-13,13,13,-13,1,70);dsC.layers.set(3);dsM=new THREE.MeshDepthMaterial();dsM.side=THREE.DoubleSide;uni.uDS.value=dsR.depthTexture}
  cam.getWorldDirection(dsV);const k=26/dsR.width,x=Math.round((P.x+dsV.x*9)/k/8)*k*8,z=Math.round((P.z+dsV.z*9)/k/8)*k*8;dsC.position.copy(SD).multiplyScalar(34).add(dsV.set(x,P.gy,z));dsC.lookAt(x,P.gy,z);dsC.updateMatrixWorld();uni.uDM.value.copy(dsB).multiply(dsC.projectionMatrix).multiply(dsC.matrixWorldInverse);
  for(const z of horde.list)z.m.layers.enable(3);const en=r.shadowMap.enabled;r.shadowMap.enabled=false;scene.overrideMaterial=dsM;r.setRenderTarget(dsR);r.clear();r.render(scene,dsC);scene.overrideMaterial=null;r.shadowMap.enabled=en;r.setRenderTarget(null)}
// ---------- state
const P={x:0,y:7,z:0,gy:7,yaw:0,pitch:0,vx:0,vz:0,hp:100,item:null,has:{},hurt:0,hurtT:9,dead:0,kills:0,heads:0,eye:1.62,fire:false,ads:false,run:false,cd:0,step:0,lock:1};
// what is carried: damage, magazine, seconds between shots, spread hip/aimed, pellets, kick, how far it is heard
const GUNS={pistol:{dmg:34,mag:8,cd:.17,sp:.016,asp:.004,n:1,kick:1,hear:26},shotgun:{dmg:17,mag:6,cd:.82,sp:.060,asp:.030,n:9,kick:2.6,hear:40,heavy:1},rifle:{dmg:30,mag:30,cd:.097,sp:.020,asp:.0075,n:1,kick:.62,hear:40,auto:1}},ORD=['bar','pistol','shotgun','rifle'],gk=()=>GUNS[P.item]?P.item:'pistol';
Object.assign(P,{mag:{pistol:0,shotgun:0,rifle:0},rsv:{pistol:0,shotgun:0,rifle:0},kits:0,mol:0,hpMax:100,runMul:1,noise:0});for(const[a,b]of[['ammo','mag'],['res','rsv']])Object.defineProperty(P,a,{get(){return P[b][gk()]},set(v){P[b][gk()]=v}});
const G={state:'load',t:0,cp:0,lid:1,blur:0,white:0,exp:1,play:0,cam:null,shake:0};
const inp={mx:0,my:0,k:{}},opt={sens:+LS.g('sens',1),auto:LS.g('auto',touch?'1':'0')==='1',fov:+LS.g('fov',62),voice:LS.g('voice','1')==='1',nav:LS.g('nav','1')==='1',cin:LS.g('cin','1')==='1'};
// colours of the chapters: shadows, lights, saturation
{const g={1:[[.94,1,.98],[1.04,1,.93],.96],2:[[.94,1,1.05],[1.03,1,.95],1.05],3:[[.90,1,1.08],[1.03,1,.94],.94],4:[[.88,.97,1.14],[1.10,1,.86],1.10]}[CN],u=post.u;u.gLo.value.set(...g[0]);u.gHi.value.set(...g[1]);u.uSat.value=g[2];u.uCin.value=opt.cin?1:0}
let items=[],focus=null,timers=[],dyn={},queue=[],line=null;
const after=(t,f)=>timers.push([G.t+t,f]);
const say=(who,t,d)=>queue.push({who,t,d:d||Math.max(1.8,t.length*.075)});
function talk(dt){if(line){line.l-=dt;if(line.l<=0){line=null;$('sub').className=''}}if(!line&&queue.length){line=queue.shift();const v=opt.voice&&line.who?snd.voice(line.t,line.who==='Рация'||line.r,line.g):0;if(v)line.d=Math.max(line.min||0,v+.38);line.l=line.d;$('sub').innerHTML='';if(line.who){const b=document.createElement('b');b.textContent=line.who;$('sub').append(b)}$('sub').append(line.t.replace(/^Кхе-кхе… /,''));$('sub').className='on'+(line.who==='Рация'||line.r?' r':'');line.f?.()}}
function goal(t,w){if(t&&w!==undefined)G.way=w;const e=$('goal');e.textContent=t||'';e.className=t?'on':'';if(t){e.style.animation='none';e.offsetWidth;e.style.animation=''}}
const radioLine=(t,d,f)=>queue.push({who:'Рация',t,d,f});
const item=(id,x,y,yb,label,f,o={})=>{const i={id,x,y,z:-yb,label,f,r:o.r||1.5,hold:o.hold,see:o.see??true,hl:o.hl,dy:o.dy};items.push(i);return i},drop=id=>items=items.filter(i=>i.id!==id),has=id=>items.some(i=>i.id===id);
const solid=(tag,on)=>world.solids.forEach(s=>{if(s[7]===tag)s[6]=on?'':'off'});
const pos=(o,x,y,yb,ry=0,rx=0,rz=0)=>{o.position.set(x,y,-yb);o.rotation.set(rx,ry,rz,'YXZ');return o};
const glows=[];let guide=null;
const BIGP=/^(door|gate)/;function put(name,x,y,yb,ry,rx,rz,parent){const sh=newSH(),hi={value:0},o=world.prop(name,sh,{hi});o.userData.hi=hi;o.userData.big=BIGP.test(name);glows.push(o);pos(o,x,y,yb,ry,rx,rz);world.light(sh,x,y+.2,-yb,1);scene.add(o);o.userData.sh=sh;dyn[name]??=o;return o}
// ---------- shared by the chapters
function reset(cp){
  clearIn();clearTimeout(tipT);$('tip').className='';
  horde.clear();fx.reset();fires.length=shots.length=0;fireA?.stop();fireA=null;Object.assign(P,{mag:{pistol:0,shotgun:0,rifle:0},rsv:{pistol:0,shotgun:0,rifle:0},mol:0,hpMax:100,runMul:1,effort:0,brace:0,land:0,wall:0,side:0,probe:0,noise:0,heal:0,kits:CN===1&&cp<3?0:cl(+LS.g('kits',1)||0,1,3)});document.body.classList.remove('ph');$('photo').hidden=true;items=[];timers=[];queue=[];line=null;$('sub').className='';G.cp=cp;LS.s(CK('cp'),cp);for(const k in dyn)if(dyn[k].userData.sh)dyn[k].visible=false;view.endTake();snd.hush();snd.calm=0;
  focus=null;Object.assign(P,{mode:'',cr:0,vy:0,base:undefined,gx:null,hs:null,bt:0,ofs:null,cl:null,hp:100,dead:0,hurt:0,vx:0,vz:0,fire:false,ads:false,lock:0,eye:1.62,item:null,has:{},bot:0});G.walk=null;G.way=null;guide.reset();view.torch=cp>0||CN>1;view.equip(null);Object.assign(G,{cam:null,lid:1,open:1,blur:0,white:0,hold:0,grab:null,wait:null,tick:null});
  view.endAct();view.endHeal();view.rl=0;ch.reset(cp);if(P.hpMax!==100)P.hp=P.hpMax;P.base=P.gy;zones();G.state='play';document.body.dataset.s='play'}
// take a thing with a hand: step closer, bend down, look at it, reach, lift
function grab(o){const s=o.src,g0=$('goal').textContent;P.lock=1;goal('');s.updateWorldMatrix(true,false);const p=new THREE.Vector3().setFromMatrixPosition(s.matrixWorld);if(o.at)p.add(new THREE.Vector3(...o.at));const low=p.y-P.gy;const stX=P.x-p.x,stZ=P.z-p.z,stL=Math.hypot(stX,stZ)||1,stN=o.near??.52;if(!o.free)o.stand={x:p.x+stX/stL*Math.min(stN,stL),z:p.z+stZ/stL*Math.min(stN,stL),y:P.gy+cl(low+.60,.72,1.62)};
  G.grab={p,t:0,eye:o.free?1.62:cl(low+.60,.72,1.62),back:0,near:o.near??.52,free:o.free};snd.play('cloth',.35);
  view.take({...o,on(){snd.play(o.snd||'take',.8);o.on?.()},up(){if(G.grab)G.grab.back=1;o.up?.()},done(){P.lock=0;G.grab=null;if(o.regoal)goal(g0);o.done?.()}});if(!o.keepLock)after(1.12+(view.item&&!o.left?.34:0),()=>{if(view.tk||G.grab){P.lock=0}})}
function grabStep(dt){const g=G.grab;if(!g){if(!P.dead&&P.mode!=='climb')P.eye=lerp(P.eye,mv.eyeT(),1-Math.exp(-dt*(P.cr?9:6)));return}g.t+=dt;const k=1-Math.exp(-dt*7);if(g.back){P.eye=lerp(P.eye,mv.eyeT(),1-Math.exp(-dt*4.5));P.pitch=lerp(P.pitch,-.10,1-Math.exp(-dt*3.5));if(P.eye>mv.eyeT()-.02)G.grab=null;return}if(g.free)return;
  if(g.at){P.eye=lerp(P.eye,g.eye,k);const m=1-Math.exp(-dt*6);P.x=lerp(P.x,g.at[0],m);P.z=lerp(P.z,g.at[1],m);const dx=g.p.x-P.x,dz=g.p.z-P.z,a=((Math.atan2(-dx,-dz)-P.yaw+Math.PI)%6.2832+6.2832)%6.2832-Math.PI;P.yaw+=a*k;P.pitch=lerp(P.pitch,Math.atan2(g.p.y-(P.gy+P.eye),Math.max(.3,Math.hypot(dx,dz))),k);return}
  P.eye=lerp(P.eye,g.eye,k);const dx=g.p.x-P.x,dz=g.p.z-P.z,d=Math.hypot(dx,dz);if(d>.06){const w=Math.atan2(-dx,-dz);let a=((w-P.yaw+Math.PI)%6.2832+6.2832)%6.2832-Math.PI;P.yaw+=a*k*cl(d*3,0,1)}P.pitch=lerp(P.pitch,Math.atan2(g.p.y+.05-(P.gy+P.eye),Math.max(.25,d)),k);
  const want=d-g.near;if(Math.abs(want)>.03&&d>.05){v0.set(P.x+dx/d*want*k,0,P.z+dz/d*want*k);world.push(v0,.25,P.gy,P.mode==='plat');P.x=v0.x;P.z=v0.z}}
// knocks of the head: back, pitch, roll, down
const jol={x:[0,0,0,0],v:[0,0,0,0]};function jolt(b=0,p=0,r=0,d=0){const v=jol.v;v[0]+=b;v[1]+=p;v[2]+=r;v[3]+=d}
function joltStep(dt){for(let n=0;n<2;n++)for(let i=0;i<4;i++){const h=dt/2;jol.v[i]+=(-jol.x[i]*150-jol.v[i]*16)*h;jol.x[i]+=jol.v[i]*h}return jol.x}
let tipT=0;function tip(t,k,d=5){const e=$('tip');clearTimeout(tipT);e.textContent=touch?t:k;if(!e.textContent){e.className='';return}e.className='on';tipT=setTimeout(()=>e.className='',d*1000)}
const mv=mover({P,G,snd,cl,lerp,ss,jolt,get world(){return world},get ch(){return ch},get view(){return view}});
function check(c){LS.s('kits',P.kits);if(c<=G.cp&&c)return;G.cp=c;LS.s(CK('cp'),c);const e=$('save');e.className='';e.offsetWidth;e.className='on'}
// step up to a thing that a hand must touch. N: from the thing towards the hero, back: how far to retreat with a door that opens inwards
function approach(p,N,o={}){const rx=N.z,rz=-N.x,k=o.side??.14,d=o.d??.56;P.lock=1;G.walk={t:0,x0:P.x,z0:P.z,x1:p.x+N.x*d-rx*k,z1:p.z+N.z*d-rz*k,pit:-Math.atan2(P.gy+P.eye-p.y,d+.05)*.72,yaw:Math.atan2(N.x,N.z),T:.30,H:o.hold??.45,b:o.back}}
function walkStep(dt){const g=G.walk;if(!g)return;g.t+=dt;const u=ss(0,g.T,g.t);let x=lerp(g.x0,g.x1,u),z=lerp(g.z0,g.z1,u);if(g.b){const v=ss(g.T+.04,g.T+.95,g.t);x=lerp(x,g.b.x,v);z=lerp(z,g.b.z,v)}v0.set(x,0,z);world.push(v0,.22,P.gy,P.mode==='plat');P.x=v0.x;P.z=v0.z;P.base=world.groundY(P.x,P.z,P.base??P.gy);if(P.mode!=='plat'){P.gy=P.base;P.y=lerp(P.y,P.gy,1-Math.exp(-dt*14))}
  const a=((g.yaw-P.yaw+Math.PI)%6.2832+6.2832)%6.2832-Math.PI;if(g.t<g.T+.1){P.yaw+=a*(1-Math.exp(-dt*7));P.pitch=lerp(P.pitch,g.pit,1-Math.exp(-dt*7))}P.step+=dt*(g.t<g.T||g.b?5:0);if(g.t>(g.b?g.T+1.0:g.T+g.H)){G.walk=null;P.lock=0}}
// which way a leaf has to turn to go away from a person at x,z
function away(o,deg,x=P.x,z=P.z){const a=deg*Math.PI/180,r0=o.rotation.y;let w=0;o.traverse(m=>{if(m.isMesh){m.geometry.computeBoundingBox();const b=m.geometry.boundingBox;for(const v of[b.min.x,b.max.x])if(Math.abs(v)>Math.abs(w)&&b.max.x-b.min.x>b.max.z-b.min.z)w=v}});let lz=0;if(!w){o.traverse(m=>{if(m.isMesh)for(const v of[m.geometry.boundingBox.min.z,m.geometry.boundingBox.max.z])if(Math.abs(v)>Math.abs(lz))lz=v})}
  const d=s=>{const r=r0+s*a,c=Math.cos(r),q=Math.sin(r);return Math.hypot(o.position.x+w*c+lz*q-x,o.position.z-w*q+lz*c-z)};return d(1)>d(-1)?r0+a:r0-a}
function door(n,to,dl,t,iron){const o=dyn[n],D=.28;o.userData.sw={a:o.rotation.y,b:to,t:-D,T:t};
  // a palm on the leaf when it goes away, a grip on the handle when it comes
  o.updateMatrixWorld(true);let z0=0,z1=0;o.traverse(m=>{if(m.isMesh){m.geometry.computeBoundingBox();z0=Math.min(z0,m.geometry.boundingBox.min.z);z1=Math.max(z1,m.geometry.boundingBox.max.z)}});const w=-z0>z1?z0:z1,L=v1.copy(cam.position).applyMatrix4(new THREE.Matrix4().copy(o.matrixWorld).invert()),sd=L.x>0?1:-1,pull=Math.sign((to-o.rotation.y)*w)===sd,sg=Math.sign(w),A=new THREE.Vector3(),B=new THREE.Vector3(),C=new THREE.Vector3();
  view.touch(()=>{o.updateMatrixWorld();const q=o.matrixWorld;A.set(sd*(pull?.075:.032),pull?1.03:1.30,pull?w-sg*.075:w*.74).applyMatrix4(q);C.set(-sd,0,0).transformDirection(q);if(pull)B.set(0,.25,-sg).transformDirection(q);else B.set(0,.93,sg*.2).transformDirection(q).addScaledVector(C,.12).normalize();return{p:A,F:B,N:C}},{hold:pull?.62:iron?.6:.42,pose:pull?'bar':'palm',off:pull?.030:.017});
  {const q=o.matrixWorld,p=new THREE.Vector3(sd*.03,pull?1.03:1.30,pull?w-sg*.075:w*.74).applyMatrix4(q),N=new THREE.Vector3(sd,0,0).transformDirection(q),b=pull?new THREE.Vector3(sd*(Math.abs(w)+.24),0,w*.62).applyMatrix4(q):null;approach(p,N,{hold:.36,back:b,side:pull?.06:.14})}
  after(D,()=>{const p={x:o.position.x,y:o.position.y+1,z:o.position.z};if(iron)snd.play('irondoor',.95,{pos:p,far:7});else{snd.play('open',.8,{pos:p});snd.play('creak',.5,{pos:p,at:.12})}})}
function end(){G.state='end';document.body.dataset.s='end';LS.s(CK('cp'),0);LS.s('done',Math.max(CN,+LS.g('done',0)));snd.calm=1;const m=G.play/60|0,s=(G.play%60|0).toString().padStart(2,'0');$('stat').textContent=`Время ${m}:${s} · убито ${P.kills} · в голову ${P.heads}`}
function die(){P.dead=.001;P.lock=1;view.R.visible=view.L.visible=false;view.endTake();view.endAct();view.endHeal();P.mode='';snd.play('hurt',1);snd.play('thud',.9,{at:.5});snd.music('m_dead',.8);after(2.4,()=>{G.state='dead';document.body.dataset.s='dead'})}
// ---------- combat
const MS=k=>/wood|oak|walnut|board|parq|plank|card/i.test(k)?'wood':/metal|steel|rust|enamel|sheet|e_doors|car/i.test(k)?'metal':/glass/i.test(k)?'glass':'conc';
const v0=new THREE.Vector3(),v1=new THREE.Vector3(),v2=new THREE.Vector3();
function hitFx(h,p,d){fx.floor=h.z.y;const k=horde.damage(h,d,p);fx.blood(p.x,p.y,p.z,d,h.part==='head');snd.play(h.part==='head'?'head':'flesh',.95,{pos:{x:p.x,y:p.y,z:p.z},far:9});const w=world.ray(p,d,2.2);if(w)fx.decal(1,p.x+d.x*w.t+w.n.x*.006,p.y+d.y*w.t+w.n.y*.006,p.z+d.z*w.t+w.n.z*.006,w.n,rnd(.25,.6));
  $('hit').className='';$('hit').offsetWidth;$('hit').className='an'+(k?' k':h.part==='head'?' h':'');if(k){snd.play('die',.8,{pos:{x:p.x,y:p.y,z:p.z},far:7,at:.05});P.kills++;if(h.part==='head')P.heads++;fx.decal(1,h.z.x,h.z.y+.012,h.z.z,v2.set(0,1,0),.3,1.1)}return k}
function melee(){cam.getWorldDirection(v0);let best=null;for(const e of[0,-.3,.2,-.62]){v2.set(1,0,0).applyQuaternion(cam.quaternion);for(const a of[0,-.16,.16,-.34,.34]){v1.copy(v0).applyAxisAngle(cam.up,a).applyAxisAngle(v2,e);const h=horde.hit(cam.position,v1,1.75);if(h&&(!best||h.part==='head'&&best.part!=='head')){best=h;best.d=v1.clone()}}if(best)break}
  if(best){const back=best.z.state==='idle';best.dmg=back?400:best.part==='head'?17:38;best.heavy=1;best.push=1.2;best.z.on=null;if(best.z.state==='idle')best.z.state='walk';best.z.stag=.7;horde.noise(P.x,P.z,3.5,1);G.shake=.4;jolt(.25,-.25,view.alt?.35:-.35);snd.play('bar',.95);hitFx(best,v2.copy(best.d).multiplyScalar(best.t).add(cam.position).clone(),best.d);return}
  const w=world.ray(cam.position,v0,1.5);if(w){snd.play(MS(w.k),.7);G.shake=.3;const p=v2.copy(v0).multiplyScalar(w.t).add(cam.position);fx.floor=P.gy;fx.impact(p.x,p.y,p.z,w.n,w.k)}}
const roofed=()=>{if(G.t-(P.rt||-9)>.8){P.rt=G.t;P.roof=!!world.ray(cam.position,v1.set(0,1,0),8.5)}return P.roof};
function shoot(){const w0=P.item,D=GUNS[w0];if(!D||P.cd>0||P.heal)return;view.drawNow();if(view.rl){if(w0==='shotgun'&&P.ammo>0)view.cancelReload();else return}
  if(P.ammo<=0){if(P.res>0)reload();else{snd.play('dry',.8);P.cd=.3;const o=[...ORD].reverse().find(i=>i!==w0&&P.has[i]&&(!GUNS[i]||P.mag[i]+P.rsv[i]>0));if(o==='bar'&&!G.told){G.told=1;say('Павел','Пусто. Монтировкой.')}if(o)swap(o)}return}
  P.ammo--;view.empty=P.ammo===0;P.cd=D.cd;P.flash=w0==='shotgun'?1.6:w0==='rifle'?.8:1;view.kick(D.kick);snd.shot(w0,roofed());P.pitch=Math.min(1.45,P.pitch+rnd(.010,.018)*(w0==='rifle'?.55:D.kick)*(P.ads?.75:1));P.yaw+=rnd(-.006,.006)*(w0==='rifle'?1.1:D.kick);if(w0==='shotgun')G.shake=Math.max(G.shake,.35);
  const M=view.muzzle();M.getWorldPosition(v1);cam.getWorldDirection(v0);fx.muzzle(v1,v0,w0,P.roof);const ej=big=>{view.eject().getWorldPosition(v2);fx.eject(v2,v1.set(1,0,0).applyQuaternion(cam.quaternion).clone(),new THREE.Vector3(0,1,0),big)};if(w0==='shotgun')after(.26,()=>{if(P.item==='shotgun'){snd.play('pump',.85);ej(1)}});else ej(0);flash.position.copy(M.getWorldPosition(v2));
  const sp=(P.ads?D.asp:D.sp)*(1+Math.hypot(P.vx,P.vz)*.05),Z=new Map();for(let i=0;i<D.n;i++){const d=v0.clone();if(D.n>1&&i){const a=rnd(0,6.28),r=Math.sqrt(Math.random())*sp;v1.set(Math.cos(a)*r,Math.sin(a)*r,0).applyQuaternion(cam.quaternion);d.add(v1)}else{d.x+=rnd(-sp,sp)*(D.n>1?.2:1);d.y+=rnd(-sp,sp)*(D.n>1?.2:1);d.z+=rnd(-sp,sp)*(D.n>1?.2:1)}d.normalize();const w=world.ray(cam.position,d,D.n>1?26:60),h=horde.hit(cam.position,d,w?w.t:60);
    if(h){const m={head:D.n>1?3.3:4.2,chest:1,gut:.8,leg:.55,arm:.45}[h.part]*(D.n>1?cl(1.25-h.t/17,.25,1):1),e=Z.get(h.z);if(e){e.s+=D.dmg*m;if(h.part==='head'&&e.h.part!=='head'){e.h=h;e.d=d.clone()}}else Z.set(h.z,{h,s:D.dmg*m,d:d.clone()})}
    else if(w&&i<6){const p=cam.position.clone().addScaledVector(d,w.t);fx.floor=P.gy;fx.impact(p.x,p.y,p.z,w.n,w.k);
      if(!i&&w.k==='glassd'&&w.t<13&&p.y-P.gy<2.6){
        fx.shards(p.x+w.n.x*.35,P.gy,p.z+w.n.z*.35);
        if(w.t<1.7)P.brace=.52
      }if(i<2)snd.play(MS(w.k),.75,{pos:{x:p.x,y:p.y,z:p.z},far:6})}}
  for(const[z,e]of Z){const h=e.h;h.gun=w0;h.dmg=e.s;h.mul=1;h.heavy=D.heavy&&e.s>40;h.push=cl(e.s/45,1,2.6);if(z.state==='idle'&&!z.hold){z.state='walk';z.on=null}hitFx(h,cam.position.clone().addScaledVector(e.d,h.t),e.d)}
  for(const z of horde.list)if(!z.dead&&z.state==='idle'&&!z.hold&&z.type!=='ls'&&Math.hypot(z.x-P.x,z.z-P.z)<8)z.on=()=>true;if(CN>2)horde.noise(P.x,P.z,D.hear*.7,1)}
// an empty weapon loads itself a moment after the last shot
function autoload(dt){const D=GUNS[P.item];if(!D||P.ammo>0||P.res<=0||P.lock||P.dead||view.rl||view.tk||view.act||view.ts||P.heal||P.mode==='climb'){P.el=0;return}if((P.el=(P.el||0)+dt)>(D.auto??.32))reload()}
function reload(){const D=GUNS[P.item];if(!D||view.tk||view.rl||view.act||P.heal||P.ammo>=D.mag||P.res<=0)return;view.empty=P.ammo===0;view.startReload();P.ads=false}
function swap(i,back){if(!i){const o=ORD.filter(k=>P.has[k]);if(!o.length)return;i=o[(o.indexOf(P.item)+(back?o.length-1:1))%o.length]}if(!P.has[i]||P.item===i||view.sw||view.tk||view.act||P.heal)return;P.item=i;view.change(i);view.empty=GUNS[i]?P.ammo===0:false;snd.play(i==='bar'?'iron':'draw',.6)}
// bandage: both hands are busy for a while
function heal(){if(P.heal||P.dead||P.lock||view.tk||view.act||view.ts||P.mode==='climb')return;if(P.kits<=0)return tip('Аптечек нет','Аптечек нет',2);if(P.hp>P.hpMax-2)return tip('Вы не ранены','Вы не ранены',2);view.cancelReload();P.ads=false;P.heal=.001;view.heal(()=>{P.heal=0});for(const t of[.55,.95,1.35,1.75])after(t,()=>P.heal&&snd.play('cloth',.6,{rate:1.15}));after(2.05,()=>{if(!P.heal||P.dead)return;P.kits--;LS.s('kits',P.kits);P.hp=Math.min(P.hpMax,P.hp+P.hpMax*.65);snd.play('drink',.0)})}
// ---------- bottles and fire
const shots=[],fires=[];let fireA=null,fireL=null;
function toss(){if(P.bot<=0&&P.mol<=0||view.tk||view.ts||view.act||P.lock||P.dead||view.rl||P.heal)return;const mol=P.mol>0;if(mol)P.mol--;else P.bot--;if(mol)snd.play('lighter',.8);view.toss(()=>{cam.getWorldDirection(v0);const o=dyn[mol?'molT':'bottleT'];o.visible=true;o.position.copy(cam.position).addScaledVector(v0,.45);world.light(o.userData.sh,o.position.x,o.position.y,o.position.z,1);shots.push({o,mol,v:v0.clone().multiplyScalar(12.5).add(new THREE.Vector3(0,2.6,0)),t:0});snd.play('whoosh',.6)},mol?'molotov':'bottleG')}
function crash(x,y,z,n,mol){fx.shards(x,P.gy,z,true);if(Math.hypot(x-P.x,z-P.z)<1.95)P.brace=.52;snd.play('glass',1,{pos:{x,y,z},far:16});for(let i=0;i<16;i++)fx.add({x,y,z,vx:n.x*1.5+rnd(-1.6,1.6),vy:n.y*1.5+rnd(.2,2.2),vz:n.z*1.5+rnd(-1.6,1.6),g:8,dr:.7,s:rnd(.01,.028),a:.9,l:rnd(.4,.8),k:1,r:.22,gn:.42,b:.25});if(mol)ignite(x,world.groundY(x,z,P.gy),z);else{horde.noise(x,z,17);horde.nav?.flood('lure',x,z)}ch.onCrash?.(x,z,mol)}
function ignite(x,y,z){fires.push({x,y,z,t:0,n:0});snd.play('fire',1,{pos:{x,y:y+.4,z},far:14});fx.decal(0,x,y+.02,z,v1.set(0,1,0),2.2,0)}
function flyStep(dt){for(let i=shots.length-1;i>=0;i--){const s=shots[i],o=s.o;s.t+=dt;s.v.y-=9.8*dt;v1.copy(s.v).normalize();const l=s.v.length()*dt,h=world.ray(o.position,v1,l+.05);if(h||s.t>4||o.position.y<-4){const c=h&&[o.position.x+v1.x*h.t,o.position.y+v1.y*h.t+.03,o.position.z+v1.z*h.t];o.visible=false;shots.splice(i,1);if(h)crash(...c,h.n,s.mol);continue}o.position.addScaledVector(s.v,dt);o.rotation.x+=dt*9;o.rotation.z+=dt*5;if(s.mol)fx.add({x:o.position.x,y:o.position.y+.1,z:o.position.z,vy:.6,s:.05,gs:.1,a:.8,l:.25,k:0,add:1,r:1.4,gn:.6,b:.15})}
  let best=null,bd=1e9;for(let i=fires.length-1;i>=0;i--){const f=fires[i],L=9,R=2.3;f.t+=dt;if(f.t>L){fires.splice(i,1);continue}const k=cl((L-f.t)/2,0,1)*Math.min(1,f.t*3),d=Math.hypot(P.x-f.x,P.z-f.z);if(d<bd){bd=d;best=f}f.k=k;f.n+=dt*(q.fx?95:50)*k;while(f.n>1){f.n--;const a=rnd(0,6.28),r=Math.sqrt(Math.random())*R*.85,x=f.x+Math.cos(a)*r,z=f.z+Math.sin(a)*r;fx.add({x,y:f.y+.08,z,vy:rnd(.7,1.5),vx:rnd(-.15,.15),vz:rnd(-.15,.15),dr:.6,s:rnd(.20,.40),gs:-.20,a:.8,l:rnd(.45,.85),k:0,add:1,r:2.3,gn:.72,b:.12});if(Math.random()<.2)fx.add({x,y:f.y+.9,z,vy:rnd(.9,1.4),s:.25,gs:.5,a:.28,l:1.9,k:0,r:.03,gn:.028,b:.026})}
    f.d=(f.d||0)+dt;if(f.d>.25){f.d=0;for(const z of horde.list)if(!z.dead&&Math.hypot(z.x-f.x,z.z-f.z)<R&&Math.abs(z.y-f.y)<2.2){z.burn=Math.max(z.burn,3.5);if(z.state==='idle'){z.state='walk';z.on=null}}if(d<R*.8&&P.gy-f.y<.9&&!P.dead)hurt(4,f.x,f.z)}}
  if(fireL){fireL.intensity=best?best.k*(13+4*Math.sin(G.t*17)*Math.sin(G.t*7.3)):0;if(best)fireL.position.set(best.x,best.y+.9,best.z)}if(best&&!fireA)fireA=snd.loop('_fire',0);if(fireA){const v=best?best.k*.8/(1+bd*.12):0;fireA.set(v,.2);if(!best){fireA.stop();fireA=null}}}
function hurt(d,x,z){if(P.dead||P.god)return;P.hp-=d;P.hurt=1;P.hurtT=0;if(d>8){G.shake=1;snd.play('hurt',.8,{at:.06});jolt(.5,rnd(.5,1.0),rnd(-1.2,1.2),.3)}else{G.shake=Math.max(G.shake,.3);if(Math.random()<.3)snd.play('hurt',.5)}if(P.hp<=0)die()}
function act(){if(focus&&!view.tk&&!view.act&&P.mode!=='air'&&P.mode!=='climb'&&!P.dead&&G.state==='play'){const f=focus;focus=null;f.f()}}
// ---------- frame
function zones(){if(!world)return;ch.zones();}
let grass=null;
function step(dt){
  G.t+=dt;G.play+=dt;uni.uTime.value=G.t;for(let i=timers.length-1;i>=0;i--)if(G.t>=timers[i][0]){const f=timers[i][1];timers.splice(i,1);f()}talk(dt);G.wait?.();ch.step?.(dt);roomTick?.(dt);flyStep(dt);if(P.kits>3)P.kits=3;grabStep(dt);walkStep(dt);
  P.cd-=dt;autoload(dt);P.hurtT+=dt;P.hurt=Math.max(0,P.hurt-dt*.35);if(P.hurtT>6&&!P.dead&&P.hp<P.hpMax*.4)P.hp=Math.min(P.hpMax*.4,P.hp+dt*4);
  const k=inp.k,free=!P.lock&&!P.dead;let mx=0,my=0;if(free){mx=inp.mx+(k.KeyD?1:0)-(k.KeyA?1:0);my=inp.my+(k.KeyW?1:0)-(k.KeyS?1:0)}const ml=Math.hypot(mx,my);if(ml>1){mx/=ml;my/=ml}
  const run=free&&(inp.my>.93||k.ShiftLeft)&&my>.5&&!P.ads&&(!view.rl||P.item==='shotgun')&&!P.cr&&!P.heal,sp=(P.cr?(P.ads?.9:1.3):run?3.9*P.runMul:P.ads?1.25:2.15)*(P.heal?.6:1),s=Math.sin(P.yaw),c=Math.cos(P.yaw);P.run=run;P.want=my;const ak=1-Math.exp(-dt*(P.mode==='air'?1.6:10));
  P.vx=lerp(P.vx,(-s*my+c*mx)*sp,ak);P.vz=lerp(P.vz,(-c*my-s*mx)*sp,ak);
  if(P.mode&&!P.dead&&(free||P.mode!=='plat'))mv.step(dt);
  else if(free){v0.set(P.x+P.vx*dt,0,P.z+P.vz*dt);world.push(v0,.27,P.gy);ch.bounds(v0);for(const z of horde.list)if(!z.dead&&Math.abs(z.y-P.gy)<1){const dx=v0.x-z.x,dz=v0.z-z.z,d=Math.hypot(dx,dz);if(d<.55&&d>1e-3){v0.x+=dx/d*(.55-d)*.6;v0.z+=dz/d*(.55-d)*.6}}mv.guard(v0,dt);P.x=v0.x;P.z=v0.z;P.base=P.gy=world.groundY(P.x,P.z,P.gy);P.y=lerp(P.y,P.gy,1-Math.exp(-dt*14))}
  const v=Math.hypot(P.vx,P.vz)*(free&&P.mode!=='air'?1:0);// Only the view model reacts. Keep movement, firing, and hearing independent.
  P.effort=cl(P.effort+dt*(run&&v>2.35?.29:-.23),0,1);
  P.brace=Math.max(0,P.brace-dt);P.land=Math.max(0,P.land-dt*3.4);
  if((P.probe-=dt)<=0){
    P.probe=.105;P.wall=P.side=0;
    if(free&&P.item&&!P.ads){
      const block=(front,right)=>world.solidAt(P.x-s*front+c*right,P.z-c*front-s*right,P.gy+P.eye-.24);
      P.wall=block(.43,0)?1:block(view.long?.88:.66,0)?.63:0;
      P.side=Number(block(.24,.46))-Number(block(.24,-.46));
    }
  }
  P.step+=dt*v*(run?2.5:3.1);P.noise=v<.4?0:P.cr?1.1:run?13:P.ads?3:5;const f=P.step/Math.PI|0;if(f!==P.fs&&v>.4){P.fs=f;snd.play('step_'+ch.surface(P.x,P.gy,P.z),run?1:P.cr?.2:.55,{rate:run?1.06:.98})}
  const pressed=P.tapFire;P.tapFire=false;
  if((P.fire||pressed)&&free&&!view.tk&&!view.act&&!P.heal){if(GUNS[P.item]){if(pressed||!P.held||GUNS[P.item].auto&&P.ammo>0)shoot()}else if(P.item==='bar'&&view.swing())snd.play('whoosh',.75);P.held=P.fire}else P.held=false;
  if(opt.auto&&free&&!view.tk&&!view.act&&!P.heal&&GUNS[P.item]&&P.ammo>0&&P.cd<=(P.item==='pistol'?-.12:0)){cam.getWorldDirection(v0);const h=horde.hit(cam.position,v0,P.item==='shotgun'?8:P.item==='rifle'?20:14);if(h&&!h.z.dead&&h.z.state!=='idle'){const w=world.ray(cam.position,v0,h.t);if(!w)shoot()}}
  // focus
  let b=null,bd=1e9;if(free&&!queue.length&&!G.hold||free&&!G.hold)for(const i of items){if(i.r>1e8){if(!b){b=i;bd=5}continue}const dx=i.x-cam.position.x,dy=i.y-cam.position.y,dz=i.z-cam.position.z,d=Math.hypot(dx,dz);if(d>i.r||Math.abs(i.y-P.gy)>2)continue;cam.getWorldDirection(v0);const a=(dx*v0.x+dy*v0.y+dz*v0.z)/(Math.hypot(d,dy)+1e-6);if(a<(d<.7?.1:.55))continue;const w=d*.25+(1-a)*7;if(w<bd){bd=w;b=i}}
  focus=b;const e=$('act');if(b){if(e.dataset.l!==b.label){e.dataset.l=b.label;$('actl').textContent=b.label}e.hidden=false}else e.hidden=true;
  P.eyeH=P.eye;{const c=(G.lt=(G.lt||0)-dt)<0;if(c){G.lt=.22;const L=free&&P.mode!=='air'&&!view.act&&!view.tk&&!b?mv.ledge():null;if(!!L!==!!G.led){G.led=!!L;document.body.dataset.l=L?1:'';if(L&&(P.has.tip||0)<4){P.has.tip=(P.has.tip||0)+1;tip('Стрелка вверх: забраться','Пробел: забраться',4)}}}}
  horde.update(dt,P,G.t);for(const x of horde.ev.splice(0)){const o={pos:{x:x.z.x,y:x.z.y+1.4,z:x.z.z}};if(x.k==='moan')snd.play(x.loud?(x.z.run?'scream':'attack'):'groan',x.loud?1:.8,o);if(x.k==='scream')snd.play('scream',1,{...o,far:9});if(x.k==='yell'){snd.play('scream',1.5,{...o,far:26,rate:1.1});snd.play('siren',.30);G.shake=Math.max(G.shake,.6)}if(x.k==='burn'&&Math.random()<.4)fx.add({x:x.z.x+rnd(-.2,.2),y:x.z.y+rnd(.5,1.5),z:x.z.z+rnd(-.2,.2),vy:rnd(.6,1.2),s:rnd(.10,.2),gs:-.1,a:.8,l:.5,k:0,add:1,r:2.4,gn:.85,b:.18});if(x.k==='burnt'){P.kills++;snd.play('die',.9,{...o,far:7})}if(x.k==='swipe')snd.play('attack',.9,o);if(x.k==='step')snd.play('step_'+ch.surface(x.z.x,x.z.y,x.z.z),x.g||.5,{...o,far:3.5,rate:.86});if(x.k==='thud')snd.play('thud',1,{...o,far:6});if(x.k==='bite'&&!P.dead){snd.play('bite',1);hurt((x.z.type==='ls'?27:x.z.run?14:x.z.kind===3||x.z.kind===5?15:17)*rnd(.85,1.15))}}
  for(const n in dyn){const o=dyn[n],u=o.userData;if(u.sw){u.sw.t+=dt;const t=cl(u.sw.t/u.sw.T,0,1);o.rotation.y=lerp(u.sw.a,u.sw.b,ss(0,1,t));if(t>=1)u.sw=null}if(u.fall){const q=u.fall;q.t+=dt;q.vy-=9.8*dt;o.position.x+=q.vx*dt;o.position.y+=q.vy*dt;o.position.z+=q.vz*dt;o.rotation.x+=q.r*dt;const f0=q.y??7;if(o.position.y<f0+.02){o.position.y=f0+.02;o.rotation.x=Math.PI/2;snd.play('wood',.9,{pos:o.position,rate:.8});u.fall=null}}}
  if(P.flash>0){P.flash=Math.max(0,P.flash-dt*16);flash.intensity=P.flash*1.9}else{flash.intensity=view.torch&&!P.dead?.10*view.lup:0;flash.position.copy(cam.position).addScaledVector(cam.getWorldDirection(v0),.35);flash.position.y-=.1}fx.update(dt,null,P)}
function pose(dt,look){
  let x=P.x,y=P.y+P.eye,z=P.z,yaw=P.yaw,pit=P.pitch,rl=0;const v=Math.hypot(P.vx,P.vz)*(P.lock?0:1),am=Math.min(1,v/3);
  if(G.cam){const C=G.cam;C.t+=dt;const K=C.k;let i=0;while(i<K.length-2&&C.t>K[i+1][0])i++;const a=K[i],b=K[i+1],u=ss(a[0],b[0],C.t),m=j=>a[j]+(b[j]-a[j])*u;x=m(1);y=m(2);z=-m(3);let d=((b[4]-a[4]+Math.PI)%6.2832+6.2832)%6.2832-Math.PI;yaw=a[4]+d*u;pit=m(5);rl=m(6);P.x=x;P.z=z;if(C.t>=K[K.length-1][0]){P.mode='';P.cr=0;P.eye=1.62;C.end();P.base=P.gy}}
  if(P.ofs){pit+=P.ofs[0];rl+=P.ofs[1]}
  {const j=joltStep(dt);x+=Math.sin(yaw)*j[0];z+=Math.cos(yaw)*j[0];y-=j[3];pit+=j[1];rl+=j[2];const st=view.strain||0;if(st){x+=Math.sin(yaw)*.035*st;z+=Math.cos(yaw)*.035*st;pit+=.02*st+Math.sin(G.t*61)*.0016*st;rl+=Math.sin(G.t*47)*.002*st}}
  if(P.dead){P.dead+=dt;const u=cl(P.dead/.8,0,1);y=lerp(y,P.y+.28,u*u);rl+=u*u*1.1}
  G.shake=Math.max(0,G.shake-dt*4);const k=G.shake*G.shake;y+=Math.sin(P.step*2)*.022*am+Math.sin(G.t*1.5)*.004;x+=Math.cos(yaw)*Math.cos(P.step)*.012*am;z-=Math.sin(yaw)*Math.cos(P.step)*.012*am;
  cam.position.set(x,y,z);cam.rotation.set(pit+(Math.random()-.5)*k*.03,yaw+(Math.random()-.5)*k*.03,rl+Math.sin(P.step)*.003*am);const fv=cam.userData.f*(1-.16*view.ads)*(1+(P.run?.03:0));if(Math.abs(cam.fov-fv)>.05){cam.fov=lerp(cam.fov,fv,.3);cam.updateProjectionMatrix()}
  world.light(camSH,x,y-.1,z,dt?1-Math.exp(-dt*7):1);
  const ev=view.update(dt,{body:P,ads:P.ads,sprint:P.run,step:v*(P.run?2.5:3.1),v:am,vx:look[0],vy:look[1],asp:cam.aspect});if(ev===10)melee();if(ev===1)snd.play('magout',.8);if(ev===2)snd.play('magin',.9);if(ev===3)snd.play('slide',.9);if(ev===4){const n=Math.min((GUNS[P.item]?.mag||0)-P.ammo,P.res);P.ammo+=n;P.res-=n;view.empty=false}if(ev===5&&P.res>0&&P.ammo<6){P.ammo++;P.res--;view.empty=false;snd.play('magin',.7,{rate:1.25})}if(ev===6)snd.play('pump',.8);view.more=P.res>0&&P.ammo<6;
  if(view.torch&&(P.tn=(P.tn||0)+1)%5===1){cam.updateMatrixWorld();const w=world.ray(cam.position,cam.getWorldDirection(v0),6);P.td=G.walk?.42:w?w.t:6}P.tk=lerp(P.tk??1,cl((P.td??6)/2.6,.2,1),dt?1-Math.exp(-dt*9):1);
  {let n=P.td??6;const sx=-Math.sin(P.yaw),sz=-Math.cos(P.yaw);for(const z of horde.list)if(!z.dead){const dx=z.x-P.x,dz=z.z-P.z,d=Math.hypot(dx,dz);if(d<n&&(dx*sx+dz*sz)>d*.75)n=d}for(const s of world.solids)if(s[6]!=='off'&&P.gy+1.4<s[5]&&P.gy+1.4>s[4]){const X=P.x,Y=-P.z,dy=-sz,ta=(s[0]-X)/(sx||1e-6),tb=(s[1]-X)/(sx||1e-6),tc=(s[2]-Y)/(dy||1e-6),td=(s[3]-Y)/(dy||1e-6),t0=Math.max(Math.min(ta,tb),Math.min(tc,td)),t1=Math.min(Math.max(ta,tb),Math.max(tc,td));if(t0>0&&t0<t1&&t0<n)n=t0}P.tz=lerp(P.tz??6,n,1-Math.exp(-dt*7))}torch.intensity=view.torch&&!P.dead?P.tk*8*(.30+.70*ss(.2,3.0,P.tz))*(q.shadow?1:.3)*(view.tk?.torch0??(view.clip?1:view.lup)):0;cam.updateMatrixWorld();view.lens.getWorldPosition(v1);{const c=P.clk=lerp(P.clk||0,view.clip?1:0,1-Math.exp(-dt*8));if(c>.01)v1.lerp(v2.set(-.07,-.30,-.02).applyMatrix4(cam.matrixWorld),c)}cam.getWorldDirection(v0);torch.position.copy(v1).addScaledVector(v0,.04-cl(.85-(P.td??6),0,.5));torch.target.position.copy(cam.position).addScaledVector(v0,7);torch.target.updateMatrixWorld();
  zones();const zn=world.zoneAt(x,y,z);let t=ch.exposure(zn,z,x,y);if(torch.intensity>1&&!isOut(zn))t*=.86;post.glow=G.state==='play'?zn==='S'?.25:.42:.3;G.exp+=(t-G.exp)*(1-Math.exp(-dt*(t<G.exp?1.5:1.0)));if(!dt)G.exp=t;
  G.lid+=((G.open??1)-G.lid)*(1-Math.exp(-dt*5));G.blur=Math.max(0,G.blur-dt*.13);const u=post.u;u.uExp.value=G.exp;u.uLid.value=P.dead?1:G.lid;u.uBlur.value=G.blur;u.uHurt.value=cl(P.hurt+(1-P.hp/P.hpMax)*.7,0,1);u.uDead.value=cl(P.dead/1.6,0,1);u.uTime.value=G.t%100;u.uVel.value.set(-look[0]*.0042,look[1]*.0042);Object.assign(snd.ear,{x,y,z,yaw});let dg=0;for(const q of horde.list)if(!q.dead&&q.state!=='idle'&&q.d<13)dg=1;snd.update(dt,P.dead?1:cl((62-P.hp)/62,0,1),dg,ch.sound?.(zn)||zn,P.effort);
  $('am').textContent=P.ammo;{const b=P.mol||P.bot,B=document.body.dataset,g=GUNS[P.item]?1:'',k=P.kits>0?1:0,m=P.mol>0?1:'';if($('bn').textContent!=b)$('bn').textContent=$('kn').textContent=b;if(B.b!=(b>0?1:0))B.b=b>0?1:0;if(B.g!=g)B.g=g;if(B.k!=k)B.k=k;if(B.m!=m)B.m=m;if($('mn').textContent!=P.kits)$('mn').textContent=$('hn').textContent=P.kits;const h=P.kits>0&&P.hp<P.hpMax*.5?1:'';if(B.h!=h)B.h=h}$('rs').textContent=P.res;const it=P.item||'';if(document.body.dataset.i!==it)document.body.dataset.i=it;const aim=!!(P.ads&&GUNS[P.item]&&!view.rl);if(aim!==G.aim){G.aim=aim;$('aim').setAttribute('aria-pressed',String(aim))}const cr=P.cr?1:'';if(document.body.dataset.cr!=cr)document.body.dataset.cr=cr;document.body.dataset.p=ORD.filter(i=>P.has[i]).length>1?1:0;$('hpb').style.transform=`scaleX(${cl(P.hp/P.hpMax,0,1)})`;$('x').style.opacity=view.ads>.5||!it||P.lock?0:1}
let last=0,acc=[0,0],ft=16,ftT=0,resz=0,upAt=0,upW=25e3,lowAt=0;
function render(){r.info.reset();if(G.state!=='menu')dynShadow();post.render(scene,cam)}
let probeAfter=0,probeFrame=0;
function interruptProbe(){
  if(!probeAfter)return;
  adaptive.reset();probeAfter=0;
}
function frame(t){
  requestAnimationFrame(frame);
  const ms=t-last,dt=ms>0?Math.min(.05,ms/1000):.016;
  last=t;
  if(G.state==='load')return;
  const resized=resz;
  if(resized){resz=0;size()}
  if(G.state==='pause'||window.__stop){
    interruptProbe();
    if(resized)render();
    return;
  }
  let check=false;
  if(adaptive){
    if(G.state!=='play'||P.lock||document.hidden||ms<=0||ms>250)interruptProbe();
    else if(!probeAfter)probeAfter=t+1500;
    else check=t>=probeAfter&&!resized;
  }
  const timed=check&&!(probeFrame++%6),begin=timed?performance.now():0;
  const lk=[look.x,look.y];look.x*=.5;look.y*=.5;if(G.state==='play')step(dt);else if(G.state!=='menu')uni.uTime.value+=dt;pose(G.state==='menu'?dt*.0:dt,lk);if(G.state==='menu')menuCam(t/1000);else guide.step(dt);
  const work=timed?performance.now()-begin:-1;
  render();
  if(adaptive){
    if(check){
      const next=adaptive.record(t,ms,work,scale);
      if(scale!==next){scale=next;resz=1}
    }
    return;
  }

  ft=lerp(ft,dt*1000,.05);ftT+=dt;if(ftT>2.5){ftT=0;let s=scale;if(ft>21&&scale>q.min){s=Math.max(q.min,scale*.9);if(t-upAt<12e3)upW=Math.min(9e5,upW*2);lowAt=t}else if(ft<17.4&&scale<1&&t-Math.max(lowAt,upAt)>upW){s=Math.min(1,scale*1.06);upAt=t}if(Math.abs(s-scale)>.01){scale=s;resz=1}}}
function menuCam(t){view.R.visible=view.L.visible=false;ch.menu(t);cam.updateMatrixWorld();zones();post.u.uLid.value=1;torch.intensity=0;uni.uTime.value=t}
// ---------- input
let lock=()=>{},pausedAt=0;const full=setupFullscreen({APP,touch});
const look={x:0,y:0};function turn(dx,dy){const k=opt.sens*(P.ads?.55:1);if(P.lock)return;P.yaw-=dx*k;P.pitch=cl(P.pitch-dy*k,-1.45,1.4);look.x+=dx*22;look.y+=dy*22}
let releaseControls=()=>{};
{const pad=$('pad'),T={},F=$('fire'),S=$('stick');
  let st=null,fireId=null,mouseFire=false;
  // Keep the press edge until the next frame, even for a very short tap.
  const trigger=()=>{if(!P.fire&&!P.lock&&!P.dead)P.tapFire=true;P.fire=true};
  const release=cancel=>{P.fire=mouseFire||fireId!==null;if(cancel&&!P.fire)P.tapFire=false};
  releaseControls=()=>{
    st=fireId=null;mouseFire=false;S.hidden=true;F.classList.remove('on');
    for(const id in T)delete T[id];
    P.fire=P.tapFire=P.held=P.ads=false;
  };
  // Mouse chords generate mousedown/up for each button, pointerdown/up only for the first/last.
  pad.addEventListener('mousedown',e=>{
    if(G.state!=='play'||document.pointerLockElement!==pad)return;
    if(e.button===0){mouseFire=true;trigger()}else if(e.button===2)P.ads=true;else if(e.button===1)swap();
  });
  addEventListener('mouseup',e=>{
    if(e.button===0&&mouseFire){mouseFire=false;release(false)}
    if(e.button===2&&document.pointerLockElement===pad)P.ads=false;
  });
  pad.addEventListener('pointerdown',e=>{
    if(G.state!=='play')return;
    if(e.pointerType==='mouse'){if(document.pointerLockElement!==pad)lock();return}
    const b=e.target.closest?.('button');
    if(b&&b!==F)return;
    if(b===F){
      e.preventDefault();if(fireId!==null)return;
      fireId=e.pointerId;trigger();F.classList.add('on');
    }
    // The same thumb may drag off the fire button to look around.
    try{pad.setPointerCapture(e.pointerId)}catch{}
    if(!b&&e.clientX<innerWidth*.42&&!st){st={id:e.pointerId,x:e.clientX,y:e.clientY};S.hidden=false;S.style.left=e.clientX+'px';S.style.top=e.clientY+'px';S.firstElementChild.style.transform=''}else T[e.pointerId]=[e.clientX,e.clientY]});
  pad.addEventListener('pointermove',e=>{if(e.pointerType==='mouse'){if(document.pointerLockElement===pad)turn(e.movementX*.0022,e.movementY*.0022);return}
    if(st&&e.pointerId===st.id){let x=(e.clientX-st.x)/52,y=(e.clientY-st.y)/52;const l=Math.hypot(x,y);if(l>1){x/=l;y/=l}inp.mx=Math.abs(x)<.08?0:x;inp.my=Math.abs(y)<.08?0:-y;S.firstElementChild.style.transform=`translate(${x*35}px,${y*35}px)`}
    const p=T[e.pointerId];if(p){turn((e.clientX-p[0])*.0052,(e.clientY-p[1])*.0052);p[0]=e.clientX;p[1]=e.clientY}});
  const up=e=>{
    if(e.pointerType==='mouse')return;
    if(e.pointerId===fireId){fireId=null;F.classList.remove('on');release(e.type!=='pointerup')}
    if(st&&e.pointerId===st.id){st=null;inp.mx=inp.my=0;S.hidden=true}
    delete T[e.pointerId];
  };
  for(const event of ['pointerup','pointercancel'])addEventListener(event,up,true);
  pad.addEventListener('lostpointercapture',e=>{if(e.target===pad)up(e)});
  addEventListener('blur',clearIn);
  const tap=(i,f)=>$(i).addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();f()});tap('aim',()=>{P.ads=!P.ads});tap('rel',reload);tap('swp',()=>swap());tap('act',act);tap('tor',()=>{if(P.has.torch){view.torch=!view.torch;snd.play('click',.7)}});tap('bot',()=>{if(ch.throws)toss()});tap('med',heal);tap('jmp',()=>mv.jump());tap('crc',()=>mv.crouch());
  addEventListener('keydown',e=>{if(e.repeat)return;inp.k[e.code]=1;if(G.state!=='play')return;if(e.code==='KeyE')$('photo').hidden?act():$('phn').click();if(e.code==='KeyR')reload();if(e.code==='KeyQ')swap();if(e.code==='KeyF'&&P.has.torch){view.torch=!view.torch;snd.play('click',.7)}if(e.code==='KeyG'&&ch.throws)toss();if(e.code==='KeyH')heal();if(e.code==='Space'){e.preventDefault();mv.jump()}if(e.code==='KeyC'||APP&&e.code==='ControlLeft')mv.crouch();{const n=['Digit1','Digit2','Digit3','Digit4'].indexOf(e.code);if(n>=0)swap(ORD[n])}if(e.code==='Escape'||e.code==='KeyP')pause()});
  // computer: the pointer belongs to the game while it runs
  if(!touch){lock=()=>{if(document.pointerLockElement!==pad)try{pad.requestPointerLock({unadjustedMovement:true})?.catch?.(()=>{try{pad.requestPointerLock()?.catch?.(()=>{})}catch{}})}catch{}};let had=false;document.addEventListener('pointerlockchange',()=>{const on=document.pointerLockElement===pad;document.body.classList.toggle('lk',on);if(had&&!on&&G.state==='play')pause();had=on});let wt=0;pad.addEventListener('wheel',e=>{if(G.state==='play'&&performance.now()-wt>160){wt=performance.now();swap(null,e.deltaY<0)}},{passive:true});
    let ps='';new MutationObserver(()=>{const st=document.body.dataset.s;if(st===ps)return;ps=st;if(st==='play')lock();else if(document.pointerLockElement)document.exitPointerLock()}).observe(document.body,{attributes:true,attributeFilter:['data-s']});
    addEventListener('keydown',e=>{if(e.code==='Escape'&&G.state==='pause'&&!e.repeat&&document.body.dataset.s==='pause'&&performance.now()-pausedAt>250)resume();if(!APP&&(e.code==='F11'||e.code==='Enter'&&e.altKey)){e.preventDefault();full()}})}
  addEventListener('keyup',e=>inp.k[e.code]=0);
  for(const t of['touchstart','touchmove','gesturestart','dblclick','contextmenu'])document.addEventListener(t,e=>{if(G.state==='play'&&!e.target.closest?.('.ui,#pz,#photo'))e.preventDefault()},{passive:false})}
function clearIn(){releaseControls();inp.mx=inp.my=0;inp.k={}}
function pause(){if(G.state!=='play')return;pausedAt=performance.now();G.state='pause';clearIn();document.body.dataset.s='pause';$('ph2').textContent='Пауза';$('quit').hidden=false;snd.c?.suspend?.()}
function resume(){if($('set').dataset.m){delete $('set').dataset.m;G.state='menu';document.body.dataset.s='menu';return}G.state='play';document.body.dataset.s='play';snd.c?.resume?.();last=performance.now()}
function start(cp){snd.start();if(!cp){G.play=0;P.kills=P.heads=0;G.box=0;G.bath=false;G.told=0}reset(cp)}
function chapter(n){LS.s('ch',n);LS.s('go',document.body.dataset.s==='end'?1:0);location.reload()}
$('pz').addEventListener('pointerup',e=>{e.preventDefault();pause()});$('go').onclick=()=>start(+LS.g(CK('cp'),0));$('new').onclick=()=>start(0);$('res').onclick=resume;$('quit').onclick=()=>{snd.c?.resume?.();ch.quit?.();start(0)};for(const b of document.querySelectorAll('[data-ch]'))b.onclick=()=>chapter(+b.dataset.ch);$('again').onclick=()=>start(+LS.g(CK('cp'),0));$('re').onclick=()=>start(0);
$('opt').onclick=()=>{$('set').dataset.m=1;$('ph2').textContent='Настройки';$('quit').hidden=true;document.body.dataset.s='pause';G.state='pause'};
function autoHint(){if(touch)$('autoHint').textContent=opt.auto?'Наведите прицел на нападающего для автоогня.':'Для выстрела нажмите на большую круглую кнопку.'}
autoHint();
$('sens').value=opt.sens;$('sens').oninput=e=>{opt.sens=+e.target.value;LS.s('sens',opt.sens)};$('auto').checked=opt.auto;$('auto').onchange=e=>{opt.auto=e.target.checked;autoHint();LS.s('auto',opt.auto?1:0)};$('fov').value=opt.fov;$('fov').oninput=e=>{opt.fov=+e.target.value;LS.s('fov',opt.fov);size()};$('fs').onclick=full;if(APP){document.documentElement.classList.add('app');for(const b of document.querySelectorAll('.quit'))b.onclick=()=>APP.quit()}$('voi').checked=opt.voice;$('voi').onchange=e=>{opt.voice=e.target.checked;LS.s('voice',opt.voice?1:0)};$('cn').checked=opt.cin;$('cn').onchange=e=>{opt.cin=e.target.checked;LS.s('cin',opt.cin?1:0);post.u.uCin.value=opt.cin?1:0;if(G.state!=='load')render()};$('nv').checked=opt.nav;$('nv').onchange=e=>{opt.nav=e.target.checked;LS.s('nav',opt.nav?1:0);if(guide)guide.on=opt.nav};
$('gq').value=auto?'auto':tier;
$('qualityHint').hidden=!auto;
$('gq').onchange=e=>{$('qualityHint').hidden=e.target.value!=='auto';if(e.target.value==='auto')resetProfile(LS);LS.s('q',e.target.value);$('rl').hidden=false};$('rl').onclick=()=>location.reload();document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});addEventListener('resize',()=>{interruptProbe();resz=1});
// ---------- boot
async function grassMesh(){const l=await json(world.dir+'grass.json'),n=l.length*q.grass|0,g=new THREE.BufferGeometry(),pv=[],uv=[],ix=[],nm=[],nd=[],vc=[];for(let k=0;k<3;k++){const a=k*Math.PI*2/3,c=Math.cos(a)/2,s=Math.sin(a)/2,u=-s*.24,w=c*.24,o=k*4;pv.push(-c+u,0,-s+w,c+u,0,s+w,c+u,1,s+w,-c+u,1,-s+w);uv.push(0,0,1,0,1,1,0,1);for(let i=0;i<4;i++){nm.push(0,1,0);nd.push(-s*2,c*2);const v=i<2?70:135;vc.push(v,v,v,255)}ix.push(o,o+1,o+2,o,o+2,o+3)}g.setAttribute('position',new THREE.Float32BufferAttribute(pv,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setAttribute('normal',new THREE.Float32BufferAttribute(nm,3));g.setAttribute('nd',new THREE.Float32BufferAttribute(nd,2));g.setIndex(ix);g.setAttribute('vc',new THREE.Uint8BufferAttribute(vc,4,true));
  const m=patch(new THREE.MeshStandardMaterial({map:world.T.e_plants.d,alphaTest:.4,alphaToCoverage:!!q.msaa,side:THREE.DoubleSide,roughness:.9}),'leaf',{sh:world.zoneSH(ch.lawn||'Y'),key:'g',vHead:'attribute float kd;attribute vec2 nd;varying float vK;',vBody:'vK=kd;transformed.xz+=kd>2.5?nd*(uv.y*.46-.17):nd*uv.y*(kd>1.5?.30:.17);vec3 nearFoot=instanceMatrix[3].xyz-cameraPosition;float bend=uv.y*max(0.,1.-dot(nearFoot.xz,nearFoot.xz)*1.35)*step(abs(nearFoot.y),2.1);transformed.xz+=vec2(dot(nearFoot.xz,instanceMatrix[0].xz),dot(nearFoot.xz,instanceMatrix[2].xz))*.52*bend;transformed.y-=bend*.23;',fHead:'varying float vK;',fMap:''});const old=m.onBeforeCompile;m.onBeforeCompile=s=>{old(s);s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>','').replace('diffuseColor.rgb*=vC;','diffuseColor*=texture2D(map,vec2((vMapUv.x*.98+.01+vK)*.25,vMapUv.y));diffuseColor.rgb*=vC;')};
  const M=new THREE.Matrix4(),Qn=new THREE.Quaternion(),up=new THREE.Vector3(0,1,0),til=new Map(),grp=new THREE.Group();for(let i=0;i<n;i++){const i0=i*(l.length/n)|0,b=l[i0],a=i&&((i-1)*(l.length/n)|0)===i0?[...b.slice(0,6),1]:b;if(CN>=2&&a[0]<-108&&insideGreenhouse(a[0],-a[1]))continue;const k=(a[0]/14|0)+','+(a[1]/14|0);til.get(k)?.push(a)??til.set(k,[a])}
  for(const L of til.values()){const o=new THREE.InstancedMesh(g.clone(),m,L.length),kd=new Float32Array(L.length);L.forEach(([x,y,z,a,sc,k,jt],i)=>{if(jt){const f=i*2.4,e=.18+.22*((i*.618)%1);x+=Math.cos(f)*e;y+=Math.sin(f)*e;a+=f;sc*=.72+.3*((i*.381)%1)}const h=[.62,1.2,.8,.42][k]*sc,w=[1.25,1.45,1.05,.85][k]*sc;kd[i]=k;M.compose(v0.set(x,z-.02,-y),Qn.setFromAxisAngle(up,a),v1.set(w,h,w));o.setMatrixAt(i,M)});o.geometry.setAttribute('kd',new THREE.InstancedBufferAttribute(kd,1));o.computeBoundingSphere();o.receiveShadow=true;grp.add(o)}scene.add(grp);return grp}
let dust;
function mkDust(rays){
  // Reuse part of the existing dust budget for motes in the window shafts.
  // Negative packed heights mark fixed points, positive ones follow the torch.
  const n=q.fx?384:128,a=new Float32Array(n*3);
  const fixed=rays.length?Math.floor(n*.46):0;
  for(let j=0;j<n;j++){
    const i=j*3;
    if(j<fixed){
      const {O,D,W,height}=rays[j%rays.length],u=rnd(-.78,.78),v=rnd(.09,.69);
      a[i]=O[0]+D[0]*v+W[0]*u;
      a[i+1]=-(3+O[1]+D[1]*v+height*rnd(-.32,.32));
      a[i+2]=O[2]+D[2]*v+W[2]*u
    }else{
      a[i]=Math.random();a[i+1]=Math.random();a[i+2]=Math.random()
    }
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(a,3));
  const m=new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
    uniforms:{t:uni.uTime,c:{value:new THREE.Vector3()},d:{value:new THREE.Vector3()},k:{value:0},px:{value:900}},
    vertexShader:`
      uniform float t,k,px;uniform vec3 c,d;varying float a;
      void main(){
        vec3 p=position;
        if(p.y<0.){
          p.y=-3.-p.y;
          float drift=sin(t*.65+p.z*32.);
          p+=vec3(.071*drift,.12*sin(t*.47+p.x*54.),.034*drift);
          vec3 ray=p-c;
          a=(.024+.019*drift)*(1.-smoothstep(13.,43.,dot(ray,ray)));
          if(a<=0.){gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=1.;return;}
        }else{
          p*=vec3(5.,2.8,5.);
          p+=vec3(sin(t*.21+position.y*40.)*.3+t*.03,sin(t*.17+position.x*50.)*.2-t*.012,cos(t*.19+position.z*44.)*.3);
          p=mod(p-c+vec3(2.5,1.4,2.5),vec3(5.,2.8,5.))+c-vec3(2.5,1.4,2.5);
          vec3 q=p-c;float l=length(q);float s=dot(q/max(l,.001),d);
          a=(k*smoothstep(.86,.985,s)*1.4/(.5+l*l)+.0007)*smoothstep(.15,.5,l);
        }
        vec4 v=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;
        gl_PointSize=clamp(px*.0028/max(-v.z,.01),1.,4.);
      }`,
    fragmentShader:`varying float a;void main(){
      vec2 q=gl_PointCoord-.5;
      gl_FragColor=vec4(vec3(1.,.93,.82)*a*(1.-smoothstep(.01,.25,dot(q,q))),1.);
    }`
  });
  dust=new THREE.Points(g,m);dust.frustumCulled=false;dust.renderOrder=45;
  dust.onBeforeRender=()=>{
    m.uniforms.c.value.copy(cam.position);cam.getWorldDirection(m.uniforms.d.value);
    m.uniforms.k.value=torch.intensity/8*.15;m.uniforms.px.value=H
  };
  scene.add(dust)
}
// several parts that lie in the world as one thing
function group(name,parts){const g=new THREE.Group(),sh=newSH(),hi={value:0};for(const p of parts)g.add(world.prop(p,sh,{hi}));g.userData.sh=sh;g.userData.hi=hi;glows.push(g);scene.add(g);dyn[name]=g;return g}
const KIT={grip:[[.0,.254,.0],[-1,0,0],[0,-1,.1]],hold:{p:[.10,-.30,-.42],r:[.1,.35,0]}};
// a first-aid box that is carried along
function medkit(id,x,yb,y,ry=0){const n='kit_'+id;let o=dyn[n];if(!o){o=put('medkit',x,y,yb,ry);dyn[n]=o}o.visible=true;pos(o,x,y,yb,ry);const h=world.ray(v0.set(x,y+.45,-yb).clone(),v1.set(0,-1,0).clone(),2.2);if(h)o.position.y=y+.45-h.t;world.light(o.userData.sh,x,o.position.y+.3,-yb,1);item(id,x,o.position.y+.14,yb,'Взять аптечку',()=>takeKit(id,o),{r:1.9,hl:n})}
function takeKit(id,o,f){if(!f&&P.kits>=3)return tip('Больше трёх аптечек не унести','Больше трёх аптечек не унести',3);drop(id);grab({src:o,n:'medkit',pose:'bar',grip:KIT.grip,at:[0,.2,0],hold:KIT.hold,to:'pocket',regoal:1,snd:'take',look:.35,done(){if(f)return f();P.kits=Math.min(3,P.kits+1);snd.play('pocket',.6);tip('Аптечка: кнопка с крестом','H: перевязаться',5)}})}
// petals on the ground: places [x,north]
function petals(T,z,gy){const g=world.prop('petal',world.zoneSH(z)).children[0],I=new THREE.InstancedMesh(g.geometry,g.material,T.length*4),M=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler();let k=0;for(const[x,y]of T)for(let i=0;i<4;i++){const s=rnd(1.3,2.1);M.compose(v0.set(x+rnd(-.35,.35),gy(x,-y,0)+.03,-y+rnd(-.3,.3)),q.setFromEuler(e.set(rnd(-.25,.25),rnd(0,6.28),rnd(-.25,.25))),v1.set(s,s,s));I.setMatrixAt(k++,M)}I.frustumCulled=false;scene.add(I);return I}
function card(a,b){const e=$('card');e.innerHTML='';const s=document.createElement('small'),h=document.createElement('b');s.textContent=a;h.textContent=b;e.append(s,h);e.className='';e.offsetWidth;e.className='on'}
// one of two improvements
function choose(title,k,A,B,f){G.state='pause';document.body.dataset.s='up';clearIn();$('upt').textContent=title;const c=$('up').querySelectorAll('button');[A,B].forEach((q,i)=>{c[i].innerHTML='';const b=document.createElement('b'),s=document.createElement('span');b.textContent=q[1];s.textContent=q[2];c[i].append(b,s);c[i].onclick=()=>{LS.s(k,q[0]);G.state='play';document.body.dataset.s='play';last=performance.now();f(q[0])}})}
// Inspect a paper clue, turn it over and put it away
function photo(a,b,f,wide){P.lock=1;document.body.classList.add('ph');const e=$('photo'),im=$('ph').querySelectorAll('img');im[0].src=a;im[1].src=b;im[0].alt='План рассадки на выпускном. Паша и Лена сидят рядом';im[1].alt='Записка Павла о встрече на трубах';$('ph').classList.toggle('wide',!!wide);e.hidden=false;e.className='';requestAnimationFrame(()=>e.className='in');let k=0;$('phn').textContent='Перевернуть';$('ph').onclick=$('phn').onclick=()=>{if(++k===1){e.classList.add('flip');snd.play('paper',.8);$('phn').textContent='Убрать';f(1)}else{e.className='';setTimeout(()=>{e.hidden=true;$('phn').textContent='Перевернуть'},350);P.lock=0;snd.play('pocket',.7);document.body.classList.remove('ph');$('ph').onclick=$('phn').onclick=null;f(2)}}}
async function boot(){LS.s('loading',1);document.body.dataset.c=CN;let n=0;const dir=CN===1?'data/':`data/c${CN}/`,[mod,meta]=await Promise.all([import(`./ch${CN}.js`),json(dir+'meta.json')]),tot=meta.total+(q.hd?26e6:0),prog=k=>{n+=k;const p=Math.min(1,n/tot);$('bar').style.transform=`scaleX(${p})`;$('pct').textContent=Math.round(p*100)+'%'};
  const sl=snd.load(CN,prog);world=new World(scene,r,q);world.dir=dir;ch=mod.default(E);if(ch.sun){SD.set(...ch.sun.d).normalize();sun.color.setRGB(...ch.sun.c);uni.uSD.value.copy(SD);post.sun.copy(SD);sun.position.copy(SD).multiplyScalar(60)}if(ch.fog){scene.fog.color.setRGB(ch.fog[0],ch.fog[1],ch.fog[2]);scene.fog.density=ch.fog[3]}if(CN===4){fireL=new THREE.PointLight(0xff8a35,0,17,1.6);scene.add(fireL)}world.bvh=ch.bvh;for(const k of['zoneAt','groundY'])world[k]=ch[k];await world.load(prog);for(const z of ch.zoneList)await world.zone(z,prog);
  world.solids=world.solids.map(s=>[...s,'']);world.solids.push(...ch.solids);snd.occ=(p,e)=>Math.abs(p.y-e.y)>2.2?1:world.clearLine(p.x,p.y-1,p.z,e.x,e.y-1,e.z)?0:.8;
  horde=new Horde(scene,world,r,q);horde.fires=fires;await horde.load(prog,ch.kinds);view=new View(cam,world,camSH);view.exposure=post.u.uExp;await view.load(r,q,prog);fx=new Fx(scene,world);
  for(const p of ch.props)put(p,0,0,0);if(ch.throws){dyn.bottleT=put('bottleG',0,-50,0);dyn.molT=put('molotov',0,-50,0)}for(const n in ch.groups||{})group(n,ch.groups[n]);if(ch.pistol)group('pistolW',['pistol','slide','mag']);
  const T=await tex(r,ch.sky||'tex/sky.webp',{max:q.tex*2,wrap:true,flip:true},prog);const sky=new THREE.Mesh(new THREE.SphereGeometry(380,48,24),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,uniforms:{t:{value:T}},vertexShader:'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position=p.xyww;}',fragmentShader:'uniform sampler2D t;varying vec3 d;void main(){vec3 n=normalize(d);vec2 u=vec2(atan(n.z,n.x)/6.28318,asin(clamp(n.y,-1.,1.))/3.14159+.5);gl_FragColor=vec4(textureLod(t,vec2(fract(u.x),u.y),0.).rgb*vec3(1.75,1.72,1.7),1.);}'}));sky.frustumCulled=false;sky.renderOrder=-10;scene.add(sky);
  await world.textures(new Set(['e_plants']),prog);grass=await grassMesh();await ch.boot?.();addRoad(E);snd.route(CN);roomTick=dressRooms(E);if(CN<=2)dressYards(E);if(CN===4)dressStreets(E);const rays=sunlight(E);guide=new Guide(E);guide.on=opt.nav;guide.way=ch.ways();mkDust(rays);size();await sl;
  // compile everything once behind the loading screen
  for(const z in world.zones)world.zones[z].visible=true;ch.kinds.forEach((k,i)=>horde.spawn(ch.warm[0]+i*.4,ch.warm[2],{kind:k,y:ch.warm[1]}));view.R.visible=view.L.visible=true;view.hands.forEach(h=>h.g.visible=true);view.all(true);if(r.compileAsync)await r.compileAsync(scene,cam).catch(()=>{});horde.clear();view.all(false);view.hands.forEach(h=>h.g.visible=false);view.equip(null);
  sun.shadow.needsUpdate=true;G.state='menu';const cp=+LS.g(CK('cp'),0);$('new').hidden=!cp;$('go').textContent=cp?'Продолжить':'Начать главу';$('go').disabled=false;for(const b of $('chs').children)if(+b.dataset.ch===CN)b.setAttribute('aria-current','true');$('opt').hidden=false;$('ld').hidden=true;$('tier').textContent=(auto&&touch?'Авто · ':'Графика: ')+NAMES[tier]+(APP&&APP.mods.length?'. Рядом найден мод: '+APP.mods[0]:'');APP?.log?.('ready '+tier+' '+W+'x'+H+' '+r.getContext().getParameter(r.getContext().getExtension('WEBGL_debug_renderer_info')?.UNMASKED_RENDERER_WEBGL||7937));document.body.dataset.s='menu';requestAnimationFrame(()=>{menuCam(0);render();LS.s('loading',0)});window.__n=n}
r.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();$('msg').hidden=false;$('msg').firstElementChild.textContent=touch?'Телефону не хватило памяти. Перезапустите игру, графика станет легче.':'Видеокарта прервала работу. Перезапустите игру.';LS.s('loading',1)});
const E={petals,talking:()=>!!line||queue.length>0,quiet(){queue.length=0;line=null},medkit,takeKit,get EK(){return ORD},away,group,hurt,heal,toss,ignite,fires,GUNS,card,choose,photo,swap,CN,tip,THREE,jolt,mv,approach,fixDyn(l){for(const n of l)if(!dyn[n].userData.sh)throw new Error(n)},$,cl,rnd,lerp,ss,LS,P,G,q,cam,scene,sun,snd,after,say,radioLine,goal,item,drop,has,solid,pos,put,check,grab,door,end,inp,opt,SD,post,uni,newSH,chapter,queue:o=>queue.push(o),get world(){return world},get horde(){return horde},get view(){return view},get fx(){return fx},get dyn(){return dyn},get grass(){return grass},get timers(){return timers},get items(){return items},get focus(){return focus},get ch(){return ch},props:glows};
window.__g={E,GUNS,reload2:()=>{reload();return 1},heal,toss,get guide(){return guide},get ch(){return ch},snd,P,G,q,start,reset,act,step,pose,render,swap,shoot,turn,inp,scene,cam,r,post,torch,dyn,get items(){return items},get focus(){return focus},get world(){return world},get horde(){return horde},get view(){return view},get sub(){return line},get timers(){return timers}};
requestAnimationFrame(frame);boot().catch(e=>{console.error(e);$('msg').hidden=false;$('msg').firstElementChild.textContent='Не удалось загрузить: '+e.message});
