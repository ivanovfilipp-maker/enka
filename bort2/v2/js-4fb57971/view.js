// First-person hands: crowbar, pistol, torch.
import {setGrip,finger,supportHand,sample as key} from './handling.js';
import {finish} from './finish.js';
import * as THREE from 'three';
import{Hand,loadHand,palmQ,FLAT,FOREARM}from'./hand.js';
const V3=THREE.Vector3,Qt=THREE.Quaternion,M4=THREE.Matrix4,E3=THREE.Euler,tm=new M4(),tn=new M4(),tv=new V3(),tw=new V3(),tq=new Qt(),ONE=new V3(1,1,1),MIR=new M4().makeScale(-1,1,1);
const lerp_=(a,b,t)=>a+(b-a)*t,tp2=new M4(),tq2=new M4();
const tp=new M4(),pa=new V3(),pb=new V3(),pc=new V3(),pd=new V3(),qa=new Qt(),qb=new Qt(),qc=new Qt(),qd=new Qt(),ip_=new V3(),iq_=new Qt(),eu=new E3(),XA=new V3(1,0,0),YA=new V3(0,1,0);
export const grM=g=>new M4().compose(new V3(...g[0]),palmQ(new V3(...g[1]),new V3(...g[2]),new Qt()),ONE);
// what the fingers close on. s: capsules and boxes, ax: free to roll round this axis, sw: may be turned on the spot, flo: lies on a surface, alt: other ways to hold it, kg: weight
const SHAPE={
  torch:{s:[{c:[0,0,-.07,0,0,.05,.0145]},{c:[0,0,.066,0,0,.09,.0210]}],ax:[0,0,1],sw:.9,flo:1,kg:.3},
  water:{s:[{c:[0,.035,0,0,.13,0,.0355]}],ax:[0,1,0],kg:.5},bottleG:{s:[{c:[0,.04,0,0,.145,0,.0368]}],ax:[0,1,0],kg:.5},
  radio:{s:[{b:[-.029,0,-.018,.029,.115,.0185]}],sw:1.2,kg:.4,alt:[[[.047,.055,.002],[0,1,0],[-1,0,.05]]]},crowbar:{s:[{c:[0,-.16,0,0,.31,0,.0105]}],ax:[0,1,0],kg:1},
  ammo:{s:[{b:[-.0355,0,-.0255,.0355,.03,.0255]}],sw:1.5,flo:1,kg:.3},bandage:{s:[{b:[-.045,0,-.03,.045,.022,.03]}],sw:1.5,flo:1},
  shells:{s:[{b:[-.07,0,-.05,.07,.062,.05]}],sw:1.5,flo:1,kg:.4},molotov:{s:[{c:[0,.04,0,0,.145,0,.0368]}],ax:[0,1,0],kg:.5},photo2:{s:[{b:[-.0755,-.001,-.107,.0755,.002,.107]}],sw:3.1,flo:1},gunS:{sw:.6,kg:1.6},gunA:{sw:.6,kg:1.6},
  petal:{s:[{b:[-.026,-.001,-.03,.026,.010,.03]}],sw:3.1,flo:1},medkit:{s:[{c:[-.05,.232,0,.05,.232,0,.009]}],kg:1.2,alt:[[[0,.254,0],[1,0,0],[0,-1,.1]]]},pistol:{sw:1.5,flo:1,kg:.6}};
// each weapon in its own frame: where the right palm sits, where the left one holds, how it is carried and aimed
const LONG={
  shotgun:{hip:[.144,-.195,-.300],ads:[0,-.117,-.335],mz:[0,.099,.54],ej:[-.03,.085,.10]},
  rifle:{hip:[.137,-.149,-.29],ads:[0,-.084,-.29],mz:[0,.03,.61],ej:[-.03,.045,.06]}};
// Local offsets for magazine release, insertion, lock and return to shoulder.
// Time followed by lateral, lift, distance, pitch, yaw and roll.
const PISTOL=[
  [0,0,0,0,0,0,0],[.095,-.025,.052,.014,.14,.13,-.21],[.173,-.048,.077,.032,.22,.21,-.39],
  [.223,-.046,.073,.028,.19,.184,-.355],[.362,-.030,.066,.026,.153,.16,-.30],
  [.50,-.048,.079,.023,.235,.196,-.36],[.585,-.049,.082,.023,.219,.18,-.37],
  [.608,-.046,.091,.015,.236,.175,-.336],[.66,-.041,.071,.012,.21,.149,-.254],
  [.765,-.024,.053,.013,.115,.12,-.14],[.842,-.033,.05,.053,.142,.066,-.13],
  [.883,-.029,.047,.028,.106,.047,-.108],[.956,.003,-.006,-.008,-.021,-.002,.019],[1,0,0,0,0,0,0]];
const RIFLE=[
  [0,0,0,0,0,0,0],[.102,-.018,.039,-.039,.07,.082,-.32],[.204,-.035,.082,-.067,.138,.14,-.61],
  [.272,-.038,.071,-.056,.157,.152,-.56],[.40,-.024,.057,-.052,.099,.092,-.43],
  [.511,-.03,.070,-.076,.118,.142,-.54],[.585,-.041,.079,-.072,.126,.17,-.587],
  [.625,-.043,.094,-.087,.15,.167,-.56],[.66,-.04,.081,-.075,.124,.146,-.48],
  [.767,-.092,.007,-.075,.015,-.024,.77],[.827,-.105,.009,-.048,.075,-.055,.80],
  [.873,-.082,.015,-.065,.026,-.014,.636],[.976,.003,-.004,.002,-.012,.003,-.021],[1,0,0,0,0,0,0]];
