import * as THREE from 'three';
import{World,uni,loadTex,patch,loadPacks,dropPacks}from'./world.js';import{Post}from'./post.js';import{Horde}from'./zombies.js';import{Weapon}from'./weapon.js';import{Fx}from'./fx.js';import{Sound}from'./audio.js';
const $=i=>document.getElementById(i),clamp=(x,a,b)=>x<a?a:x>b?b:x,rnd=(a,b)=>a+Math.random()*(b-a),ls={get(k,d){try{return JSON.parse(localStorage.getItem('enka.'+k))??d}catch{return d}},set(k,v){try{localStorage.setItem('enka.'+k,JSON.stringify(v))}catch{}}};
const touch=matchMedia('(pointer:coarse)').matches||'ontouchstart'in window,TOTAL=23659346;
const Q={high:{texMax:2048,aniso:8,px:1.55e6,msaa:4,treeNear:20,treeFar:68,propFar:24,draw:1,shadow:2048,maxZ:14,grass:1500,corpses:9},eco:{texMax:512,aniso:2,px:.85e6,msaa:2,treeNear:0,treeFar:38,propFar:12,draw:.7,shadow:1024,maxZ:9,grass:500,corpses:5}};
// if the previous load never finished (the system closed the tab for memory), start in the light mode
const crashed=ls.get('boot',0);let mode=ls.get('q','auto'),tier=mode==='eco'||(mode==='auto'&&crashed)?'eco':'high';const q=Q[tier];ls.set('boot',1);
const S={sens:ls.get('sens',1),auto:ls.get('auto',false),best:ls.get('best',0)};
let r,scene,cam,cullCam,world,post,horde,gun,fx,sun,flash,lamp,grass;const snd=new Sound();
const P={x:-163,z:-143,y:1.6,yaw:3.3,pitch:0,cy:3.3,cp:0,vx:0,vz:0,hp:100,ammo:30,res:150,ads:false,fire:false,cd:0,step:0,hurt:0,hurtT:9,dead:0,kick:0,kills:0,heads:0,shots:0,land:0};
const G={state:'load',wave:0,left:0,rest:3,spawnT:0,t:0,score:0};
const inp={mx:0,my:0,lx:0,ly:0,sprint:false,keys:{}};
let W=1,H=1,scale=1,ema=16,perfT=0,got=0;
const prog=n=>{got+=n;const k=Math.min(1,got/TOTAL);$('bar').style.transform=`scaleX(${k})`;$('pct').textContent=Math.round(k*100)+'%'};
function size(){const w=innerWidth,h=innerHeight,dpr=Math.min(devicePixelRatio||1,3);let px=w*h*dpr*dpr;const k=Math.sqrt(Math.min(1,q.px/px))*dpr*scale;W=Math.max(320,Math.round(w*k));H=Math.max(240,Math.round(h*k));r.setSize(W,H,false);post.size(W,H,q.msaa);
  const a=w/h;cam.aspect=cullCam.aspect=a;const hf=clamp(108-(2.17-a)*14,62,108)*Math.PI/180;P.fov=clamp(2*Math.atan(Math.tan(hf/2)/a)*180/Math.PI,58,82);cullDirty=true;frame.p=null}
