// First-person hands: crowbar, pistol, torch.
import * as THREE from 'three';
import{Hand,loadHand,palmQ}from'./hand.js';
const V3=THREE.Vector3,Qt=THREE.Quaternion,M4=THREE.Matrix4,E3=THREE.Euler,tm=new M4(),tn=new M4(),tv=new V3(),tw=new V3(),tq=new Qt(),ONE=new V3(1,1,1),MIR=new M4().makeScale(-1,1,1);
const cl=(x,a,b)=>x<a?a:x>b?b:x,ss=(a,b,x)=>{const t=cl((x-a)/(b-a),0,1);return t*t*(3-2*t)};
class Sp{constructor(k,d){this.k=k;this.d=d;this.x=0;this.v=0}step(dt,t=0){const n=Math.ceil(dt/.008);for(let i=0;i<n;i++){const h=dt/n;this.v+=((t-this.x)*this.k-this.v*this.d)*h;this.x+=this.v*h}return this.x}}
const key=(K,t)=>{let i=0;while(i<K.length-2&&t>K[i+1][0])i++;const a=K[i],b=K[i+1],u=ss(a[0],b[0],t);return a.slice(1).map((v,k)=>v+(b[k+1]-v)*u)};
export class View{
  constructor(cam,w,sh){this.cam=cam;this.w=w;this.sh=sh;this.R=new THREE.Group();this.L=new THREE.Group();cam.add(this.R,this.L);this.item=null;this.torch=false;this.t=0;this.bob=0;this.ads=0;this.up=0;this.lup=0;this.sw=0;this.rl=0;
    this.kz=new Sp(420,24);this.kp=new Sp(300,19);this.kr=new Sp(260,17);this.lx=new Sp(90,15);this.ly=new Sp(90,15);this.sl=0}
  async load(r,q,prog){const w=this.w;await loadHand(r,q,prog,w,this.sh);
    const prop=(n)=>{const o=w.prop(n,this.sh,{near:true,occ:.10});o.traverse(m=>m.frustumCulled=false);return o};
    const rg=this.rg=new THREE.Group();rg.rotation.y=Math.PI;this.R.add(rg);this.hr=new Hand();rg.add(this.hr.g);
    this.bar=prop('crowbar');this.bar.position.set(0,-.078,-.064);this.bar.rotation.x=.335;rg.add(this.bar);
    this.pis=new THREE.Group();this.body=prop('pistol');this.slide=prop('slide');this.mag=prop('mag');this.pis.add(this.body,this.slide,this.mag);rg.add(this.pis);this.muz=new THREE.Object3D();this.muz.position.set(0,.0085,.10);this.pis.add(this.muz);this.port=new THREE.Object3D();this.port.position.set(-.014,.014,.02);this.pis.add(this.port);
    const lg=new THREE.Group();lg.rotation.y=Math.PI;this.L.add(lg);const lh=this.lh=new THREE.Group();this.hl=new Hand(true);lh.add(this.hl.g);this.tor=prop('torch');lh.add(this.tor);lg.add(lh);this.grip();
    this.lens=new THREE.Mesh(new THREE.CircleGeometry(.0175,16),new THREE.MeshBasicMaterial({color:new THREE.Color(6,5.6,4.8)}));this.lens.position.z=.0905;lh.add(this.lens);
    this.prop=prop;this.held={};this.hands=[new Hand(),new Hand(true)];this.tg=new THREE.Group();this.cam.add(this.tg);for(const h of this.hands){h.g.visible=false;this.tg.add(h.g)}
    this.R.visible=this.L.visible=false}
  // where the hands sit on each item, in the item's own frame (x left, y up, z forward)
  grip(){this.hl.place([-.024,-.008,-.012],[0, .765, .644],[.995, .1, .05]).pose('tor');this.lh.rotation.x=-.35;const p=this.item==='pistol';this.hr.place(p?[-.026,-.052,-.066]:[-.024,-.074,-.068],[0,.945,.33],[1,0,p?.12:.05]).pose(p?'pis':'bar')}
  equip(i){this.item=i;this.grip();this.up=0;this.R.visible=!!i;this.bar.visible=i==='bar';this.pis.visible=i==='pistol';this.rl=0;this.sw=0}
  // reach for a thing in the world, close the fingers on it, bring it up, then pocket it, keep holding it or wear it
  // o: n prop, src world object, left, pose, grip [p,S,N] in the item's frame, hold {p,r}, to 'pocket'|'equip'|'hold'|'drink', on, done
  take(o){if(this.tk)this.endTake();const L=!!o.left,h=this.hands[L?1:0];let it=null;if(o.make)it=o.make();else if(o.n)it=this.held[o.n]??=o.n==='pistol'?(()=>{const g=new THREE.Group();for(const p of['pistol','slide','mag'])g.add(this.prop(p));return g})():this.prop(o.n);if(it){it.visible=false;this.tg.add(it)}
    const wait=!L&&this.item?.34:0;this.tk={...o,h,it,L,t:-wait,ph:0,T:o.T||[.50,.55,o.look??.75,.42],p0:new V3(),q0:new Qt(),ip:new V3(),iq:new Qt(),hp:new V3(),hq:new Qt(),pp:new V3()};h.pose('open');if(!L)this.stow=1;return this.tk}
  release(){if(this.tk&&this.tk.ph===2){this.tk.ph=3;this.tk.t=0;this.tk.to='pocket'}}
  endTake(){const k=this.tk;if(!k)return;k.h.g.visible=false;if(k.it){k.it.visible=false;this.tg.remove(k.it)}this.tk=null;this.stow=0;this.ghost=0}
  takeStep(dt){const k=this.tk,h=k.h,sx=k.L?-1:1;k.t+=dt;h.g.visible=k.t>0||k.ph>0;const off=tw.set(.24,-.52,-.16);
    // the hold pose in camera space, for the item and for the hand on it (mirrored frame for the left hand)
    const H=k.hold,nar=this.nar||0,ip=k.hip??=new V3(),iq=k.hiq??=new Qt(),hp=k.hhp??=new V3(),hq=k.hhq??=new Qt();ip.set(H.p[0]*(1-nar*.5),H.p[1]+Math.sin(this.t*1.4)*.003,H.p[2]);iq.setFromEuler(new E3(H.r[0]+Math.sin(this.t*1.1)*.012,H.r[1],H.r[2],'YXZ'));
    if(k.to==='drink'&&k.ph>=2){const u=k.ph===2?ss(.15,.6,k.t)*(1-ss(1.5,1.9,k.t)):0;ip.lerp(new V3(.015,-.085,-.17),u);iq.slerp(new Qt().setFromEuler(new E3(1.75+.25*ss(.6,1.4,k.t),0,.15)),u)}
    const gm=k.gm??=(()=>{const q=palmQ(new V3(...k.grip[1]),new V3(...k.grip[2]));return new M4().compose(new V3(...k.grip[0]),q,ONE)})();
    const toHand=(p,q,op,oq)=>{tm.compose(p,q,ONE);if(k.L)tm.premultiply(MIR).multiply(MIR);tm.multiply(gm).decompose(op,oq,tv)};toHand(ip,iq,hp,hq);
    const show=(p,q,ap,aq)=>{h.set(p,q);if(k.it&&ap){k.it.position.copy(ap);k.it.quaternion.copy(aq)}};
    if(k.ph===0){const u=ss(0,1,Math.max(0,k.t)/k.T[0]);this.cam.updateMatrixWorld();tn.copy(this.cam.matrixWorld).invert();k.src.updateWorldMatrix(true,false);tm.multiplyMatrices(tn,k.src.matrixWorld).decompose(k.p0,k.q0,tv);if(k.at)k.p0.add(new V3(...k.at).applyQuaternion(k.q0));
      const l=k.p0.length();if(l>.78)k.p0.multiplyScalar(.78/l);const dn=new V3(0,-1,0).transformDirection(tn),N=k.reach?new V3(...k.reach[1]):dn.lerp(k.p0.clone().normalize(),.45).normalize();if(k.L){N.x*=-1}
      const S=k.reach?new V3(...k.reach[0]):new V3(-1,.12,-.1);palmQ(S,N,k.hq);k.hp.set(k.p0.x*sx,k.p0.y,k.p0.z).addScaledVector(N,-.032);
      const p=k.pp.copy(off).lerp(k.hp,u);p.y+=Math.sin(u*Math.PI)*.05;show(p,k.hq);h.cur.splice(0);h.pose('open',k.pose,ss(.72,1,u));
      if(k.t>=k.T[0]){k.ph=1;k.t=0;k.src.visible=!!k.keep;if(k.it){k.it.visible=true}k.on?.()}}
    else if(k.ph===1){const u=ss(0,1,k.t/k.T[1]),p=k.pp.copy(k.hp).lerp(hp,u);h.pose(k.pose);k.ap??=new V3();k.aq??=new Qt();k.ap.copy(k.p0).lerp(ip,u);k.aq.copy(k.q0).slerp(iq,u);show(p,tq.copy(k.hq).slerp(hq,u),k.ap,k.aq);if(k.t>=k.T[1]){k.ph=2;k.t=0;k.up?.()}}
    else if(k.ph===2){show(hp,hq,ip,iq);if(k.to==='drink'?k.t>2:k.to!=='hold'&&k.t>=k.T[2]){k.ph=3;k.t=0;if(k.to==='equip'){k.wear();if(k.L)this.lup=1;else{this.up=1;this.stow=0}this.ghost=k.L?2:1}}}
    else{const u=ss(0,1,k.t/k.T[3]);
      if(k.to==='equip'){const G=k.L?this.hl:this.hr,I=k.L?this.tor:this.item==='bar'?this.bar:this.pis;G.m.updateWorldMatrix(true,false);I.updateWorldMatrix(true,false);tn.copy(this.cam.matrixWorld).invert();tm.multiplyMatrices(tn,G.m.matrixWorld);if(k.L)tm.premultiply(MIR);const P=new V3(),Q=new Qt(),P2=new V3(),Q2=new Qt();tm.decompose(P,Q,tv);tm.multiplyMatrices(tn,I.matrixWorld).decompose(P2,Q2,tv);h.pose(k.pose,this.item==='pistol'&&!k.L?'pis':k.L?'tor':'bar',u);show(P.lerp(hp,1-u),Q.slerp(hq,1-u),P2.lerp(ip,1-u),Q2.slerp(iq,1-u))}
      else{const d=new V3(.06*sx,-.46,.10).multiplyScalar(u);show(k.pp.copy(hp).add(new V3(d.x*sx,d.y,d.z)),hq,ip.add(d),iq)}
      if(k.t>=k.T[3]){const f=k.done;this.endTake();f?.()}}
    if(k.torch&&this.tk)k.torch(k)}
  // throw what the right hand holds
  toss(cb){if(this.ts)return;const it=this.held.toss??=this.prop('bottleG');this.tg.add(it);this.ts={t:0,it,cb};this.stow=1;this.hands[0].pose('jar')}
  tossStep(dt){const s=this.ts,h=this.hands[0];s.t+=dt;const u=Math.min(1,s.t/.66),k=key([[0,.24,-.50,-.22, .0,.8,-.6, -.6,-.4,-.6],[.32,.27,.00,-.24, .10,1,.35, -.45,.2,-.9],[.52,.12,.05,-.52, -.05,.55,-.85, -.25,-.75,-.55],[.70,-.03,-.17,-.52, -.30,-.45,-.85, -.10,-.85,.40],[1,-.02,-.55,-.34, -.2,-.6,-.7, 0,-.8,.6]],u);
    // finger direction and palm normal give the hand, the bottle sits in it
    const F=tv.set(k[3],k[4],k[5]).normalize(),N=tw.set(k[6],k[7],k[8]).normalize(),S=new V3().crossVectors(F,N),q=palmQ(S,N,tq),p=new V3(k[0],k[1],k[2]);h.g.visible=true;h.set(p,q);
    const gi=this.bg??=new M4().compose(new V3(.056,.10,.010),palmQ(new V3(0,1,0),new V3(-1,0,.1)),ONE).invert();tm.compose(p,q,ONE).multiply(gi).decompose(s.it.position,s.it.quaternion,tw);s.it.visible=!!s.cb;if(s.cb&&u>.52){const f=s.cb;s.cb=null;s.it.visible=false;f();h.pose('open')}if(u>=1){h.g.visible=false;this.tg.remove(s.it);this.ts=null;this.stow=0}}
  push(){this.ps=.001}
  pry(){this.py=.001}
  swing(){if(this.sw)return false;this.sw=.001;this.hitDone=false;this.alt=!this.alt;return true}
  kick(){const a=this.ads>.5?.7:1;this.kz.v+=1.9*a;this.kp.v+=2.5*a;this.kr.v+=(Math.random()-.5)*3*a;this.sl=1}
  update(dt,o){this.t+=dt;const t=this.t;let ev=0;this.up=Math.min(1,this.up+dt*2.6);this.lup+=((this.torch?1:0)-this.lup)*(1-Math.exp(-dt*7));this.ads+=((o.ads&&this.item==='pistol'&&!this.rl?1:0)-this.ads)*(1-Math.exp(-dt*12));
    const A=ss(0,1,this.ads),h=1-A,run=this.run=(this.run||0)+((o.sprint?1:0)-(this.run||0))*(1-Math.exp(-dt*8));this.bob+=dt*o.step;const b=this.bob,am=o.v*(h*.85+.12),nar=cl((1.35-o.asp)/.85,0,1);
    const lx=this.lx.step(dt,cl(o.vx,-3,3)),ly=this.ly.step(dt,cl(o.vy,-3,3)),kz=this.kz.step(dt),kp=this.kp.step(dt),kr=this.kr.step(dt),sl_=this.sto=(this.sto||0)+((this.stow||0)-(this.sto||0))*(1-Math.exp(-dt*13)),low=Math.max(1-ss(0,1,this.up),sl_);this.nar=nar;
    let x,y,z,rx,ry,rz;
    if(this.item==='pistol'){x=(.115-nar*.045)*h;y=-.135*h-.0245*A;z=-.40*h-.37*A;rx=0;ry=.05*h;rz=-.04*h;x+=run*-.02;y+=run*-.06;rx-=run*.45;
      if(this.rl){this.rl+=dt/(this.fastRl?1.0:1.7);const u=this.rl,k=ss(0,.15,u)*(1-ss(.82,1,u));rz+=k*-.5;rx+=k*.45;y+=k*.05;x-=k*.03;const out=ss(.16,.3,u)*(1-ss(.5,.66,u));this.mag.position.set(0,-.26*out*.945,-.26*out*.33);this.mag.visible=!(u>.31&&u<.46);const s=u>.18?u>.62?u>.8?3:2:1:0;if(s!==this.st){this.st=s;ev=s}if(u>.78&&u<.9)this.sl=1;if(u>=1){this.rl=0;ev=4;this.mag.position.set(0,0,0)}}}
    else{x=.19-nar*.075;y=-.17;z=-.43;rx=-.25;ry=.12;rz=.10;y+=run*-.05;rx+=run*-.25;
      if(this.sw){this.sw+=dt/.62;const u=this.sw,s=this.alt?1:-.6;[x,y,z,rx,ry,rz]=key([[0,x,y,z,rx,ry,rz],[.26,x+.07*s,y+.13,z+.06,rx+.75,ry-.55*s,rz-.55*s],[.44,x-.16*s,y+.05,z-.17,rx-1.25,ry+.55*s,rz+.75*s],[.58,x-.20*s,y-.03,z-.12,rx-1.45,ry+.7*s,rz+.9*s],[1,x,y,z,rx,ry,rz]],u);if(u>.40&&!this.hitDone){this.hitDone=true;ev=10}if(u>=1)this.sw=0}}
    if(this.py&&this.item==='bar'){this.py+=dt/.95;const u=this.py;[x,y,z,rx,ry,rz]=key([[0,x,y,z,rx,ry,rz],[.22,.10,-.10,-.50,-1.05,.35,.35],[.36,.08,-.09,-.60,-1.20,.25,.30],[.56,.13,-.16,-.46,-.35,.45,.55],[.66,.12,-.18,-.44,-.25,.5,.6],[1,x,y,z,rx,ry,rz]],u);if(u>=1)this.py=0}
    x+=Math.sin(b)*.010*am+Math.sin(t*.9)*.002*h;y+=-Math.abs(Math.cos(b))*.012*am+Math.sin(t*1.7)*.0024*(h+.1)-low*.28;z+=kz*.42;
    this.R.position.set(x+lx*-.004,y+ly*.003,z);this.R.rotation.set(rx+kp*.10*(h*.5+.5)+ly*.012*h-low*.5,ry+lx*.016*h,rz+kr*.05-lx*.02*h,'YXZ');
    this.sl=Math.max(0,this.sl-dt*13);const e=this.empty&&!this.rl?1:Math.sin(Math.min(1,this.sl)*Math.PI*.5);this.slide.position.z=-.030*e;
    if(this.ps){this.ps+=dt/.7;if(this.ps>=1)this.ps=0}const pu=Math.sin(Math.PI*Math.min(1,this.ps||0))**1.5;const l=ss(0,1,this.lup);this.L.visible=l>.02;this.L.position.set(-.195+nar*.06+Math.sin(b+.6)*.008*am+lx*-.003-A*.03,-.137+pu*.05-(1-l)*.34+Math.abs(Math.sin(b))*.008*am+Math.sin(t*1.3+1)*.002-A*.03,-.45-pu*.20);this.L.rotation.set(-.02+ly*.012-pu*.25,-.07+lx*.014,.05-lx*.02,'YXZ');
    this.hr.g.visible=this.ghost!==1;if(this.item){(this.item==='bar'?this.bar:this.pis).visible=this.ghost!==1}this.hl.g.visible=this.tor.visible=this.ghost!==2;if(this.tk)this.takeStep(dt);if(this.ts)this.tossStep(dt);return ev}
}
