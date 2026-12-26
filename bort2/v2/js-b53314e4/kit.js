// What chapters 3 and 4 share: triggers, waits, the infected by kind, the walk map.
import{field}from'./guide.js';import{Nav,ground}from'./nav.js';
export const GR={box:[[0,.070,-.028],[1,0,0],[0,-1,0]],bottle:[[.056,.10,.010],[0,1,0],[-1,0,.1]],radio:[[.016,.052,-.034],[.62,.78,0],[-.22,.06,.97]],gunS:[[-.027,.004,-.048],[0,.968,.25],[1,0,.12]],gunA:[[-.027,-.052,-.099],[0,.945,.33],[1,0,.12]]};
export const BOXH={h:[[.085,-.125,-.33],[-.45,.62,-.64],[-.35,.45,.82]]};
export function kit(E,dir){
  const{P,G,THREE,snd,after,say,goal,item,drop,grab,cl,rnd}=E,W=()=>E.world,H=()=>E.horde,V=()=>E.view;const K={trig:[],waits:[],grid:null,nav:null,fl:0};
  K.at=([x,yb],r,f)=>K.trig.push({x,z:-yb,r,f});K.until=(c,f)=>K.waits.push([c,f]);
  K.clear=()=>{K.trig.length=0;K.waits.length=0;K.tws.length=0;G.wait=null;K.extra=null};
  const KD={wk:[0,2,1],wm:[3,5],rn:[4],ls:[2],sc:[3],br:[1]},HP={wk:100,wm:85,rn:72,ls:130,sc:160,br:1100},SP={wk:1.1,wm:1.2,rn:4.2,ls:2.6,sc:1.5,br:2.6};let n=0;
  // o: yaw in degrees of the map (0 east, 90 north), see: how far it notices, tag
  K.see=(far0,near0=2.3)=>(z,q)=>{const far=far0*(P.cr?.6:1),near=near0*(P.cr?.55:1);if(z.hits>0||q<near)return true;const sp=Math.hypot(P.vx,P.vz);if(q<far*.75&&sp>3.2)return true;if(q>far)return false;const dx=(P.x-z.x)/q,dz=(P.z-z.z)/q;return Math.sin(z.yaw)*dx+Math.cos(z.yaw)*dz>.35&&W().clearLine(z.x,z.y,z.z,P.x,P.gy,P.z)};
  K.rad=d=>d*Math.PI/180;K.zy=d=>K.rad(d+90);K.hy=d=>K.rad(d-90);
  K.Z=(t,[x,yb],deg,o={})=>{const kd=KD[t].filter(k=>K.kinds.includes(k)),run=t==='rn',[X,Y]=o.state==='lie'?[x,yb]:K.fit(x,yb,.27,1.6),z=H().spawn(X,-Y,{kind:o.kind??kd[n++%kd.length],type:t==='wk'||t==='wm'||run?'':t,y:o.y??W().groundY(X,-Y,o.y??0),yaw:K.zy(deg),run,spd:o.spd??SP[t]*rnd(.92,1.1),hp:o.hp??HP[t],state:o.state||'idle',idle:t==='ls'?'idleB':undefined});z.tag=o.tag||null;z.on=o.on||(t==='ls'?null:K.see(o.see??7));if(o.alert)K.wake(z);return z};
  // the nearest place where a body fits
  const t3=new THREE.Vector3();K.fit=(x,yb,r=.29,R=2.4)=>{const g=K.grid;let b=null,bd=1e9;for(let u=-R;u<=R;u+=.12)for(let v=-R;v<=R;v+=.12){const d=u*u+v*v;if(d>=bd)continue;const X=x+u,Y=yb+v,i=(X-g.x0)/g.c|0,j=(Y-g.y0)/g.c|0;if(!(g.d[j*g.w+i]&8)||g.d[j*g.w+i]&5)continue;t3.set(X,0,-Y);W().push(t3,r,W().groundY(X,-Y,0));if(Math.hypot(t3.x-X,t3.z+Y)>.02)continue;bd=d;b=[X,Y]}return b||[x,yb]};
  K.wake=z=>{if(z&&!z.dead&&z.state==='idle'){z.state='walk';z.on=null;H().ev.push({k:'moan',z,d:z.d||9,loud:1})}};
  K.left=(...t)=>H().list.filter(z=>!z.dead&&t.includes(z.tag)).length;
  K.awake=()=>H().list.some(z=>!z.dead&&z.state!=='idle'&&z.state!=='lie');
  K.body=(kind,[x,yb],deg,pose,y)=>H().corpse({kind,x,z:-yb,y:y??W().groundY(x,-yb,0),yaw:K.zy(deg),pose});
  // boxes of cartridges go straight to the pocket
  K.box=(o,f,n='ammo',look=.4)=>grab({src:o,n,pose:'box',grip:GR.box,hold:BOXH,to:'pocket',regoal:1,snd:'box',look,done(){snd.play('pocket',.6);f()}});
  K.tws=[];K.tw=(T,f,done)=>K.tws.push({t:0,T,f,done});
  K.boot=async()=>{const g=K.grid=await ground(dir);W().grid=g;K.nav=new Nav(g);H().nav=K.nav;K.nav.shut(W().solids)};
  K.gy=(x,yb)=>W().groundY(x,-yb,0);
  K.step=dt=>{for(let i=K.tws.length-1;i>=0;i--){const w=K.tws[i];w.t+=dt;const u=Math.min(1,w.t/w.T);w.f(u);if(u>=1){K.tws.splice(i,1);w.done?.()}}
    for(let i=K.waits.length-1;i>=0;i--){const w=K.waits[i];if(w&&w[0]()){K.waits.splice(i,1);w[1]()}}
    for(let i=K.trig.length-1;i>=0;i--){const q=K.trig[i];if(q&&Math.abs(P.gy-W().groundY(q.x,q.z,P.gy))<2.3&&Math.hypot(P.x-q.x,P.z-q.z)<q.r){K.trig.splice(i,1);q.f()}}
    if((K.fl-=dt)<0){K.fl=.3;if(K.awake()){K.nav.shut(W().solids);K.nav.flood('p',P.x,P.z,300);K.stuck()}}
    if(E.sun.castShadow&&Math.hypot(P.x-(G.sx??1e9),P.z-(G.sz??1e9))>2.5){G.sx=P.x;G.sz=P.z;const s=E.sun;s.target.position.set(P.x,0,P.z);s.position.copy(E.SD).multiplyScalar(60).add(s.target.position);s.target.updateMatrixWorld();s.shadow.needsUpdate=true}};
  // whoever cannot get through for long is set a few steps further along the way while nobody looks
  const f=new THREE.Vector3(),d=new THREE.Vector3();
  K.stuck=()=>{for(const z of H().list){if(z.dead||z.state!=='walk'||z.lure||z.d<2.2){z.stk=0;continue}if(z.k0===undefined||Math.hypot(z.x-z.k0,z.z-z.k1)>.8){z.k0=z.x;z.k1=z.z;z.stk=0;continue}if((z.stk+=.3)<4.5)continue;E.cam.getWorldDirection(f);d.set(z.x-P.x,0,z.z-P.z).normalize();if(d.dot(f)>.45&&W().clearLine(z.x,z.y,z.z,P.x,P.gy,P.z))continue;let x=z.x,q=z.z;for(let i=0;i<9;i++){if(!K.nav.dir('p',x,q,d))break;x+=d.x*.25;q+=d.z*.25}const c=K.nav.cell(x,q);if(c>=0&&!K.nav.b[c]&&Math.hypot(x-P.x,q-P.z)>2){z.x=x;z.z=q;z.y=W().groundY(x,q,z.y)}z.stk=0;z.k0=undefined}};
  // Ignore single slivers of pavement between car corners, but keep narrow school doors.
  K.ways=()=>field(K.grid,(x,z)=>W().groundY(x,z,0),E.CN===4?2:1);
  K.radio=(f)=>{const s=new THREE.Object3D();s.position.set(.20,-.44,-.20);E.cam.add(s);snd.play('pocket',.7);V().take({src:s,n:'radio',pose:'box',grip:GR.radio,hold:{p:[.10,-.165,-.33],r:[-.10,-.22,-.10]},to:'hold',up(){f()},done(){E.cam.remove(s)}})};
  K.glow=(size,r,g,b)=>{const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),q=x.createRadialGradient(32,32,1,32,32,32);q.addColorStop(0,'rgba(255,255,255,1)');q.addColorStop(.22,`rgba(${r},${g},${b},.5)`);q.addColorStop(1,`rgba(${r},${g},${b},0)`);x.fillStyle=q;x.fillRect(0,0,64,64);const s=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),blending:THREE.AdditiveBlending,depthWrite:false,fog:false}));s.scale.set(size,size,1);E.scene.add(s);return s};
  return K}