let cullDirty=true,lastC=new THREE.Vector3(1e9,0,0),lastY=0,lastP=0,lastS=new THREE.Vector3(1e9,0,0);
const fr=new THREE.Frustum(),m4=new THREE.Matrix4(),RC=new THREE.Raycaster(),tmp=new THREE.Vector3(),aim=new THREE.Vector3(),v0=new THREE.Vector3(),v1=new THREE.Vector3(),up=new THREE.Vector3(0,1,0);
async function boot(){
  r=new THREE.WebGLRenderer({canvas:$('c'),antialias:false,powerPreference:'high-performance',stencil:false,depth:false});r.autoClear=false;r.shadowMap.enabled=true;r.shadowMap.type=THREE.PCFShadowMap;r.shadowMap.autoUpdate=false;r.info.autoReset=false;
  $('c').addEventListener('webglcontextlost',e=>{e.preventDefault();ls.set('boot',1);$('msg').hidden=false;$('msg').querySelector('p').textContent='Телефон освободил видеопамять. Перезапустите: игра откроется в облегчённом режиме.'});
  scene=new THREE.Scene();cam=new THREE.PerspectiveCamera(66,2,.045,440);cam.rotation.order='YXZ';cullCam=cam.clone();scene.add(cam);post=new Post(r);size();
  await loadPacks(['data/a.bin','data/b.bin','data/c.bin'],prog);$('pct').textContent='распаковка';await new Promise(f=>setTimeout(f,30));
  const sky=await loadTex(r,'tex/sky.webp',{repeat:false,flip:true});sky.mapping=THREE.EquirectangularReflectionMapping;const pm=new THREE.PMREMGenerator(r);scene.environment=pm.fromEquirectangular(sky).texture;pm.dispose();
  scene.background=sky;scene.backgroundIntensity=1.45;scene.environmentIntensity=1.2;scene.fog=new THREE.FogExp2(0xb4b8b8,.0056);
  sun=new THREE.DirectionalLight(0xffdfb4,3.1);sun.castShadow=true;sun.shadow.mapSize.set(q.shadow,q.shadow);const c=sun.shadow.camera;c.left=c.bottom=-46;c.right=c.top=46;c.near=1;c.far=230;sun.shadow.bias=-.0006;sun.shadow.normalBias=.05;scene.add(sun,sun.target);
  flash=new THREE.PointLight(0xffb060,0,14,1.8);scene.add(flash);
  world=new World(scene,r,q);horde=new Horde(scene,world,r,q);gun=new Weapon(cam);
  await world.load('');await Promise.all([horde.load(''),gun.load(r,'',q)]);dropPacks();
  fx=new Fx(scene,world);makeGrass();makeCrates();for(let k=0;k<4;k++){const z=horde.spawn(P.x+k,P.z-300,{kind:k});horde.free(z)}
  $('pct').textContent='сборка сцены';await new Promise(f=>setTimeout(f,30));
  reset();view(0);shadow();cull();
  const z=[0,1,2,3].map(k=>horde.spawn(P.x+Math.sin(P.yaw)*-8+k*.6,P.z-Math.cos(P.yaw)*8,{kind:k}));if(r.compileAsync)await r.compileAsync(scene,cam).catch(()=>{});post.render(scene,cam);z.forEach(a=>horde.free(a));
  ls.set('boot',0);G.state='menu';document.body.dataset.s='menu';$('go').disabled=false;$('opt').hidden=false;$('go').textContent='Выйти на дежурство';$('ld').hidden=true;$('tier').textContent=tier==='eco'?'Облегчённый режим':'Высокое качество';
  let t0=performance.now();const loop=t=>{requestAnimationFrame(loop);const dt=Math.min(.05,(t-t0)/1000);const raw=t-t0;t0=t;if(document.hidden)return;frame(dt,raw)};requestAnimationFrame(loop);
}
function makeGrass(){ // blades follow the player, only on lawns
  const pos=[],nor=[],ao=[],col=[],ix=[];let n=0;for(let b=0;b<9;b++){const a=Math.random()*6.28,d=Math.random()*.15,x=Math.cos(a)*d,z=Math.sin(a)*d,h=rnd(.055,.15),w=rnd(.0035,.006),q=Math.random()*3.14,lx=Math.cos(q)*w,lz=Math.sin(q)*w,bx=rnd(-.05,.05),bz=rnd(-.05,.05),c=rnd(.75,1.2),y=Math.random()<.3;
    const C=y?[.36*c,.31*c,.16*c]:[.16*c,.21*c,.075*c];[[x-lx,0,z-lz,.35],[x+lx,0,z+lz,.35],[x+bx*.35+lx*.7,h*.6,z+bz*.35+lz*.7,.85],[x+bx*.35-lx*.7,h*.6,z+bz*.35-lz*.7,.85],[x+bx,h,z+bz,1.15]].forEach(v=>{pos.push(v[0],v[1],v[2]);nor.push(0,1,0);ao.push(v[3]);col.push(...C)});ix.push(n,n+1,n+2,n,n+2,n+3,n+3,n+2,n+4);n+=5}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));g.setAttribute('aAo',new THREE.Float32BufferAttribute(ao,1));g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));g.setIndex(ix);
  const m=new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:.9,envMapIntensity:.55});patch(m,'blade');grass=new THREE.InstancedMesh(g,m,q.grass);grass.frustumCulled=false;grass.receiveShadow=true;grass.count=0;scene.add(grass);grass.userData.x=1e9}
function moveGrass(){const u=grass.userData;if(Math.hypot(P.x-u.x,P.z-u.z)<1.5)return;u.x=P.x;u.z=P.z;const R=tier==='eco'?9:15,st=Math.sqrt(Math.PI*R*R/q.grass/1.0),i0=Math.round(P.x/st),j0=Math.round(P.z/st),n=Math.ceil(R/st);let k=0;const e=new THREE.Euler(),qq=new THREE.Quaternion(),s=new THREE.Vector3();
  for(let j=-n;j<=n&&k<q.grass;j++)for(let i=-n;i<=n&&k<q.grass;i++){const a=i0+i,b=j0+j,h1=Math.abs(Math.sin(a*12.9898+b*78.233)*43758.5453)%1,h2=Math.abs(Math.sin(a*39.346+b*11.135)*24634.6345)%1,x=(a+h1)*st,z=(b+h2)*st,d=Math.hypot(x-P.x,z-P.z);if(d>R||world.surfAt(x,z)!==1)continue;const f=clamp((R-d)/4,.2,1)*(.65+h1*.75);
    e.set(0,h2*6.28,0);m4.compose(tmp.set(x,world.groundY(x,z)-.01,z),qq.setFromEuler(e),s.set(1+h2*.5,f,1+h2*.5));grass.setMatrixAt(k++,m4)}
  grass.count=k;grass.instanceMatrix.needsUpdate=true}