const cl=(x,a,b)=>x<a?a:x>b?b:x,ss=(a,b,x)=>{const t=cl((x-a)/(b-a),0,1);return t*t*(3-2*t)};
class Sp{constructor(k,d){this.k=k;this.d=d;this.x=0;this.v=0}step(dt,t=0){const n=Math.ceil(dt/.008);for(let i=0;i<n;i++){const h=dt/n;this.v+=((t-this.x)*this.k-this.v*this.d)*h;this.x+=this.v*h}return this.x}}
const SETS={pistol:['pistol','slide','mag'],gunS:['m37','m37p'],gunA:['ak','akmag']};
export class View{
  constructor(cam,w,sh){this.cam=cam;this.w=w;this.sh=sh;this.R=new THREE.Group();this.L=new THREE.Group();cam.add(this.R,this.L);this.item=null;this.torch=false;this.t=0;this.bob=0;this.ads=0;this.up=0;this.lup=0;this.sw=0;this.rl=0;
    this.kz=new Sp(420,24);this.kp=new Sp(300,19);this.kr=new Sp(260,17);this._c=0;this.hlT=0;this.pump=0;this.more=false;this.lx=new Sp(90,15);this.ly=new Sp(90,15);this.sl=0}
  async load(r,q,prog){const w=this.w;await loadHand(r,q,prog,w,this.sh);
    const prop=(n)=>{const o=w.prop(n,this.sh,{near:true,occ:.10});o.traverse(m=>m.frustumCulled=false);return o};
    const rg=this.rg=new THREE.Group();rg.rotation.y=Math.PI;this.R.add(rg);this.hr=new Hand();rg.add(this.hr.g);
    this.bar=prop('crowbar');this.bar.position.set(0,-.078,-.064);this.bar.rotation.x=.335;rg.add(this.bar);
    this.pis=new THREE.Group();this.body=prop('pistol');this.slide=prop('slide');this.mag=prop('mag');this.pis.add(this.body,this.slide,this.mag);rg.add(this.pis);this.muz=new THREE.Object3D();this.muz.position.set(0,.0085,.10);this.pis.add(this.muz);this.port=new THREE.Object3D();this.port.position.set(-.014,.014,.02);this.pis.add(this.port);
    this.long3={};if(w.pj.m37){for(const[k,ps,mv]of[['shotgun',['m37'],'m37p'],['rifle',['ak'],'akmag']]){const g=new THREE.Group();for(const n of ps)g.add(prop(n));const m=prop(mv);g.add(m);rg.add(g);g.visible=false;const mz=new THREE.Object3D(),ej=new THREE.Object3D();mz.position.set(...LONG[k].mz);ej.position.set(...LONG[k].ej);g.add(mz,ej);this.long3[k]={g,mv:m,mz,ej}}const sg=new THREE.CylinderGeometry(.0102,.0102,.050,12).rotateX(Math.PI/2);sg.setAttribute('vc',new THREE.BufferAttribute(new Uint8Array(sg.attributes.position.count*4).map((_,i)=>[190,48,38,255][i%4]),4,true));this.cart=new THREE.Mesh(sg,w.mat('plain','dyn',{sh:this.sh,near:true,occ:.1,env:w.envAny}));this.cart.frustumCulled=false;this.cart.visible=false}
    const lg=new THREE.Group();lg.rotation.y=Math.PI;this.L.add(lg);const lh=this.lh=new THREE.Group();this.hl=new Hand(true);lh.add(this.hl.g);this.tor=prop('torch');lh.add(this.tor);lg.add(lh);this.grip();
    this.lens=new THREE.Mesh(new THREE.CircleGeometry(.0175,16),new THREE.MeshBasicMaterial({color:new THREE.Color(6,5.6,4.8)}));this.lens.position.z=.0905;lh.add(this.lens);
    this.prop=prop;this.held={};this.hands=[new Hand(),new Hand(true)];this.tg=new THREE.Group();this.cam.add(this.tg);if(this.cart)this.tg.add(this.cart);for(const h of this.hands){h.g.visible=false;this.tg.add(h.g)}
    this.R.visible=this.L.visible=false;finish(this)}
  // where the hands sit on each item, in the item's own frame (x left, y up, z forward)
  grip(){setGrip(this)}
  cancelReload(){
    this.rl=this.st=this.fin=this.tl=this.shellCount=this.pump=this.pb=0;
    this.rk=false;this.clip=0;this.bolt?.(0);
    for(const m of [this.mag,this.long3.rifle?.mv,this.long3.shotgun?.mv])if(m){
      m.visible=true;m.position.set(0,0,0);m.quaternion.identity()
    }
    if(this.cart)this.cart.visible=false;
    if(!this.act&&!this.tk&&!this.ts&&!this.hlT)this.hands[1].g.visible=false
  }
  equip(i){
    this.next=null;this.lower=0;this.cancelReload();this.item=i;this.grip();this.up=0;
    this.R.visible=!!i;this.bar.visible=i==='bar';this.pis.visible=i==='pistol';
    for(const k in this.long3)this.long3[k].g.visible=i===k;
    this.long=!!LONG[i];this.sw=this.sl=this.squeeze=this.index=this.bracePM=0;
    for(const spring of [this.kp,this.kr,this.kz])spring.x=spring.v=0
  }
  // Only defer the visible model. An immediate trigger or reload uses the new weapon.
  change(i){
    if(!this.item||!this.R.visible||this.stow||this.rl||this.up<.62){this.equip(i);return}
    this.next=i;this.lower=0
  }
  drawNow(){if(this.next)this.equip(this.next)}
  startReload(){
    this.drawNow();this.rl=.001;this.st=this.shellCount=this.fin=this.tl=0;
    this.rk=this.empty;this.reloadBrace=this.bracePM;this.lj=0
  }
  // while both hands are on something the torch hangs on the chest
  get clip(){return this._c||this.long||this.hlT>0||(this.item==='pistol'&&(this.ads>.07||this.torch&&this.bracePM>.02&&!this.rl))?1:0}
  set clip(v){this._c=v}
  all(v){for(const o of[this.bar,this.pis,...Object.values(this.long3).map(l=>l.g)])o.visible=v;if(this.cart)this.cart.visible=v}
  muzzle(){return this.long3[this.item]?.mz||this.muz}
  eject(){return this.long3[this.item]?.ej||this.port}
  // reach for a thing in the world: the hand takes the shape of the thing on the way, lands on it, the fingers close one after another,
  // from then on the thing is fixed in the hand. o: n prop, src world object, left, pose, grip [p,S,N] in the item's frame, hold {p,r}, to 'pocket'|'equip'|'hold'|'drink', on, done
  take(o){if(this.tk)this.endTake();const L=!!o.left,h=this.hands[L?1:0];let it=null;if(o.make)it=o.make();else if(o.n)it=this.held[o.n]??=SETS[o.n]?(()=>{const g=new THREE.Group();for(const p of SETS[o.n])g.add(this.prop(p));return g})():this.prop(o.n);if(it){it.visible=false;it.scale.setScalar(1);this.tg.add(it)}
    const wait=!L&&this.item?.30:0,k=this.tk={...o,h,it,L,t:-wait,ph:0,T:o.T||[.62,.20,.62,o.look??.75,.50]};if(!L)this.stow=1;
    const S=SHAPE[o.n]||{},g0=grM(o.grip);if(o.hold.h){const[p,F,N]=o.hold.h.map(v=>new V3(...v));tm.compose(p,palmQ(new V3().crossVectors(F,N),N,new Qt()),ONE);this.iOf(tm,g0,L,tn).decompose(pa,qa,tv);eu.setFromQuaternion(qa,'YXZ');k.hold={p:pa.toArray(),r:[eu.x,eu.y,eu.z]}}k.gH=g0;k.fH=o.pose==='pis'?FLAT('pis'):S.s?Hand.fit(S.s,g0,o.pose||'rest',S.o):FLAT(o.pose);
    this.plan(k,S,g0);k.fP=k.gP===g0?k.fH:o.pose==='pis'?FLAT('pis'):Hand.fit(S.s,k.gP,o.pose||'rest',S.o);const op=FLAT('open');k.fA=k.fP.map((v,i)=>i<13?v*.42+op[i]*.75:i<18?v*.35+op[i]*.65:v);k.kg=S.kg||0;this.fing=[...FLAT('rest')];h.pose(this.fing);return k}
  // the easiest way to put a hand on it: roll the grip round the thing's axis, or turn the small thing on the spot
  plan(k,S,g0){k.gP=g0;k.sw=0;if(k.free||k.flat)return;k.src.updateWorldMatrix(true,false);const I=tm.copy(k.src.matrixWorld),ip=new V3().setFromMatrixPosition(I),c=k.stand||{x:this.cam.position.x,z:this.cam.position.z,y:this.cam.position.y},dx=ip.x-c.x,dz=ip.z-c.z,l=Math.hypot(dx,dz)||1,fw=new V3(dx/l,0,dz/l),rt=new V3(-fw.z,0,fw.x),sx=k.L?-1:1,E=new V3(c.x,c.y-.46,c.z).addScaledVector(rt,.24*sx).addScaledVector(fw,.06),pref=new V3(0,.62,0).addScaledVector(rt,-.78*sx);
    let best=1e9;const H=new M4(),Rr=new M4(),F=new V3(),N=new V3(),Sd=new V3(),W=new V3(),J=new M4(),flo=S.flo?1:0;
    const roll=S.ax?Array.from({length:24},(_,i)=>i*Math.PI/12):[0],yaw=S.sw?Array.from({length:15},(_,i)=>(i-7)*S.sw/7):[0],alts=[g0,...(S.alt||[]).map(grM)];
    for(const a of alts)for(const f of roll){const G=f?new M4().multiplyMatrices(Rr.makeRotationAxis(new V3(...S.ax),f),a):a;for(const y of yaw){J.makeRotationY(y).multiply(tn.copy(I).setPosition(0,0,0));H.copy(J);if(k.L)H.multiply(MIR);H.multiply(G);H.setPosition(H.elements[12]+ip.x,H.elements[13]+ip.y,H.elements[14]+ip.z);Sd.setFromMatrixColumn(H,0).normalize();F.setFromMatrixColumn(H,1).normalize();N.setFromMatrixColumn(H,2).normalize();W.setFromMatrixPosition(H).addScaledVector(F,-.054);const fa=W.clone().sub(E).normalize();
      const c=Math.max(0,F.angleTo(fa)-.2)**2*1.3+(1-Sd.dot(pref))*.55+Math.max(0,N.y+(flo?.25:-.15))**2*9+Math.abs(y)*.12+(a===g0?0:.05)+Math.max(0,-F.y-.93)*4;if(c<best){best=c;k.gP=G;k.sw=y}}}k.cost=best}
  release(){if(this.tk&&this.tk.ph===3){this.tk.ph=4;this.tk.t=0;this.tk.to='pocket'}}
  endHeal(){if(!this.hlT)return;this.hlT=0;this.hcb=null;if(this.held.roll){this.held.roll.visible=false;this.tg.remove(this.held.roll)}if(this.wrap)this.wrap.visible=false;for(const h of this.hands)h.g.visible=false;this.stow=0}
  endTake(){const k=this.tk;if(!k)return;k.h.g.visible=false;if(k.it){k.it.visible=false;this.tg.remove(k.it)}this.tk=null;this.stow=0;this.ghost=0}
  // hand <-> thing, for the left hand everything lives in a mirrored space
  hOf(I,G,L,out){out.copy(I);if(L)out.premultiply(MIR).multiply(MIR);return out.multiply(G)}
  iOf(H,G,L,out){out.copy(H).multiply(tp.copy(G).invert());if(L)out.premultiply(MIR).multiply(MIR);return out}
  // where an idle hand hangs, in camera space (right hand)
  hang(out,o={}){const c=this.cam.rotation.x,e=(v)=>v.applyAxisAngle(XA,-c),p=e(new V3(o.x??.25,o.y??-.64,o.z??-.12)),F=e(new V3(-.16,-.72,-.62)).normalize(),N=e(new V3(-.92,-.05,.25)).normalize();return out.compose(p,palmQ(new V3().crossVectors(F,N),N,new Qt()),ONE)}
  takeStep(dt){const k=this.tk,h=k.h,A=k.A??=new M4(),B=k.B??=new M4(),C=k.C??=new M4(),T=k.T,heavy=k.kg;k.t+=dt;h.g.visible=k.t>0||k.ph>0;this.cam.updateMatrixWorld();const ci=k.ci??=new M4();ci.copy(this.cam.matrixWorld).invert();
    const put=(M,I)=>{M.decompose(h.m.position,h.m.quaternion,tv);if(k.it&&I){I.decompose(k.it.position,k.it.quaternion,tv)}},mixM=(X,Y,p,q,out)=>{X.decompose(pa,qa,tv);Y.decompose(pb,qb,tv);return out.compose(pa.lerp(pb,p),qa.slerp(qb,q),ONE)};
    // the thing where it lies, turned by s of the planned swivel
    const lie=s=>{k.src.updateWorldMatrix(true,false);const m=C.copy(k.src.matrixWorld);m.decompose(pc,qc,tv);k.sc=tv.x;if(k.sw)qc.premultiply(tq.setFromAxisAngle(YA,k.sw*s));m.compose(pc,qc,ONE);m.premultiply(ci);pc.setFromMatrixPosition(m);const l=pc.length();if(l>.86&&!k.free)m.setPosition(pc.multiplyScalar(.86/l));return m};
    // the pose in front of the eyes
    const H=k.hold,nar=this.nar||0,hold=()=>{const u=k.ph===3?k.t:0,env=k.ph===3?ss(0,.35,u)*(k.to==='hold'?.5+.5*Math.exp(-u*.5):1-ss(T[3]-.3,T[3],u)):0,wy=(k.turn??.24)*Math.sin(u*2.6)*env,wx=.10*Math.sin(u*1.9+.6)*env;ip_.set(H.p[0]*(1-nar*.5),H.p[1]+Math.sin(this.t*1.4)*.003+Math.sin(u*1.7)*.004*env,H.p[2]);iq_.setFromEuler(eu.set(H.r[0]+Math.sin(this.t*1.1)*.012,H.r[1],H.r[2],'YXZ'));iq_.premultiply(tq.setFromEuler(eu.set(wx,wy,wy*.35,'YXZ')));
      if(k.to==='drink'&&k.ph===3){const w=ss(.15,.65,u)*(1-ss(1.55,2.0,u));ip_.lerp(tv.set(.015,-.085,-.17),w);iq_.slerp(tq.setFromEuler(eu.set(1.75+.25*ss(.6,1.4,u)+.03*Math.sin(u*11)*ss(.7,.9,u),0,.15,'XYZ')),w)}return B.compose(ip_,iq_,ONE)};
    const f=this.fing;
    if(k.ph===0){const u=cl(k.t/T[0],0,1),I=lie(0);k.src.matrixWorld.decompose(pc,qc,tv);const cont=this.hOf(k.sw?lie(1):I,k.gP,k.L,A);cont.decompose(pa,qa,tv);this.hang(tm).decompose(pb,qb,tv);const N=pc.set(0,0,1).applyQuaternion(qa),up=tw.set(0,1,0).transformDirection(ci);if(k.L)up.x*=-1;const s1=ss(0,.82,u),s2=ss(.52,1,u);
      pd.copy(pa).addScaledVector(N,-.075).addScaledVector(up,.035);tv.copy(pb).lerp(pd,s1);tv.x+=.035*Math.sin(Math.PI*s1);tv.addScaledVector(pd.subVectors(pa,pd).addScaledVector(N,-.005),s2);h.m.position.copy(tv);h.m.quaternion.copy(qb).slerp(qa,ss(.04,.86,u));
      const o1=ss(.10,.70,u),r=FLAT('rest');for(let i=0;i<f.length;i++)f[i]=r[i]+(k.fA[i]-r[i])*o1;h.pose(f);if(k.t>=T[0]){k.ph=1;k.t=0}}
    if(k.ph===1){const u=cl(k.t/T[1],0,1);if(!k.in){if(k.it&&!k.keep){k.src.visible=false}if(k.it)k.it.visible=true;k.in=1}const s=ss(0,.9,u),I=lie(s);if(k.it)k.it.scale.setScalar(k.sc||1);const cont=this.hOf(k.sw?lie(1):I,k.gP,k.L,A);cont.decompose(pa,qa,tv);const N=pc.set(0,0,1).applyQuaternion(qa);pa.addScaledVector(N,-.005*(1-ss(0,.8,u)));lie(s);tm.compose(pa,qa,ONE);put(tm,C);
      // thumb and index first, the little finger last
      for(let i=0;i<f.length;i++){const d=i<12?(i/3|0)*.13:0,q=ss(d,.6+d,u);f[i]=k.fA[i]+(k.fP[i]-k.fA[i])*q}h.pose(f);if(k.t>=T[1]*.55&&!k.sn){k.sn=1;k.on?.()}if(k.t>=T[1]){k.ph=2;k.t=0}}
    else if(k.ph===2){const u=cl(k.t/T[2],0,1),q=u<.5?2*u*u:1-2*(1-u)*(1-u),g=ss(.30,.95,u);const I=lie(1),from=this.hOf(I,k.gP,k.L,A);from.decompose(pa,qa,tv);const to=this.hOf(hold(),k.gH,k.L,tm);to.decompose(pb,qb,tv);const up=tw.set(0,1,0).transformDirection(ci);if(k.L)up.x*=-1;
      // up off the surface first, then towards the eyes; a heavy thing sags
      pa.lerp(pb,q).addScaledVector(up,.045*Math.sin(Math.PI*Math.min(1,u*1.25))**2-.02*heavy*Math.sin(Math.PI*u));qa.slerp(qb,ss(.12,1,u));A.compose(pa,qa,ONE);
      k.gP.decompose(pc,qc,tv);k.gH.decompose(pd,qd,tv);tn.compose(pc.lerp(pd,g),qc.slerp(qd,g),ONE);put(A,this.iOf(A,tn,k.L,tm));if(k.it)k.it.scale.setScalar(1+((k.sc||1)-1)*(1-q));const lo=1-.16*Math.sin(Math.PI*g)*(k.gP===k.gH?0:1);for(let i=0;i<f.length;i++)f[i]=(k.fP[i]+(k.fH[i]-k.fP[i])*g)*(i<12?lo:1);h.pose(f);if(k.t>=T[2]){k.ph=3;k.t=0;k.up?.()}}
    else if(k.ph===3){hold();put(this.hOf(B,k.gH,k.L,A),B);h.pose(k.fH);if(k.to==='drink'?k.t>2.1:k.to!=='hold'&&k.t>=T[3]){k.ph=4;k.t=0;if(k.to==='equip'){k.wear();if(k.L)this.lup=1;else{this.up=1;this.stow=0}this.ghost=k.L?2:1}}}
    else if(k.ph===4){const u=cl(k.t/T[4],0,1);hold();this.hOf(B,k.gH,k.L,A);
      if(k.to==='equip'){const G=k.L?this.hl:this.hr;G.m.updateWorldMatrix(true,false);tm.multiplyMatrices(ci,G.m.matrixWorld);if(k.L)tm.premultiply(MIR);mixM(A,tm,ss(0,1,u),ss(0,1,u),tn);put(tn,this.iOf(tn,k.gH,k.L,tm));const e=FLAT(this.item!=='bar'&&!k.L?'pis':k.L?'tor':'bar'),q=ss(0,1,u);for(let i=0;i<f.length;i++)f[i]=k.fH[i]+(e[i]-k.fH[i])*q;h.pose(f)}
      else{this.hang(tm,{x:.17,y:-.60,z:-.10});const q=u*u*(1.6-.6*u);mixM(A,tm,q,ss(.1,1,u),tn);put(tn,this.iOf(tn,k.gH,k.L,tm))}
      if(k.t>=T[4]){const f=k.done;this.endTake();f?.()}}
    if(k.torch&&this.tk)k.torch(k)}
  // throw what the right hand holds
  toss(cb,n='bottleG'){if(this.ts)return;const it=this.held['toss'+n]??=this.prop(n);this.tg.add(it);this.ts={t:0,it,cb};this.stow=1;this.hands[0].pose('jar')}
  tossStep(dt){const s=this.ts,h=this.hands[0];s.t+=dt;const u=Math.min(1,s.t/.66),k=key([[0,.24,-.50,-.22, .0,.8,-.6, -.6,-.4,-.6],[.32,.27,.00,-.24, .10,1,.35, -.45,.2,-.9],[.52,.12,.05,-.52, -.05,.55,-.85, -.25,-.75,-.55],[.70,-.03,-.17,-.52, -.30,-.45,-.85, -.10,-.85,.40],[1,-.02,-.55,-.34, -.2,-.6,-.7, 0,-.8,.6]],u);
    // finger direction and palm normal give the hand, the bottle sits in it
    const F=tv.set(k[3],k[4],k[5]).normalize(),N=tw.set(k[6],k[7],k[8]).normalize(),S=new V3().crossVectors(F,N),q=palmQ(S,N,tq),p=new V3(k[0],k[1],k[2]);h.g.visible=true;h.set(p,q);
    const gi=this.bg??=new M4().compose(new V3(.056,.10,.010),palmQ(new V3(0,1,0),new V3(-1,0,.1)),ONE).invert();tm.compose(p,q,ONE).multiply(gi).decompose(s.it.position,s.it.quaternion,tw);s.it.visible=!!s.cb;if(s.cb&&u>.52){const f=s.cb;s.cb=null;s.it.visible=false;f()}const close=FLAT('jar'),op=FLAT('open'),rest=FLAT('rest');
    for(let j=0;j<h.cur.length;j++){
      const lag=j<12?(3-(j/3|0))*.011:0;
      const a=ss(.443+lag,.573+lag,u),b=ss(.67,.96,u);
      h.cur[j]=lerp_(lerp_(close[j],op[j],a),rest[j],b)
    }
    h.apply();if(u>=1){h.g.visible=false;this.tg.remove(s.it);this.ts=null;this.stow=0}}
  // open palm on a door, following it while it goes. f(): {p,F,N}
  touch(f,o={}){if(this.act||this.tk)return;const L=(!this.torch||this.long)&&this.item,k=[{a:.27,b:.27+(o.hold??.45),f,pose:o.pose||'palm',off:o.off}];this.plant({T:.27+(o.hold??.45)+.32,[L?'L':'R']:k})}
  // both hands on the crowbar: drive it behind the end of a board, lean back, let go a little, drive it deeper, tear it off
  // o: tip (world, behind the board), r right, b towards the player, v variant, on(event), lift(metres), done
  pry(o){if(this.act||this.tk)return false;const it=this.held.crowbar??=this.prop('crowbar');it.scale.setScalar(1);this.tg.add(it);const s=SHAPE.crowbar.s,G=(y)=>grM([[.024,y,.005],[0,1,0],[-1,0,-.05]]),a=this.act={...o,t:0,n:0,it,g0:grM([[-.024,.003,-.005],[0,1,0],[1,0,.05]]),gR:G(.215),gL:G(.075),f:[...FLAT('bar')]};a.fR=Hand.fit(s,a.gR,'bar');a.fL=Hand.fit(s,a.gL,'bar');this.clip=1;return true}
  // hands that hold on to places in the world: a ledge, a rung, a door. Each hand has a list of holds {a,b,p,F,N,pose} or {a,b,f()} with times from the start
  plant(o){if(this.act){this.endAct()}if(o.L&&this.long&&!o.R)this.stow=1;this.act={...o,t:0,fg:[[...FLAT('rest')],[...FLAT('rest')]]};if(this.item&&o.R)this.stow=1;if(o.L)this.clip=1}
  endAct(){const a=this.act;if(!a)return;this.hands[0].g.visible=this.hands[1].g.visible=false;if(a.it){a.it.visible=false;this.tg.remove(a.it)}this.act=null;this.clip=0;this.strain=0;if(!this.tk)this.stow=0}
  plantStep(dt){const a=this.act;a.t+=dt;const t=a.t;this.cam.updateMatrixWorld();const ci=tn.copy(this.cam.matrixWorld).invert();
    [a.R,a.L].forEach((K,i)=>{const h=this.hands[i];if(!K||!K.length){if(!this.tk)h.g.visible=false;return}const H=k=>{const q=k.f?k.f():k,m=k.m??=new M4(),p=tv.copy(q.p).applyMatrix4(ci),F=pc.copy(q.F).transformDirection(ci),N=pd.copy(q.N).transformDirection(ci);const so=this.sho?.[i];if(so){const l=p.distanceTo(so);if(l>.60)p.sub(so).multiplyScalar(.60/l).add(so)}if(i){p.x*=-1;F.x*=-1;N.x*=-1}p.addScaledVector(N,-(k.off??.017));const S=tw.crossVectors(F,N);return m.compose(p,palmQ(S.clone(),N.clone(),tq),ONE)};
      this.hang(tm,{x:.21,y:-.56}).decompose(pa,qa,tv);const pA=pa.clone(),qA=qa.clone(),f=a.fg[i];let from=null,to=null,w=0,arc=0;const n=K.length,go=.24;let j=0;while(j<n&&t>K[j].b)j++;
      if(j===0){to=K[0];w=ss(K[0].a-go,K[0].a,t);arc=.03}else if(j<n){from=K[j-1];to=K[j];w=ss(from.b,to.a,t);arc=to.arc??.05}else{from=K[n-1];w=ss(from.b,from.b+.30,t)}
      if(from){H(from).decompose(pA,qA,new V3())}if(to)H(to).decompose(pb,qb,new V3());else{this.hang(tm,{x:.21,y:-.60}).decompose(pb,qb,tv)}
      const bump=Math.sin(Math.PI*w)*arc;h.m.position.copy(pA).lerp(pb,w);h.m.position.y+=bump;h.m.position.z+=bump*.8;h.m.quaternion.copy(qA).slerp(qb,ss(0,.9,w));h.g.visible=!(j===0&&w<=0)&&!(j===n&&w>=1);
      const P0=FLAT(from?from.pose:'rest'),P1=FLAT(to?to.pose:'rest'),op=FLAT('open'),o=Math.sin(Math.PI*w)*(from&&to?.7:.35);for(let q=0;q<f.length;q++){const v=P0[q]+(P1[q]-P0[q])*w;f[q]=v+(op[q]-v)*o*(q<18?1:0)}h.pose(f)});
    if(t>=a.T){const d=a.done;this.endAct();d?.()}}
  actStep(dt){const a=this.act;if(!a.tip)return this.plantStep(dt);const v=a.v||0;a.t+=dt*(v===1?1.12:v===2?1.22:1);let t=a.t;if(v===1&&t>.66)t+=.80;const ev=(i,at,n)=>{if(a.n===i&&t>=at){a.n++;a.on?.(n)}};ev(0,.50,'stick');ev(1,.72,'creak');ev(2,1.47,'stick2');ev(3,1.58,'creak2');ev(4,1.845,'pop');
    const K=key([[0,.11,.05,.05,.78,.56,.28],[.40,.11,.05,.05,.78,.56,.28],[.51,0,0,0,.80,.57,.16],[.68,0,0,0,.80,.56,.18],[1.20,0,0,.014,.68,.50,.53],[1.38,0,0,.006,.74,.54,.34],[1.48,-.03,-.006,0,.77,.55,.26],[1.58,-.03,-.006,0,.76,.55,.29],[1.82,-.02,0,.02,.60,.46,.65],[1.89,.02,.03,.10,.46,.42,.77],[2.02,.07,.09,.17,.52,.62,.58],[2.24,.12,-.10,.24,.34,.86,.05],[2.7,.12,-.16,.26,.30,.90,-.05]],t);
    const st=ss(.8,1.1,t)*(1-ss(1.2,1.3,t))+ss(1.6,1.74,t)*(1-ss(1.84,1.86,t)),j=st*.007;this.strain=st;a.lift?.(.042*ss(.70,1.2,t)-.022*ss(1.22,1.42,t)+.052*ss(1.58,1.83,t));
    // the bar in the world: chisel end behind the board, claw towards the player
    const r=a.r,b=a.b,U=YA,d=pa.copy(r).multiplyScalar(K[3]+Math.sin(a.t*83)*j).addScaledVector(U,K[4]+Math.sin(a.t*97)*j).addScaledVector(b,K[5]+Math.sin(a.t*71)*j).normalize(),z=pb.copy(b).addScaledVector(d,-b.dot(d)).normalize(),x=pc.crossVectors(d,z);const M=tm.makeBasis(x,d,z);const o=pd.set(0,-.21,-.03).applyMatrix4(M).negate().add(a.tip).addScaledVector(r,K[0]).addScaledVector(U,K[1]).addScaledVector(b,K[2]);M.setPosition(o);
    this.cam.updateMatrixWorld();const ci=tn.copy(this.cam.matrixWorld).invert(),I=a.I??=new M4();I.multiplyMatrices(ci,M);
    // from the carried pose and back to it
    const e=ss(0,.42,t)*(1-ss(2.12,2.58,t));if(e<1){this.R.updateWorldMatrix(true,true);const E=a.E??=new M4();E.multiplyMatrices(ci,this.bar.matrixWorld);E.decompose(pa,qa,tv);I.decompose(pb,qb,tv);I.compose(pa.lerp(pb,e),qa.slerp(qb,e),ONE)}
    I.decompose(a.it.position,a.it.quaternion,tv);a.it.visible=true;
    const H=a.H??=new M4(),R=this.hands[0],L=this.hands[1],g=ss(.05,.40,t)*(1-ss(2.14,2.52,t));a.g0.decompose(pa,qa,tv);a.gR.decompose(pb,qb,tv);
    // the right hand slides up the shaft and rolls round to pull
    const G=a.G??=new M4();G.compose(pa.lerp(pb,g),qa.slerp(qb,g),ONE);this.hOf(I,G,false,H).decompose(R.m.position,R.m.quaternion,tv);R.g.visible=true;const B=FLAT('bar'),sq=1+.05*st;for(let i=0;i<a.f.length;i++)a.f[i]=(B[i]+(a.fR[i]-B[i])*g)*(i<12?sq*(1-.18*Math.sin(Math.PI*g)):1);R.pose(a.f);
    const l=ss(.22,.60,t)*(1-ss(1.98,2.36,t));L.g.visible=l>.01;if(l>.01){this.hang(a.E2??=new M4(),{x:.22,y:-.60}).decompose(pa,qa,tv);this.hOf(I,a.gL,true,H).decompose(pb,qb,tv);L.m.position.copy(pa).lerp(pb,l);L.m.position.y+=.03*Math.sin(Math.PI*l);L.m.quaternion.copy(qa).slerp(qb,ss(0,.85,l));const O=FLAT('rest'),c=ss(.80,1,l);for(let i=0;i<a.f.length;i++)a.f[i]=(O[i]+(a.fL[i]-O[i])*c)*(i<12?1+.05*st:1);L.pose(a.f)}
    if(t>=2.58){R.g.visible=L.g.visible=false;a.it.visible=false;this.tg.remove(a.it);this.act=null;this.clip=0;this.strain=0;a.done?.()}}
  swing(){this.drawNow();if(this.sw)return false;this.sw=.001;this.hitDone=false;this.alt=!this.alt;return true}
  // a blow: where the fist goes and where the bar points; the fist itself stays in line with the forearm
  swingPose(u){const K=this.alt?[[0,.24,-.12,-.36,.20,.90,.38],[.24,.30,.03,-.27,.46,.76,.46],[.37,.15,.01,-.49,-.20,.76,-.62],[.44,.03,-.05,-.55,-.72,.44,-.54],[.56,-.12,-.15,-.47,-.95,-.12,-.30],[.74,-.02,-.24,-.42,-.80,.30,-.52],[1,.12,-.22,-.42,-.30,.80,-.50]]:[[0,.10,-.14,-.38,-.30,.90,.30],[.24,-.10,.0,-.34,-.76,.60,.26],[.37,.02,.0,-.50,-.34,.76,-.56],[.44,.13,-.04,-.55,.34,.62,-.71],[.56,.28,-.10,-.45,.88,.26,-.40],[.74,.24,-.20,-.40,.60,.60,-.52],[1,.18,-.20,-.42,.20,.85,-.48]];
    const k=key(K,u),w=ss(0,.19,u)*(1-ss(.68,1,u)),p=pa.set(k[0],k[1],k[2]),d=pb.set(k[3],k[4],k[5]).normalize(),f=pc.set(k[0]-.27,k[1]+.46,k[2]+.05).normalize();f.addScaledVector(d,-f.dot(d)).normalize();const N=pd.crossVectors(d,f);tm.compose(p,palmQ(d.clone(),N.clone(),qa),ONE);
    // the whole right-hand group follows the fist
    const g=this.hr.m;g.updateMatrix();const loc=tn.makeRotationY(Math.PI).multiply(g.matrix).invert();tm.multiply(loc).decompose(pa,qa,tv);this.R.position.lerp(pa,w);qb.copy(this.R.quaternion).slerp(qa,w);this.R.quaternion.copy(qb)}
  kick(k=1){
    const a=(1-.32*this.ads)*k,rifle=this.item==='rifle';
    this.kz.v+=a*(rifle?1.68:this.long?1.24:1.94);
    this.kp.v+=a*(rifle?2.42:this.long?1.87:4.65);
    this.kr.v+=a*((Math.random()-.5)*1.3-(rifle?.43:.86));
    this.sl=1;this.squeeze=1.22;
    if(this.item==='shotgun')this.pump=.60
  }
  update(dt,o){
    if(this.next){
      this.lower+=dt/.135;
      if(this.lower>=1||this.rl||this.ts||this.tk||this.act||this.hlT)this.drawNow()
    }
    this.t+=dt;const t=this.t;let ev=0;this.up=Math.min(1,this.up+dt*2.6);this.lup+=((this.torch&&!this.clip?1:0)-this.lup)*(1-Math.exp(-dt*7));this.ads+=((o.ads&&this.item!=='bar'&&this.item&&!this.rl&&!this.hlT&&!this.next&&!this.stow?1:0)-this.ads)*(1-Math.exp(-dt*12));
    const A=ss(0,1,this.ads),h=1-A,run=this.run=(this.run||0)+((o.sprint&&!o.ads&&!o.body?.fire&&!this.sw&&!this.rl?1:0)-(this.run||0))*(1-Math.exp(-dt*8));// Ease the arms in and out of a stride. Keep the sight stable when aiming.
    this.stride=(this.stride||0)+(o.v-(this.stride||0))*(1-Math.exp(-dt*10));
    this.bob+=dt*o.step;const b=this.bob,am=this.stride*(h*.85+.06),nar=cl((1.35-o.asp)/.85,0,1);
    const lx=this.lx.step(dt,cl(o.vx,-3,3)),ly=this.ly.step(dt,cl(o.vy,-3,3)),kz=this.kz.step(dt),kp=this.kp.step(dt),kr=this.kr.step(dt),sl_=this.sto=(this.sto||0)+((this.stow||0)-(this.sto||0))*(1-Math.exp(-dt*13)),low=Math.max(1-ss(0,.935,this.up),sl_,ss(0,1,this.lower));this.nar=nar;
    let x,y,z,rx,ry,rz;
    if(this.item==='pistol'){
      x=(.111-nar*.045)*h;y=-.112*h-.025*A;z=-.387*h-.395*A;
      rx=.033*h;ry=.092*h;rz=-.065*h;
      if(this.rl){
        const u=this.rl+=dt/(this.fastRl?1:1.7);
        const phase=u>.80?3:u>.60?2:u>.18?1:0;
        if(phase!==this.st){
          this.st=phase;
          if(phase!==3||this.rk)ev=phase;
          if(phase===2){this.kp.v+=.86;this.kz.v-=.35}
        }
        this.clip=u<.944?1:0;
        if(u>=1){this.bracePM=this.torch?0:1;this.cancelReload();ev=4}
      }
    }else if(this.long){
      const l=LONG[this.item];
      x=lerp_(l.hip[0]-nar*.045,l.ads[0],A);y=lerp_(l.hip[1],l.ads[1],A);z=lerp_(l.hip[2],l.ads[2],A);
      rx=.021*h;ry=.088*h;rz=-.062*h;
      if(this.rl){
        const prev=this.rl;
        if(this.item==='shotgun'){
          if(this.fin){
            this.fin-=dt;
            if(this.fin<=0){this.cancelReload();ev=4}
          }else{
            this.rl+=dt/(this.fastRl?.43:.60);
            if(prev<.50&&this.rl>=.50)ev=5;
            if(this.rl>=1){
              if(this.more){this.rl-=1;this.rl=Math.max(.001,this.rl);this.shellCount++}
              else{this.fin=.42;this.pump=.42;ev=6}
            }
          }
          this.tl=this.rl?Math.min(1,this.tl+dt*4.9):0;
          const k=ss(0,1,this.tl)*(this.fin?ss(0,.32,this.fin):1);
          const press=this.fin?0:ss(.38,.523,this.rl)*(1-ss(.523,.73,this.rl));
          x-=k*(.03+press*.006);y+=k*(.056+press*.009);z-=.06*k;
          rx+=k*(.133+press*.028);ry+=k*.154;rz-=k*(.825-press*.075)
        }else{
          const u=this.rl+=dt/(this.fastRl?1.45:2.1),phase=u>.80?3:u>.62?2:u>.22?1:0;
          if(phase!==this.st){
            this.st=phase;ev=phase;
            if(phase===1)this.kp.v-=.48;
            if(phase===2){this.kp.v+=.8;this.kz.v-=.5}
            if(phase===3)this.kz.v+=.61
          }
          if(u>=1){this.cancelReload();ev=4}
        }
      }
    }else{
      x=.177-nar*.065;y=-.139;z=-.391;rx=-.27;ry=.178;rz=.092;
      if(this.sw){this.sw+=dt/.62;const u=this.sw;if(u>.40&&!this.hitDone){this.hitDone=true;ev=10}if(u>=1)this.sw=0}
    }
    if(this.rl&&this.item!=='shotgun'){
      const r=key(this.long?RIFLE:PISTOL,this.rl,this.path??=[]);
      x+=r[0];y+=r[1];z+=r[2];rx+=r[3];ry+=r[4];rz+=r[5]
    }
    // The muzzle trails a turn. Elbows give on the downbeat and settle a little
    // later. Ease these offsets out of aim to preserve bore and sight alignment.
    const load=run*h*(1-low),stride=Math.sin(b),beat=Math.sin(2*b-.42),held=h*(1-low);
    const lift=Math.sin(Math.PI*ss(.26,1,this.up))*(1-sl_);
    const raise=Math.sin(this.ads*Math.PI)*(this.rl?0:1);
    x+=load*(this.long?-.034:.01)+.016*low+lift*.027+raise*.013;
    y+=load*(this.long?-.035:-.065)+.014*lift-.012*raise;
    z+=.047*low+.022*load-.021*lift+.018*raise;
    rx-=load*(this.long?.24:.43)-.032*lift;
    ry+=load*(this.long?.42:.22)+.10*low-.064*lift;
    rz-=load*(this.long?.26:.21)+.27*low-.12*lift+.115*raise;
    const still=held*(1-.72*this.stride)*(this.rl?.18:1);
    rx+=.0045*Math.sin(t*1.7+.48)*still+.019*beat*am;
    ry+=.004*Math.sin(t*.88+.22)*still+.019*stride*am;
    rz+=.008*Math.sin(t*.91-.51)*still+.026*load*Math.sin(b+.52);
    const stepDrop=.5+.5*Math.cos(2*b-.24);
    x+=stride*.014*am+Math.sin(t*.9)*.002*still;
    y+=-stepDrop*.012*am+Math.sin(t*1.7)*.0026*still-low*.28;
    z+=kz*(this.long?.53:.57)-.009*am*Math.sin(2*b);
    rz+=.019*Math.sin(b-.35)*am;
    // Body motion stays in camera space. Ease it out before sights line up.
    const P=o.body,free=P&&!P.dead&&!P.lock&&!this.act&&!this.tk&&!this.ts&&!this.hlT&&!this.rl&&!this.sw;
    const w=free?h*(1-low):0, ease=1-Math.exp(-dt*12);
    this.wall=lerp_(this.wall||0,free&&!P.fire?P.wall:0,ease);
    this.tight=lerp_(this.tight||0,free?P.side:0,ease);
    const shield=free?w*ss(0,.27,P.brace)*(1-ss(.36,.52,P.brace)):0;
    if(w){
      const tuck=this.wall*w,side=this.tight*w,fatigue=P.effort*w,wound=w*cl((.56-P.hp/P.hpMax)*1.7+P.hurt*.65,0,1);
      const dip=P.land*w,breath=Math.sin(t*4.5)*fatigue;
      x+=-.035*side-.025*tuck+.013*breath;
      z+=tuck*(this.long?.104:.082)+.02*dip+.032*shield;
      y+=.009*breath-.024*tuck-.032*wound-.027*dip+(this.long?.035:-.036)*shield;
      rx+=-.24*tuck-.09*dip-.075*wound+.028*breath;
      ry+=.28*tuck+.12*side;rz+=-.21*tuck-.16*side+.115*wound-.25*shield;
    }
    this.R.position.set(x+lx*-.004*h-kr*.056,y+ly*.003*h+kp*.044,z);this.R.rotation.set(rx+kp*(.64-.16*A)+ly*.012*h-low*.58,ry+lx*.016*h-kr*.14,rz+kr*.53-lx*.02*h,'YXZ');
    if(this.sw&&this.item==='bar')this.swingPose(this.sw);
    this.sl=Math.max(0,this.sl-dt*10.6);
    const cycle=ss(0,.38,1-this.sl)*(1-ss(.38,1,1-this.sl));
    let e=this.empty&&!this.rl?1:cycle;
    if(this.rl&&this.rk)e=(1+.12*ss(.78,.842,this.rl))*(1-ss(.854,.886,this.rl));
    this.slide.position.z=-.030*e;
    if(this.item==='rifle'&&!this.rl)this.bolt?.(.081*cycle);
    if(this.item==='shotgun'){
      this.pump=Math.max(0,this.pump-dt);
      const u=.60-this.pump;
      this.pb=this.fin?ss(.16,.262,.42-this.fin)*(1-ss(.285,.397,.42-this.fin)):ss(.154,.297,u)*(1-ss(.334,.513,u));
      this.long3.shotgun.mv.position.z=-.085*this.pb;
      this.R.rotation.x+=this.pb*.054;this.R.rotation.z-=this.pb*.091;
      this.R.position.z+=this.pb*.016;this.R.position.x-=this.pb*.009
    }
    finger(this,dt,o);
    const pu=run*.5+low*.17,l=ss(0,1,this.lup);this.L.visible=l>.02;this.L.position.set(-.195+nar*.06+Math.sin(b+.6)*.008*am+lx*-.003-A*.03,-.137+pu*.05-(1-l)*.34+(.5-.5*Math.cos(2*b-.42))*.008*am+Math.sin(t*1.3+1)*.002-A*.03,-.45-pu*.20);this.L.rotation.set(-.02+ly*.012-pu*.25,-.07+lx*.014,.05-lx*.02,'YXZ');
    this.R.visible=!!this.item&&sl_<.955&&!this.act?.tip;this.hr.g.visible=this.ghost!==1;if(this.item){(this.item==='bar'?this.bar:this.long?this.long3[this.item].g:this.pis).visible=this.ghost!==1}this.hl.g.visible=this.tor.visible=this.ghost!==2;if(this.tk)this.takeStep(dt);if(this.ts)this.tossStep(dt);if(this.act)this.actStep(dt);if(this.hlT)this.healStep(dt);
    // The free hand shields the eyes from nearby glass. Never steal a hand from an action.
    const guard=shield>.005&&!this.long&&!this.torch&&this.lup<.05;
    supportHand(this,dt,guard);
    if(guard){
      const L=this.hands[1],p=pa.set(.26-.158*shield,-.43+.432*shield,-.32+.043*shield);
      const F=pb.set(-.72,.64,-.19).normalize(),N=pc.set(.08,-.24,-.97).normalize();
      L.g.visible=true;L.set(p,palmQ(pd.crossVectors(F,N).normalize(),N,qa));L.pose('palm');
    }
    if(shield&&this.torch&&!this.long){
      this.L.position.x+=shield*.064;this.L.position.y+=shield*.119;
      this.L.rotation.z-=shield*.38;this.L.rotation.y-=shield*.28
    }
    this.guarding=guard;this.arms();return ev}
  // the left forearm across the chest, the right hand goes round it with the bandage
  sleeve(T){if(this.hlT)return;this.heal(null);this.shw=T;this.wrap.visible=false}
  heal(cb){if(this.hlT)return;this.shw=0;this.hlT=.001;this.hcb=cb;this.stow=1;const it=this.held.roll??=this.prop('roll');this.tg.add(it);it.visible=true;if(!this.wrap){const n=26,m=60,p=[],uv=[],ix=[],vc=[],d=this.hands[1].b[0],e=new V3(-.10,.0,0);const g=this.wrapG=new THREE.BufferGeometry();for(let i=0;i<=m;i++)for(let j=0;j<2;j++){const a=i/m*Math.PI*2*4.2,t=.082+i/m*.080+j*.036;p.push(a,t,.0530+.004*i/m+.0006*Math.sin(a*3));uv.push(i/m*6,j*.12);vc.push(140,138,128,255);if(i<m&&j===0){const k=i*2;ix.push(k,k+2,k+1,k+1,k+2,k+3)}}g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setAttribute('vc',new THREE.BufferAttribute(new Uint8Array(vc),4,true));g.setIndex(ix);g.userData.p=p;
      const F=FOREARM(),X=new V3(1,0,0).addScaledVector(F,-F.x).normalize(),Y=new V3().crossVectors(F,X),P=[],N=[];for(let i=0;i<p.length;i+=3){const c=Math.cos(p[i]),s=Math.sin(p[i]),r=p[i+2],t=p[i+1],q=new V3().addScaledVector(F,t).addScaledVector(X,c*r).addScaledVector(Y,s*r*.88);P.push(q.x,q.y,q.z);const k=new V3().addScaledVector(X,c).addScaledVector(Y,s);N.push(k.x,k.y,k.z)}g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));
      const mt=this.w.mat('linen','dyn',{sh:this.sh,near:true,occ:.12,env:this.w.envAny});mt.side=THREE.DoubleSide;this.wrap=new THREE.Mesh(g,mt);this.wrap.frustumCulled=false;this.hands[1].b[0].add(this.wrap)}this.wrap.visible=true;this.wrapG.setDrawRange(0,0)}
  healStep(dt){this.hlT+=dt;const t=this.hlT,sw=this.shw,k=sw?ss(0,.7,t)*(1-ss(sw-.6,sw,t)):ss(0,.45,t)*(1-ss(2.2,2.65,t)),w=cl((t-.5)/1.55,0,1),L=this.hands[1],R=this.hands[0],it=this.held.roll;L.g.visible=R.g.visible=true;
    // left: mirrored space, so x to the left is positive
    // Pavel turns the sleeve towards the monitor for a second look.
    const inspect=sw?ss(.65,2.1,t)*(1-ss(sw-1.6,sw-.45,t)):0;
    const p=pa.set(-.055+.004*Math.sin(t*9)-.023*inspect,-.115-.40*(1-k)+.053*inspect,-.37+.036*inspect),F=pb.set(-.93,.20-.12*inspect,-.10).normalize(),N=pc.set(-.05,-.55+.52*inspect,.84).normalize();L.set(p,palmQ(pd.crossVectors(F,N),N,qa));L.pose('box');if(sw){R.g.visible=false;it.visible=false;if(t>=sw){this.hlT=0;this.tg.remove(it);L.g.visible=false;if(!this.act&&!this.tk)this.stow=0;this.up=0}return}
    this.cam.updateMatrixWorld();L.g.updateWorldMatrix(true,true);const ci=tn.copy(this.cam.matrixWorld).invert(),B=L.b[0],A=FOREARM(),O=new V3().addScaledVector(A,.08+.05*w).applyMatrix4(B.matrixWorld).applyMatrix4(ci),E=new V3().addScaledVector(A,.18).applyMatrix4(B.matrixWorld).applyMatrix4(ci).sub(O).normalize(),U=new V3(0,1,0).addScaledVector(E,-E.y).normalize(),W=new V3().crossVectors(E,U),a=w*Math.PI*2*3.2+.9,rd=.092+.010*Math.sin(a*2),X=new V3().addScaledVector(U,Math.sin(a)*rd).addScaledVector(W,-Math.cos(a)*rd),n=X.clone().negate().normalize(),f=new V3().crossVectors(n,E).multiplyScalar(1);
    const Nn=n.clone().multiplyScalar(.8).add(new V3(-.35,0,-.1)).normalize(),Ff=new V3(-.55,.35,-.75).addScaledVector(Nn,-new V3(-.55,.35,-.75).dot(Nn)).normalize();const pr=O.clone().add(X).addScaledVector(Ff,-.062).addScaledVector(Nn,-.034);pr.y-=.40*(1-k);R.set(pr,palmQ(new V3().crossVectors(Ff,Nn),Nn,qb));R.pose('pin');it.position.copy(O).add(X);it.position.y-=.40*(1-k);it.quaternion.setFromUnitVectors(YA,E);it.visible=t<2.15;
    this.wrapG.setDrawRange(0,Math.floor(w*60)*6);if(t>=2.65){this.hlT=0;it.visible=false;this.tg.remove(it);L.g.visible=R.g.visible=false;if(!this.act&&!this.tk)this.stow=0;this.up=0;this.wrap.visible=false;const c=this.hcb;this.hcb=null;c?.()}}
  arms(){const c=this.cam;c.updateMatrixWorld();const R=this.aR??=new V3(),F=this.aF??=new V3(),S=this.aS??=new V3();R.setFromMatrixColumn(c.matrixWorld,0);R.y=0;R.normalize();F.set(R.z,0,-R.x);for(const[h,sx,on,k]of[[this.hands[0],1,this.hands[0].g.visible,1],[this.hands[1],-1,this.hands[1].g.visible,1],[this.hr,1,this.R.visible&&this.hr.g.visible,this.armK??.65],[this.hl,-1,this.L.visible&&this.hl.g.visible,this.armK??.65]])if(on){const a=c.rotation.x*(k<1?1:.45),u=-.27*Math.cos(a)+.05*Math.sin(-a),w=.27*Math.sin(a)-.05*Math.cos(a);S.setFromMatrixPosition(c.matrixWorld).addScaledVector(R,.18*sx).addScaledVector(F,w);S.y+=u;if(h===this.hands[1]&&this.long&&!this.tk&&!this.act&&!this.ts&&!this.hlT){S.addScaledVector(R,-.034);S.y-=.20}if(h===this.hands[1]){const o=this.hlT>0;h.pl=o?[.9,-.12,.55]:this.long&&!this.tk&&!this.act?(this.longPole??=[.15,-1,-.25]):null;if(o){S.addScaledVector(R,-.05).addScaledVector(F,.06);S.y-=.03}else if(h.pl&&this.item==='shotgun'){S.addScaledVector(R,.02);S.y-=.10}}if(h===this.hands[0]||h===this.hands[1]){const i=h===this.hands[0]?0:1;((this.sho??=[])[i]??=new V3()).copy(S).applyMatrix4(tm.copy(c.matrixWorld).invert())}if(h===this.hr){
        S.addScaledVector(R,.055);S.y-=.111;
        h.pl=this.swingPole??=[.82,-1,-.15];
        h.arm(S,R,F,sx,this.armK??1)
      }else{
        if(h===this.hands[1]&&!this.long&&!this.hlT&&!this.act&&!this.tk&&!this.ts){
          S.y-=.11;h.pl=this.bracePole??=[.70,-1,-.19]
        }
        if(h===this.hl){
          S.y-=.11;h.pl=this.torchPole??=[.45,-1,-.18];h.bendLimit=1.63
        }else h.bendLimit=h===this.hands[1]&&!this.tk&&!this.act&&!this.ts&&!this.hlT?(this.rl?1.72:1.57):1.2;
        h.arm(S,R,F,sx,h===this.hl?1:k)
      }}}
}
