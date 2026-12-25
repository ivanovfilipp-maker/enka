// First-person hands: crowbar, pistol, torch.
import * as THREE from 'three';
import{Hand,loadHand,palmQ,FLAT}from'./hand.js';
const V3=THREE.Vector3,Qt=THREE.Quaternion,M4=THREE.Matrix4,E3=THREE.Euler,tm=new M4(),tn=new M4(),tv=new V3(),tw=new V3(),tq=new Qt(),ONE=new V3(1,1,1),MIR=new M4().makeScale(-1,1,1);
const tp=new M4(),pa=new V3(),pb=new V3(),pc=new V3(),pd=new V3(),qa=new Qt(),qb=new Qt(),qc=new Qt(),qd=new Qt(),ip_=new V3(),iq_=new Qt(),eu=new E3(),XA=new V3(1,0,0),YA=new V3(0,1,0);
export const grM=g=>new M4().compose(new V3(...g[0]),palmQ(new V3(...g[1]),new V3(...g[2]),new Qt()),ONE);
// what the fingers close on. s: capsules and boxes, ax: free to roll round this axis, sw: may be turned on the spot, flo: lies on a surface, alt: other ways to hold it, kg: weight
const SHAPE={
  torch:{s:[{c:[0,0,-.07,0,0,.05,.0145]},{c:[0,0,.066,0,0,.09,.0210]}],ax:[0,0,1],sw:.9,flo:1,kg:.3},
  water:{s:[{c:[0,.035,0,0,.13,0,.0355]}],ax:[0,1,0],kg:.5},bottleG:{s:[{c:[0,.04,0,0,.145,0,.0368]}],ax:[0,1,0],kg:.5},
  radio:{s:[{b:[-.029,0,-.018,.029,.115,.0185]}],sw:1.2,kg:.4,alt:[[[.047,.055,.002],[0,1,0],[-1,0,.05]]]},crowbar:{s:[{c:[0,-.16,0,0,.31,0,.0105]}],ax:[0,1,0],kg:1},
  ammo:{s:[{b:[-.0355,0,-.0255,.0355,.03,.0255]}],sw:1.5,flo:1,kg:.3},bandage:{s:[{b:[-.045,0,-.03,.045,.022,.03]}],sw:1.5,flo:1},
  petal:{s:[{b:[-.026,-.001,-.03,.026,.010,.03]}],sw:3.1,flo:1},medkit:{s:[{c:[-.05,.232,0,.05,.232,0,.009]}],kg:1.2,alt:[[[0,.254,0],[1,0,0],[0,-1,.1]]]},pistol:{sw:1.5,flo:1,kg:.6}};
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
  // reach for a thing in the world: the hand takes the shape of the thing on the way, lands on it, the fingers close one after another,
  // from then on the thing is fixed in the hand. o: n prop, src world object, left, pose, grip [p,S,N] in the item's frame, hold {p,r}, to 'pocket'|'equip'|'hold'|'drink', on, done
  take(o){if(this.tk)this.endTake();const L=!!o.left,h=this.hands[L?1:0];let it=null;if(o.make)it=o.make();else if(o.n)it=this.held[o.n]??=o.n==='pistol'?(()=>{const g=new THREE.Group();for(const p of['pistol','slide','mag'])g.add(this.prop(p));return g})():this.prop(o.n);if(it){it.visible=false;it.scale.setScalar(1);this.tg.add(it)}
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
      if(k.to==='equip'){const G=k.L?this.hl:this.hr;G.m.updateWorldMatrix(true,false);tm.multiplyMatrices(ci,G.m.matrixWorld);if(k.L)tm.premultiply(MIR);mixM(A,tm,ss(0,1,u),ss(0,1,u),tn);put(tn,this.iOf(tn,k.gH,k.L,tm));const e=FLAT(this.item==='pistol'&&!k.L?'pis':k.L?'tor':'bar'),q=ss(0,1,u);for(let i=0;i<f.length;i++)f[i]=k.fH[i]+(e[i]-k.fH[i])*q;h.pose(f)}
      else{this.hang(tm,{x:.17,y:-.60,z:-.10});const q=u*u*(1.6-.6*u);mixM(A,tm,q,ss(.1,1,u),tn);put(tn,this.iOf(tn,k.gH,k.L,tm))}
      if(k.t>=T[4]){const f=k.done;this.endTake();f?.()}}
    if(k.torch&&this.tk)k.torch(k)}
  // throw what the right hand holds
  toss(cb){if(this.ts)return;const it=this.held.toss??=this.prop('bottleG');this.tg.add(it);this.ts={t:0,it,cb};this.stow=1;this.hands[0].pose('jar')}
  tossStep(dt){const s=this.ts,h=this.hands[0];s.t+=dt;const u=Math.min(1,s.t/.66),k=key([[0,.24,-.50,-.22, .0,.8,-.6, -.6,-.4,-.6],[.32,.27,.00,-.24, .10,1,.35, -.45,.2,-.9],[.52,.12,.05,-.52, -.05,.55,-.85, -.25,-.75,-.55],[.70,-.03,-.17,-.52, -.30,-.45,-.85, -.10,-.85,.40],[1,-.02,-.55,-.34, -.2,-.6,-.7, 0,-.8,.6]],u);
    // finger direction and palm normal give the hand, the bottle sits in it
    const F=tv.set(k[3],k[4],k[5]).normalize(),N=tw.set(k[6],k[7],k[8]).normalize(),S=new V3().crossVectors(F,N),q=palmQ(S,N,tq),p=new V3(k[0],k[1],k[2]);h.g.visible=true;h.set(p,q);
    const gi=this.bg??=new M4().compose(new V3(.056,.10,.010),palmQ(new V3(0,1,0),new V3(-1,0,.1)),ONE).invert();tm.compose(p,q,ONE).multiply(gi).decompose(s.it.position,s.it.quaternion,tw);s.it.visible=!!s.cb;if(s.cb&&u>.52){const f=s.cb;s.cb=null;s.it.visible=false;f();h.pose('open')}if(u>=1){h.g.visible=false;this.tg.remove(s.it);this.ts=null;this.stow=0}}
  // open palm on a door, following it while it goes. f(): {p,F,N}
  touch(f,o={}){if(this.act||this.tk)return;const L=!this.torch&&this.item,k=[{a:.27,b:.27+(o.hold??.45),f,pose:o.pose||'palm',off:o.off}];this.plant({T:.27+(o.hold??.45)+.32,[L?'L':'R']:k})}
  // both hands on the crowbar: drive it behind the end of a board, lean back, let go a little, drive it deeper, tear it off
  // o: tip (world, behind the board), r right, b towards the player, v variant, on(event), lift(metres), done
  pry(o){if(this.act||this.tk)return false;const it=this.held.crowbar??=this.prop('crowbar');it.scale.setScalar(1);this.tg.add(it);const s=SHAPE.crowbar.s,G=(y)=>grM([[.024,y,.005],[0,1,0],[-1,0,-.05]]),a=this.act={...o,t:0,n:0,it,g0:grM([[-.024,.003,-.005],[0,1,0],[1,0,.05]]),gR:G(.215),gL:G(.075),f:[...FLAT('bar')]};a.fR=Hand.fit(s,a.gR,'bar');a.fL=Hand.fit(s,a.gL,'bar');this.clip=1;return true}
  // hands that hold on to places in the world: a ledge, a rung, a door. Each hand has a list of holds {a,b,p,F,N,pose} or {a,b,f()} with times from the start
  plant(o){if(this.act){this.endAct()}this.act={...o,t:0,fg:[[...FLAT('rest')],[...FLAT('rest')]]};if(this.item&&o.R)this.stow=1;if(o.L)this.clip=1}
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
  // the left hand brings a fresh magazine from the belt, drives it home and, if the slide is locked back, lets it go
  reloadHand(){const u=this.rl,h=this.hands[1],T=this.fastRl?1.0:1.7,AX=[0,-.945,-.330];this.clip=u<.93?1:0;this.cam.updateMatrixWorld();this.R.updateWorldMatrix(true,true);const ci=tn.copy(this.cam.matrixWorld).invert(),I=this.rI??=new M4();I.multiplyMatrices(ci,this.pis.matrixWorld);
    // old magazine drops by its own weight, the new one comes up the same way
    const f=Math.max(0,(u-.17)*T),dr=4.4*f*f,nw=u>.40,ins=nw?.115*(1-ss(.52,.585,u))+.02*(1-ss(.585,.605,u))*0:0,M=this.mag;M.visible=nw?u>.40:dr<.7;const d=nw?ins:dr;M.position.set(0,AX[1]*d,AX[2]*d);
    // palm under the base plate, fingers up the front
    const GM=this.gmM??=grM([[-.030,-.128,-.066],[-.42,.10,.90],[.10,.985,-.05]]),GS=this.gmS??=grM([[-.026,.050,-.078],[.77,-.045,-.60],[.10,-.97,.20]]);this.fmM??=Hand.fit([{b:[-.0105,-.1185,-.069,.0105,-.03,-.034]}],GM,'jar',{miss:'close'});this.fmS??=Hand.fit([{b:[-.0118,-.005,-.074,.0118,.0215,-.02]}],GS,'box');
    const H=this.rH??=new M4(),J=this.rJ??=new M4(),P=new V3(),Q=new Qt(),hang=(o)=>{this.hang(tm,o).decompose(P,Q,tv)};const set=(p,q)=>{h.m.position.copy(p);h.m.quaternion.copy(q)};let F=this.fing2??=[...FLAT('rest')];const fm=(a,b,k)=>{for(let i=0;i<F.length;i++)F[i]=a[i]+(b[i]-a[i])*k;h.pose(F)};
    const mg=()=>{J.copy(I).multiply(tm.makeTranslation(0,AX[1]*ins,AX[2]*ins));this.hOf(J,GM,true,H).decompose(pa,qa,tv)};
    h.g.visible=u>.30&&u<.995;if(u<.30)return;
    if(u<.52){// up from the belt with the magazine in the hand
      mg();hang({x:.16,y:-.50,z:-.20});const k=ss(.30,.50,u);set(P.lerp(pa,k),Q.slerp(qa,ss(.1,.95,k)));fm(this.fmM,this.fmM,0);if(k<.97){h.m.updateMatrix();const inv=this.iOf(tm.compose(h.m.position,h.m.quaternion,ONE).clone(),GM,true,J);J.premultiply(tm.copy(I).invert()).decompose(M.position,M.quaternion,tv);M.visible=true}else M.quaternion.identity()}
    else if(u<.70){M.quaternion.identity();mg();const sl=.012*Math.sin(Math.PI*cl((u-.585)/.05,0,1));pa.y-=sl;set(pa,qa);fm(this.fmM,FLAT('palm'),ss(.56,.60,u))}
    else if(this.rk){const pull=.034*ss(.77,.84,u)*(1-ss(.84,.86,u)*0);mg();const a0=pa.clone(),q0=qa.clone();J.copy(I).multiply(tm.makeTranslation(0,0,-pull));this.hOf(J,GS,true,H).decompose(pb,qb,tv);if(u<.86){const k=ss(.70,.77,u);a0.lerp(pb,k);a0.y-=.05*Math.sin(Math.PI*k);a0.x-=.0;set(a0,q0.slerp(qb,k));fm(FLAT('palm'),this.fmS,k)}else{hang({x:.17,y:-.55});const k=ss(.87,.99,u);set(pb.lerp(P,k),qb.slerp(Q,k));fm(this.fmS,FLAT('rest'),k)}}
    else{mg();hang({x:.17,y:-.55});const k=ss(.70,.92,u);set(pa.lerp(P,k),qa.slerp(Q,k));fm(FLAT('palm'),FLAT('rest'),k)}}
  swing(){if(this.sw)return false;this.sw=.001;this.hitDone=false;this.alt=!this.alt;return true}
  // a blow: where the fist goes and where the bar points; the fist itself stays in line with the forearm
  swingPose(u){const K=this.alt?[[0,.24,-.12,-.36,.20,.90,.38],[.24,.30,.03,-.27,.46,.76,.46],[.37,.15,.01,-.49,-.20,.76,-.62],[.44,.03,-.05,-.55,-.72,.44,-.54],[.56,-.12,-.15,-.47,-.95,-.12,-.30],[.74,-.02,-.24,-.42,-.80,.30,-.52],[1,.12,-.22,-.42,-.30,.80,-.50]]:[[0,.10,-.14,-.38,-.30,.90,.30],[.24,-.10,.0,-.34,-.76,.60,.26],[.37,.02,.0,-.50,-.34,.76,-.56],[.44,.13,-.04,-.55,.34,.62,-.71],[.56,.28,-.10,-.45,.88,.26,-.40],[.74,.24,-.20,-.40,.60,.60,-.52],[1,.18,-.20,-.42,.20,.85,-.48]];
    const k=key(K,u),w=ss(0,.17,u)*(1-ss(.72,1,u)),p=pa.set(k[0],k[1],k[2]),d=pb.set(k[3],k[4],k[5]).normalize(),f=pc.set(k[0]-.27,k[1]+.46,k[2]+.05).normalize();f.addScaledVector(d,-f.dot(d)).normalize();const N=pd.crossVectors(d,f);tm.compose(p,palmQ(d.clone(),N.clone(),qa),ONE);
    // the whole right-hand group follows the fist
    const g=this.hr.m;g.updateMatrix();const loc=tn.makeRotationY(Math.PI).multiply(g.matrix).invert();tm.multiply(loc).decompose(pa,qa,tv);this.R.position.lerp(pa,w);qb.copy(this.R.quaternion).slerp(qa,w);this.R.quaternion.copy(qb)}
  kick(){const a=this.ads>.5?.7:1;this.kz.v+=1.9*a;this.kp.v+=2.5*a;this.kr.v+=(Math.random()-.5)*3*a;this.sl=1}
  update(dt,o){this.t+=dt;const t=this.t;let ev=0;this.up=Math.min(1,this.up+dt*2.6);this.lup+=((this.torch&&!this.clip?1:0)-this.lup)*(1-Math.exp(-dt*7));this.ads+=((o.ads&&this.item==='pistol'&&!this.rl?1:0)-this.ads)*(1-Math.exp(-dt*12));
    const A=ss(0,1,this.ads),h=1-A,run=this.run=(this.run||0)+((o.sprint?1:0)-(this.run||0))*(1-Math.exp(-dt*8));this.bob+=dt*o.step;const b=this.bob,am=o.v*(h*.85+.12),nar=cl((1.35-o.asp)/.85,0,1);
    const lx=this.lx.step(dt,cl(o.vx,-3,3)),ly=this.ly.step(dt,cl(o.vy,-3,3)),kz=this.kz.step(dt),kp=this.kp.step(dt),kr=this.kr.step(dt),sl_=this.sto=(this.sto||0)+((this.stow||0)-(this.sto||0))*(1-Math.exp(-dt*13)),low=Math.max(1-ss(0,1,this.up),sl_);this.nar=nar;
    let x,y,z,rx,ry,rz;
    if(this.item==='pistol'){x=(.115-nar*.045)*h;y=-.135*h-.0245*A;z=-.40*h-.37*A;rx=0;ry=.05*h;rz=-.04*h;x+=run*-.02;y+=run*-.06;rx-=run*.45;
      if(this.rl){this.rl+=dt/(this.fastRl?1.0:1.7);const u=this.rl,k=ss(0,.15,u)*(1-ss(.82,1,u));rz+=k*-.5;rx+=k*.45;y+=k*.05;x-=k*.03;const s=u>.18?u>.60?u>.8?3:2:1:0;if(s!==this.st){this.st=s;ev=s}if(s===2&&this.lj!==1){this.lj=1;this.kp.v+=1.6;this.kz.v-=.9}if(u<.2){this.lj=0;this.rk=this.empty}if(u>=1){this.rl=0;ev=4;this.mag.position.set(0,0,0);this.mag.visible=true;this.clip=0;this.hands[1].g.visible=false}}}
    else{x=.19-nar*.075;y=-.17;z=-.43;rx=-.25;ry=.12;rz=.10;y+=run*-.05;rx+=run*-.25;
      if(this.sw){this.sw+=dt/.62;const u=this.sw;if(u>.40&&!this.hitDone){this.hitDone=true;ev=10}if(u>=1)this.sw=0}}
    x+=Math.sin(b)*.010*am+Math.sin(t*.9)*.002*h;y+=-Math.abs(Math.cos(b))*.012*am+Math.sin(t*1.7)*.0024*(h+.1)-low*.28;z+=kz*.42;
    this.R.position.set(x+lx*-.004,y+ly*.003,z);this.R.rotation.set(rx+kp*.10*(h*.5+.5)+ly*.012*h-low*.5,ry+lx*.016*h,rz+kr*.05-lx*.02*h,'YXZ');
    if(this.sw&&this.item==='bar')this.swingPose(this.sw);
    this.sl=Math.max(0,this.sl-dt*13);let e=this.empty&&!this.rl?1:Math.sin(Math.min(1,this.sl)*Math.PI*.5);if(this.rl&&this.rk){const u=this.rl;e=u<.86?1+.12*ss(.76,.84,u):1-ss(.86,.885,u)}this.slide.position.z=-.030*e;
    const pu=0;const l=ss(0,1,this.lup);this.L.visible=l>.02;this.L.position.set(-.195+nar*.06+Math.sin(b+.6)*.008*am+lx*-.003-A*.03,-.137+pu*.05-(1-l)*.34+Math.abs(Math.sin(b))*.008*am+Math.sin(t*1.3+1)*.002-A*.03,-.45-pu*.20);this.L.rotation.set(-.02+ly*.012-pu*.25,-.07+lx*.014,.05-lx*.02,'YXZ');
    this.R.visible=!!this.item&&sl_<.955&&!this.act?.tip;this.hr.g.visible=this.ghost!==1;if(this.item){(this.item==='bar'?this.bar:this.pis).visible=this.ghost!==1}this.hl.g.visible=this.tor.visible=this.ghost!==2;if(this.tk)this.takeStep(dt);if(this.ts)this.tossStep(dt);if(this.act)this.actStep(dt);if(this.rl)this.reloadHand();this.arms();return ev}
  arms(){const c=this.cam;c.updateMatrixWorld();const R=this.aR??=new V3(),F=this.aF??=new V3(),S=this.aS??=new V3();R.setFromMatrixColumn(c.matrixWorld,0);R.y=0;R.normalize();F.set(R.z,0,-R.x);for(const[h,sx,on,k]of[[this.hands[0],1,this.hands[0].g.visible,1],[this.hands[1],-1,this.hands[1].g.visible,1],[this.hr,1,this.R.visible&&this.hr.g.visible,this.armK??.65],[this.hl,-1,this.L.visible&&this.hl.g.visible,this.armK??.65]])if(on){const a=c.rotation.x*(k<1?1:.45),u=-.27*Math.cos(a)+.05*Math.sin(-a),w=.27*Math.sin(a)-.05*Math.cos(a);S.setFromMatrixPosition(c.matrixWorld).addScaledVector(R,.18*sx).addScaledVector(F,w);S.y+=u;if(h===this.hands[0]||h===this.hands[1]){const i=h===this.hands[0]?0:1;((this.sho??=[])[i]??=new V3()).copy(S).applyMatrix4(tm.copy(c.matrixWorld).invert())}if(k<1)h.pose(h.cur);h.arm(S,R,F,sx,k)}}
}