const crates=[];
function makeCrates(){const g=new THREE.BoxGeometry(.34,.17,.2);const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d');x.fillStyle='#3f4632';x.fillRect(0,0,64,64);for(let i=0;i<260;i++){x.fillStyle=`rgba(${Math.random()<.5?'20,22,14':'120,120,96'},${Math.random()*.25})`;x.fillRect(Math.random()*64,Math.random()*64,Math.random()*9,1.5)}x.fillStyle='#c9c4a0';x.font='bold 13px sans-serif';x.fillText('5,45',17,37);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;const m=new THREE.MeshStandardMaterial({map:t,roughness:.6,metalness:.2});
  for(let i=0;i<4;i++){const o=new THREE.Mesh(g,m);o.visible=false;scene.add(o);crates.push(o)}}
function drop(x,z){const o=crates.find(c=>!c.visible);if(!o)return;o.position.set(x,world.groundY(x,z)+.085,z);o.rotation.y=Math.random()*6;o.visible=true;o.userData.t=G.t}
function reset(){Object.assign(P,{x:-163,z:-143,yaw:3.3,pitch:0,cy:3.3,cp:0,vx:0,vz:0,hp:100,ammo:30,res:150,ads:false,fire:false,hurt:0,hurtT:9,dead:0,kills:0,heads:0,shots:0});Object.assign(G,{wave:0,left:0,rest:3.5,spawnT:0,t:0,score:0});horde.clear();fx.reset();crates.forEach(c=>c.visible=false);gun.rl=0;gun.la.position.set(0,0,0);gun.la.rotation.set(0,0,0);gun.mag.position.set(0,0,0);gun.mag.rotation.set(0,0,0);post.u.uDead.value=0;$('aim').classList.remove('on');hud()}
function start(){snd.start();reset();G.state='play';document.body.dataset.s='play';resume()}
function resume(){G.state='play';document.body.dataset.s='play';if(!touch)$('c').requestPointerLock?.()?.catch?.(()=>{});inp.lx=inp.ly=0}
function pause(){if(G.state!=='play')return;G.state='pause';document.body.dataset.s='pause';$('ph').textContent='Пауза';$('res').textContent='Продолжить';$('quit').hidden=false;release();document.exitPointerLock?.()}
function settings(on){document.body.dataset.s=on?'pause':'menu';$('ph').textContent='Настройки';$('res').textContent='Готово';$('quit').hidden=true}
function release(){P.fire=false;inp.mx=inp.my=0;inp.sprint=false;ids.clear();$('stick').hidden=true;$('fire').classList.remove('on')}
function say(t,s){const e=$('say');e.innerHTML='';const b=document.createElement('b');b.textContent=t;e.append(b);if(s){const i=document.createElement('span');i.textContent=s;e.append(i)}e.classList.remove('an');void e.offsetWidth;e.classList.add('an')}
function hud(){$('am').textContent=P.ammo;$('rs').textContent=P.res;$('wv').textContent='Волна '+Math.max(1,G.wave);$('kl').textContent=P.kills;$('hpb').style.transform=`scaleX(${Math.max(0,P.hp)/100})`;$('hpb').style.background=P.hp<35?'#ff4a32':'#f2f0ea'}
function wave(){G.wave++;G.left=Math.min(44,4+G.wave*3);G.spawnT=0;say('Волна '+G.wave,G.wave===1?'Держите дистанцию, цельтесь в голову':G.left+' заражённых');hud()}
function waves(dt){const alive=horde.alive();
  if((G.far=(G.far||0)-dt)<0){G.far=1.5;for(const z of horde.list)if(!z.dead&&z.d>58){const p=horde.spawnPoint(P,v0.set(-Math.sin(P.cy),0,-Math.cos(P.cy)),24,46);if(p){z.x=p[0];z.z=p[1];z.vx=z.vz=0}}}
  if(G.left>0){G.spawnT-=dt;if(G.spawnT<=0&&alive<Math.min(q.maxZ,4+G.wave*1.5)){const f=v0.set(-Math.sin(P.cy),0,-Math.cos(P.cy)),p=horde.spawnPoint(P,f,G.wave===1?16:20,G.wave===1?34:46);if(p){horde.spawn(p[0],p[1],{run:Math.random()<clamp((G.wave-1)*.10,0,.55),hp:100+Math.min(80,G.wave*6)});G.left--}G.spawnT=rnd(.5,1.7)*Math.max(.35,1-G.wave*.06)}}
  else if(!alive){if(G.rest<=0){G.rest=7;if(G.wave){P.res+=60;P.hp=Math.min(100,P.hp+30);say('Чисто','+60 патронов. Следующая волна на подходе');hud()}}G.rest-=dt;if(G.rest<=0){wave();G.rest=0}}}
function reload(){if(gun.rl||P.ammo===30||P.res<=0||P.dead)return;gun.reload();P.ads=false;$('aim').classList.remove('on')}
function aimDir(o,sp){const y=P.yaw+(sp?rnd(-sp,sp):0),p=P.pitch+(sp?rnd(-sp,sp):0);return o.set(-Math.sin(y)*Math.cos(p),Math.sin(p),-Math.cos(y)*Math.cos(p))}
function shoot(){
  P.cd=.092;if(P.ammo<=0){snd.on&&snd.play(snd.cl[2],.35);P.cd=.3;if(P.res>0)reload();else say('Нет патронов','Ищите ящики 5,45');return}
  P.ammo--;P.shots++;snd.shot();const mv=Math.hypot(P.vx,P.vz),sp=(gun.ads>.7?.0022:.011)+mv*.0022+P.kick*.006;aimDir(aim,sp);gun.kick(gun.ads>.6);P.kick=Math.min(1.4,P.kick+.24);
  P.pitch=clamp(P.pitch+rnd(.0035,.0075)*(gun.ads>.6?.8:1),-1.4,1.4);P.yaw+=rnd(-.0042,.0036);P.shk=1;
  cam.updateMatrixWorld(true);gun.muz.getWorldPosition(v0);fx.muzzle(v0,aim);flash.position.copy(v0);flash.intensity=26;post.u.uFlash.value=1;gun.port.getWorldPosition(v1);const rt=tmp.set(Math.cos(P.cy),0,-Math.sin(P.cy)).clone();fx.eject(v1,rt,up);
  const o=cam.position,wh=world.ray(o,aim,160,RC),h=horde.hit(o,aim,wh?wh.t:160);
  if(h){const pt=v1.copy(aim).multiplyScalar(h.t).add(o).clone(),dead=!!h.z.dead,k=horde.damage(h,aim,pt);fx.blood(pt.x,pt.y,pt.z,aim,h.part==='head');snd.on&&snd.play(snd.pick(snd.flesh),h.part==='head'?1:.7,{pos:{x:h.z.x,z:h.z.z,l:P,yaw:P.cy},rate:rnd(.9,1.15)});
    if(!dead){mark(k,h.part==='head');if(k){P.kills++;if(h.part==='head')P.heads++;G.score+=h.part==='head'?150:100;if(Math.random()<.17||P.res<30&&Math.random()<.5)setTimeout(()=>drop(h.z.x,h.z.z),900)}}
    const b=world.ray(pt.clone().addScaledVector(aim,.35),aim,3.5,RC);if(b&&b.k==='wall')fx.decal(1,pt.x+aim.x*(b.t+.35)+b.n.x*.006,pt.y+aim.y*(b.t+.35),pt.z+aim.z*(b.t+.35)+b.n.z*.006,b.n,rnd(.3,.7))}
  else if(wh){const x=o.x+aim.x*wh.t,y=o.y+aim.y*wh.t,z=o.z+aim.z*wh.t;fx.impact(x,y,z,wh.n,wh.k);snd.on&&snd.play(snd.pick(snd.hard),.5,{pos:{x,z,l:P,yaw:P.cy},rate:rnd(.8,1.3)})}
  hud();if(!P.ammo&&P.res>0)setTimeout(reload,260)}
let mk=0;function mark(kill,head){const e=$('hit');e.className=kill?'k':head?'h':'on';void e.offsetWidth;e.classList.add('an');mk=.2}
function hurt(d,z){if(P.dead||G.state!=='play')return;P.hp-=d;P.hurtT=0;P.hurt=1;P.shk=2.2;const a=Math.atan2(z.x-P.x,z.z-P.z);P.yaw+=Math.sin(a-P.yaw)*.05;P.pitch+=rnd(-.05,.03);snd.on&&snd.play(snd.pick(snd.flesh),1,{rate:.7});navigator.vibrate?.(60);
  if(P.hp<=0){P.hp=0;P.dead=.001;release();$('aim').classList.remove('on');P.ads=false}hud()}
function over(){G.state='over';document.body.dataset.s='over';document.exitPointerLock?.();if(P.kills>S.best){S.best=P.kills;ls.set('best',S.best)}$('ov').textContent=`Волна ${G.wave}. Убито: ${P.kills}, в голову: ${P.heads}. Лучший результат: ${S.best}.`}
function assist(dt){ // touch only: slows and gently pulls the aim near a target
  let k=1,best=null,bd=.10;aimDir(aim);for(const z of horde.list){if(z.dead||z.d>45)continue;const y=z.y+1.38*z.grow,dx=z.x-P.x,dz=z.z-P.z,dy=y-cam.position.y,yw=Math.atan2(-dx,-dz),pt=Math.atan2(dy,Math.hypot(dx,dz));let a=((yw-P.yaw+Math.PI)%6.2832+6.2832)%6.2832-Math.PI,b=pt-P.pitch;const w=Math.hypot(a,b*.6),lim=.045+.28/Math.max(z.d,2);if(w<lim&&w<bd+.1&&world.clearLine(P.x,P.z,z.x,z.z)){bd=w;best=[a,b,z]}}
  if(best){k=.55;const m=Math.hypot(inp.mx,inp.my)+(P.fire?1:0);if(m>.2){const g=1-Math.exp(-dt*(P.ads?3.4:2.4));P.yaw+=best[0]*g;P.pitch+=best[1]*g*.55}}
  P.tgt=best;return k}
function view(dt){
  const f=dt?1-Math.exp(-dt*(gun.ads>.5?26:13)):1;let dy=P.yaw-P.cy;P.cy+=dy*f;P.cp+=(P.pitch-P.cp)*f;const lim=.17;P.cy=clamp(P.cy,P.yaw-lim,P.yaw+lim);P.cp=clamp(P.cp,P.pitch-lim*.7,P.pitch+lim*.7);
  const t=G.t,sp=Math.hypot(P.vx,P.vz),bob=Math.sin(P.step)*.5,b2=-Math.abs(Math.cos(P.step)),am=Math.min(1,sp/3.2)*(1-gun.ads*.55);P.shk=Math.max(0,(P.shk||0)-dt*7);const sk=P.shk*.0045,g=world.groundY(P.x,P.z);P.gy=dt?P.gy+(g-P.gy)*(1-Math.exp(-dt*12)):g;
  const n=(a,b)=>Math.sin(t*a)*Math.sin(t*b+1.3);let ey=1.60+P.gy+b2*.045*am+Math.sin(t*1.55)*.004,rl=bob*.012*am+n(.9,.53)*.006,px=0;
  if(P.dead){const u=clamp(P.dead/.9,0,1),e=u*u;ey=1.6-1.36*e+P.gy;rl+=e*1.15;px=-.25*e}
  cam.position.set(P.x+Math.cos(P.cy)*bob*.03*am,ey,P.z-Math.sin(P.cy)*bob*.03*am);
  cam.rotation.set(P.cp+px+n(1.1,.7)*.0045+b2*.006*am+rnd(-1,1)*sk,P.cy+n(.8,.61)*.005+bob*.004*am+rnd(-1,1)*sk,rl+rnd(-1,1)*sk*.7+clamp(-inp.sx||0,-1,1)*.012);
  const fv=P.fov*(1-gun.ads*.30)+(P.run||0)*3;if(Math.abs(cam.fov-fv)>.01){cam.fov=fv;cam.updateProjectionMatrix()}cam.updateMatrixWorld(true)}
function cull(){cullCam.position.copy(cam.position);cullCam.quaternion.copy(cam.quaternion);cullCam.fov=Math.min(120,cam.fov+13);cullCam.updateProjectionMatrix();cullCam.updateMatrixWorld(true);m4.multiplyMatrices(cullCam.projectionMatrix,cullCam.matrixWorld.clone().invert());fr.setFromProjectionMatrix(m4);world.cull(cam.position,fr.planes,0);lastC.copy(cam.position);lastY=P.cy;lastP=P.cp;cullDirty=false;
  for(const m of world.chunks){const d=Math.hypot(m.position.x-P.x,m.position.z-P.z)-m.scale.x*1.2;m.visible=d<(m.renderOrder>=10?85:/^r23/.test(m.material.name)?150:430)*q.draw}}
let dummy,rtS;
function shadow(){const x=Math.round(P.x-Math.sin(P.cy)*16),z=Math.round(P.z-Math.cos(P.cy)*16);sun.target.position.set(x,0,z);sun.position.set(x-.70*115,.406*115,z+.587*115);sun.target.updateMatrixWorld();sun.updateMatrixWorld();lastS.set(P.x,P.cy,P.z);
  rtS??=new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType});if(!dummy){dummy=new THREE.PerspectiveCamera(1,1,.01,.02);dummy.position.set(0,900,0);dummy.updateMatrixWorld()}
  world.cull(tmp.set(x,0,z),null,52);cam.visible=false;const v=horde.list.map(z=>z.m.visible);horde.list.forEach(z=>z.m.visible=false);world.chunks.forEach(m=>m.visible=Math.hypot(m.position.x-x,m.position.z-z)-m.scale.x*1.5<58);
  r.shadowMap.needsUpdate=true;r.setRenderTarget(rtS);r.render(scene,dummy);r.setRenderTarget(null);horde.list.forEach((z,i)=>z.m.visible=v[i]);cam.visible=true;cullDirty=true}
const pv={y:0,p:0};
function cross(){ // project the free aim through the lens onto the overlay
  aimDir(aim);v0.copy(cam.position).addScaledVector(aim,40).project(cam);const u=[v0.x*.5+.5,v0.y*.5+.5],a=innerWidth/innerHeight,k=post.u.uK.value,c=.25*(a*a+1);let dx=(u[0]-.5)*a,dy=u[1]-.5,x=dx,y=dy;for(let i=0;i<5;i++){const rr=(x*x+y*y)/c,m=(1+k*rr+k*.35*rr*rr)/(1+k*1.35);x=dx/m;y=dy/m}
  $('x').style.transform=`translate(${(x/a+.5)*innerWidth}px,${(.5-y)*innerHeight}px)`;$('x').style.opacity=P.dead||gun.rl||gun.run>.4?0:1-gun.ads}
function step(dt){
  G.t+=dt;uni.uTime.value=G.t;P.cd-=dt;P.kick=Math.max(0,P.kick-dt*2.2);
  const play=G.state==='play'&&!P.dead,K=inp.keys;let mx=inp.mx,my=inp.my;if(play&&!touch||Object.keys(K).length){mx+=(K.KeyD||K.ArrowRight?1:0)-(K.KeyA||K.ArrowLeft?1:0);my+=(K.KeyW||K.ArrowUp?1:0)-(K.KeyS||K.ArrowDown?1:0)}
  const l=Math.hypot(mx,my);if(l>1){mx/=l;my/=l}if(!play)mx=my=0;inp.sx=mx;
  const spr=play&&(inp.sprint||K.ShiftLeft)&&my>.5&&!P.fire&&!P.ads&&!gun.rl;P.run=(P.run||0)+((spr?1:0)-(P.run||0))*(1-Math.exp(-dt*6));
  let k=1;if(play&&touch)k=assist(dt);if(play){const s=(touch?.0052:.0021)*S.sens*(gun.ads>.5?.55:1)*k;P.yaw-=inp.lx*s;P.pitch=clamp(P.pitch-inp.ly*s,-1.35,1.35)}const lvx=inp.lx,lvy=inp.ly;inp.lx=inp.ly=0;
  const v=(P.ads?1.5:spr?5.3:3.0)*(my<0?.75:1),fx_=-Math.sin(P.yaw),fz=-Math.cos(P.yaw),rx=Math.cos(P.yaw),rz=-Math.sin(P.yaw),tx=(fx_*my+rx*mx)*v,tz=(fz*my+rz*mx)*v,a=1-Math.exp(-dt*9);P.vx+=(tx-P.vx)*a;P.vz+=(tz-P.vz)*a;
  v0.set(P.x+P.vx*dt,0,P.z+P.vz*dt);world.push(v0,.32);for(const z of horde.list)if(!z.dead){const dx=v0.x-z.x,dz=v0.z-z.z,d=Math.hypot(dx,dz);if(d<.9&&d>.01){v0.x+=dx/d*(.9-d)*.35;v0.z+=dz/d*(.9-d)*.35}}P.x=clamp(v0.x,-326,336);P.z=clamp(v0.z,-312,312);
  const sp=Math.hypot(P.vx,P.vz),s0=Math.floor(P.step/Math.PI+.5);P.step+=dt*sp*(spr?2.15:2.75);if(Math.floor(P.step/Math.PI+.5)!==s0&&sp>.6&&snd.on)snd.play(snd.pick(snd.steps[world.surfAt(P.x,P.z)?1:0]),(spr?.5:.28),{rate:rnd(.88,1.12)});
  if(play&&P.cd<=0&&!gun.rl){let f=P.fire;if(!f&&S.auto&&touch&&P.tgt){const[a,b,z]=P.tgt;if(Math.abs(a)<.22/Math.max(1,z.d)+.006&&Math.abs(b)<.5/Math.max(1,z.d)+.01)f=true}if(f&&gun.run<.35)shoot()}
  view(dt);
  const ev=gun.update(dt,{ads:P.ads&&!P.dead,sprint:spr,v:Math.min(1,sp/3.2),step:sp*(spr?2.15:2.75),vx:lvx*.1,vy:lvy*.1,dx:P.yaw-P.cy,dy:P.pitch-P.cp,asp:innerWidth/innerHeight});if(P.dead)gun.root.position.y-=clamp(P.dead,0,1)*.7;
  if(ev&&snd.on){if(ev===1)snd.play(snd.cl[1],.5);if(ev===2)snd.play(snd.cl[3],.7);if(ev===3)snd.play(snd.cl[0],.8)}if(ev===4){const n=Math.min(30-P.ammo,P.res);P.ammo+=n;P.res-=n;hud()}
  horde.update(dt,P,G.t);for(const e of horde.ev){const o={pos:{x:e.z.x,z:e.z.z,l:P,yaw:P.cy}};if(e.k==='bite')hurt(rnd(9,15)+G.wave*.5,e.z);else if(!snd.on)continue;else if(e.k==='moan')snd.play(snd.pick(snd.groans),e.z.run?1.1:.85,{...o,rate:rnd(.85,1.15)*(e.z.kind===2?1.35:1)});else if(e.k==='thud'){snd.play(snd.pick(snd.flesh),.8,{...o,rate:.6})}
    if(e.k==='thud'){const z=e.z;v1.set(0,1,0);fx.decal(1,z.x+(z.bx||0)*1.1,z.y+.018,z.z+(z.bz||0)*1.1,v1,.2,rnd(.8,1.5))}}horde.ev.length=0;
  fx.update(dt,o=>snd.on&&snd.play(snd.cl[2],.10,{rate:rnd(1.8,2.4),pos:{x:o.x,z:o.z,l:P,yaw:P.cy}}),P);
  for(const c of crates)if(c.visible&&Math.hypot(c.position.x-P.x,c.position.z-P.z)<1.1&&play){c.visible=false;P.res+=45;say('+45 патронов');snd.on&&snd.play(snd.cl[3],.7);hud()}
  if(play)waves(dt);P.hurtT+=dt;P.hurt=Math.max(0,P.hurt-dt*1.1);if(play&&P.hurtT>6&&P.hp<100){P.hp=Math.min(100,P.hp+dt*7);if((P.hh=(P.hh||0)+dt)>.3){P.hh=0;hud()}}
  if(P.dead){P.dead+=dt;post.u.uDead.value=clamp((P.dead-.5)/1.5,0,1);if(P.dead>2.4&&G.state==='play')over()}
  flash.intensity*=Math.exp(-dt*48);if(flash.intensity<.05)flash.intensity=0;
  const low=clamp((45-P.hp)/45,0,1);post.u.uHurt.value=Math.max(P.hurt*.9,low*(.45+.2*Math.sin(G.t*6)));post.u.uFlash.value*=Math.exp(-dt*30);snd.update(dt,G.state==='play'?low:0);
  // camera motion in screen space → smear
  const av=(P.cy-pv.y)/Math.max(dt,.008),ap=(P.cp-pv.p)/Math.max(dt,.008);pv.y=P.cy;pv.p=P.cp;post.u.uVel.value.lerp(tmp2.set(clamp(-av*.0105,-.045,.045),clamp(ap*.016,-.045,.045)),.6)}
const tmp2=new THREE.Vector2();let clk=0;
function frame(dt,raw){
  const live=G.state==='play'||G.state==='over';if(live)step(dt);else if(G.state==='menu'){G.t+=dt;uni.uTime.value=G.t;P.yaw=3.3+Math.sin(G.t*.11)*.35;view(dt);gun.update(dt,{ads:0,sprint:0,v:0,step:0,vx:0,vy:0,dx:0,dy:0,asp:innerWidth/innerHeight})}else if(!live&&frame.p===G.state)return;frame.p=G.state;
  if(Math.hypot(P.x-lastS.x,P.z-lastS.z)>8||Math.abs(P.cy-lastS.y)>1.1)shadow();
  if(cullDirty||lastC.distanceToSquared(cam.position)>1.2||Math.abs(P.cy-lastY)>.09||Math.abs(P.cp-lastP)>.08)cull();
  moveGrass();post.u.uTime.value=G.t%10;r.info.reset();post.render(scene,cam);cross();
  if((clk-=dt)<0){clk=.5;const d=new Date();$('clock').textContent=d.toLocaleDateString('ru-RU')+'  '+d.toLocaleTimeString('ru-RU')}
  // dynamic resolution keeps the frame rate
  ema+=(Math.min(raw,80)-ema)*.05;perfT+=raw;if(perfT>2200&&live){perfT=0;const o=scale;if(ema>20.5)scale=Math.max(.55,scale-.12);else if(ema<17.4)scale=Math.min(1,scale+.06);if(Math.abs(o-scale)>.03)size()}}
// ---------- input
const ids=new Map();
function bindTouch(){const el=$('pad');const R=62;
  el.addEventListener('pointerdown',e=>{if(G.state!=='play')return;e.preventDefault();el.setPointerCapture?.(e.pointerId);const b=e.target.closest('button');if(b?.id==='aim'){P.ads=!P.ads&&!gun.rl;b.classList.toggle('on',P.ads);return}if(b?.id==='rel'){reload();return}
    const left=e.clientX<innerWidth*.42&&!b&&![...ids.values()].some(i=>i.k==='m');ids.set(e.pointerId,{k:left?'m':b?.id==='fire'?'f':'l',x:e.clientX,y:e.clientY,ox:e.clientX,oy:e.clientY});if(b?.id==='fire'){P.fire=true;b.classList.add('on')}
    if(left){const s=$('stick');s.hidden=false;s.style.left=e.clientX+'px';s.style.top=e.clientY+'px';s.firstElementChild.style.transform=''}});
  el.addEventListener('pointermove',e=>{const i=ids.get(e.pointerId);if(!i)return;const list=e.getCoalescedEvents?.().slice(-1)[0]||e;if(i.k==='m'){let dx=e.clientX-i.ox,dy=e.clientY-i.oy;const l=Math.hypot(dx,dy);inp.sprint=dy<-R*1.25&&Math.abs(dx)<-dy*.8;const c=Math.min(1,R/(l||1));dx*=c;dy*=c;inp.mx=dx/R;inp.my=-dy/R;if(l<9)inp.mx=inp.my=0;$('stick').firstElementChild.style.transform=`translate(${dx}px,${dy}px)`;$('stick').classList.toggle('run',inp.sprint)}
    else{const dx=list.clientX-i.x,dy=list.clientY-i.y,sp=Math.hypot(dx,dy),ac=1+Math.min(1.1,sp*.035);inp.lx+=dx*ac;inp.ly+=dy*ac;i.x=list.clientX;i.y=list.clientY}});
  const up=e=>{const i=ids.get(e.pointerId);if(!i)return;ids.delete(e.pointerId);if(i.k==='m'){inp.mx=inp.my=0;inp.sprint=false;$('stick').hidden=true}if(i.k==='f'){P.fire=false;$('fire').classList.remove('on')}};el.addEventListener('pointerup',up);el.addEventListener('pointercancel',up);
  for(const t of['touchstart','touchmove','gesturestart','dblclick','contextmenu'])document.addEventListener(t,e=>{if(G.state==='play'&&!e.target.closest?.('.ui,#pz'))e.preventDefault()},{passive:false})}
function bindKeys(){addEventListener('keydown',e=>{if(e.code==='Escape')pause();if(G.state!=='play')return;inp.keys[e.code]=1;if(e.code==='KeyR')reload();if(e.code==='KeyP')pause();if(['Space','ArrowUp','ArrowDown','Tab'].includes(e.code))e.preventDefault()});addEventListener('keyup',e=>{delete inp.keys[e.code]});
  if(!touch){const c=$('pad');c.addEventListener('mousedown',e=>{if(G.state!=='play')return;if(document.pointerLockElement!==$('c'))$('c').requestPointerLock?.()?.catch?.(()=>{});if(e.button===0)P.fire=true;if(e.button===2)P.ads=true});addEventListener('mouseup',e=>{if(e.button===0)P.fire=false;if(e.button===2)P.ads=false});addEventListener('contextmenu',e=>e.preventDefault());
    $('c').addEventListener('mousedown',e=>{if(e.button===0)P.fire=true;if(e.button===2)P.ads=true});addEventListener('mousemove',e=>{if(G.state==='play'&&(document.pointerLockElement||e.buttons)){inp.lx+=e.movementX;inp.ly+=e.movementY}});document.addEventListener('pointerlockchange',()=>{if(!document.pointerLockElement&&G.state==='play'&&!P.dead)pause()})}}
document.documentElement.classList.toggle('touch',touch);
$('go').onclick=start;$('again').onclick=start;$('res').onclick=()=>{if(G.state==='menu'){settings(false);return}snd.start();resume()};$('pz').onclick=pause;$('pz').addEventListener('pointerup',e=>{e.preventDefault();pause()});$('opt').onclick=()=>settings(true);$('quit').onclick=start;$('rl').onclick=()=>location.reload();
const sens=$('sens');sens.value=S.sens;sens.oninput=()=>{S.sens=+sens.value;ls.set('sens',S.sens)};const au=$('auto');au.checked=S.auto;au.onchange=()=>{S.auto=au.checked;ls.set('auto',S.auto)};const qs=$('qual');qs.value=mode;qs.onchange=()=>{ls.set('q',qs.value);ls.set('boot',0);$('qnote').hidden=false};
addEventListener('resize',()=>{if(post)size()});addEventListener('orientationchange',()=>setTimeout(()=>post&&size(),250));document.addEventListener('visibilitychange',()=>{if(document.hidden){pause();ls.set('boot',0);snd.c?.suspend?.()}else snd.c?.resume?.()});addEventListener('pagehide',()=>ls.set('boot',0));
bindTouch();bindKeys();
window.__g={P,G,S,q,step,frame,inp,start,get horde(){return horde},get world(){return world},get r(){return r},get post(){return post},get gun(){return gun},get cam(){return cam},get fx(){return fx},shoot,reload,shadow,cull,view,hurt,snd};
boot().catch(e=>{console.error(e);ls.set('boot',0);$('msg').hidden=false;$('msg').querySelector('p').textContent='Не удалось загрузить игру: '+(e.message||e)});
