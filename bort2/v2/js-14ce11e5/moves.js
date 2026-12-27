// Recorded movement (CMU motion capture) for the infected: sampling, blending, leg placement, gaze, and loose bodies for falls.
import * as THREE from 'three';
import{bytes,json}from'./world.js';
const Q=THREE.Quaternion,V=THREE.Vector3,cl=(x,a,b)=>x<a?a:x>b?b:x;
export const BN=['hips','spine','chest','neck','head','lSh','lEl','lWr','lHp','lKn','lAn','rSh','rEl','rWr','rHp','rKn','rAn'];
const SW=[0,1,2,3,4,11,12,13,14,15,16,5,6,7,8,9,10],ST=68;
export const Clips={C:null,D:null,
  async load(prog){if(this.C)return;const[j,b]=await Promise.all([json('data/moves.json'),bytes('data/moves.bin',prog)]);this.D=new Int16Array(b);this.C=j},
  // pose of clip n at time t (seconds of the recording) into q (17 quaternions) and r [side, forward speed, height]
  at(n,t,mir,q,r){const c=this.C[n],D=this.D,N=c.n;let f=t*c.fps;if(c.loop){f%=N;if(f<0)f+=N}else f=cl(f,0,N-1.001);const i=f|0,j=c.loop?(i+1)%N:Math.min(N-1,i+1),u=f-i,a=c.o+i*72,b=c.o+j*72;
    for(let k=0;k<17;k++){const s=(mir?SW[k]:k)*4;let x=D[a+s],y=D[a+s+1],z=D[a+s+2],w=D[a+s+3],X=D[b+s],Y=D[b+s+1],Z=D[b+s+2],W=D[b+s+3];const g=x*X+y*Y+z*Z+w*W<0?-u:u,h=1-u;x=x*h+X*g;y=y*h+Y*g;z=z*h+Z*g;w=w*h+W*g;const l=1/Math.sqrt(x*x+y*y+z*z+w*w),o=k*4;if(mir){q[o]=x*l;q[o+1]=-y*l;q[o+2]=-z*l;q[o+3]=w*l}else{q[o]=x*l;q[o+1]=y*l;q[o+2]=z*l;q[o+3]=w*l}}
    const s=c.fps/8000;r[0]=(D[a+ST]*(1-u)+D[b+ST]*u)*s*(mir?-1:1);r[1]=(D[a+ST+1]*(1-u)+D[b+ST+1]*u)*s;r[2]=(D[a+ST+2]*(1-u)+D[b+ST+2]*u)/8000;return c},
  dur(n){const c=this.C[n];return c.n/c.fps}};
// a += (b-a)*w per bone, m: weight of each bone or null
export function mix(a,b,w,m){for(let k=0;k<17;k++){const u=m?w*m[k]:w;if(u<=0)continue;const o=k*4,g=a[o]*b[o]+a[o+1]*b[o+1]+a[o+2]*b[o+2]+a[o+3]*b[o+3]<0?-u:u,h=1-u;let x=a[o]*h+b[o]*g,y=a[o+1]*h+b[o+1]*g,z=a[o+2]*h+b[o+2]*g,w_=a[o+3]*h+b[o+3]*g;const l=1/Math.sqrt(x*x+y*y+z*z+w_*w_);a[o]=x*l;a[o+1]=y*l;a[o+2]=z*l;a[o+3]=w_*l}}
//                hips spine chest neck head  lSh lEl lWr  lHp lKn lAn  rSh rEl rWr  rHp rKn rAn
export const MASK={up:[0,.75,1,.6,.35,1,1,1,0,0,0,1,1,1,0,0,0],arms:[0,.1,.25,0,0,1,1,1,0,0,0,1,1,1,0,0,0],lArm:[0,.1,.2,0,0,1,1,1,0,0,0,0,0,0,0,0,0],rArm:[0,.1,.2,0,0,0,0,0,0,0,0,1,1,1,0,0,0]};
const a1=new V(),a2=new V(),a3=new V(),a4=new V(),a5=new V(),q1=new Q(),q2=new Q(),q3=new Q(),qh=new Q(),qt=new Q(),qs=new Q(),qf=new Q();
const arc=(a,b,out)=>out.setFromUnitVectors(a,b);
const shin=new V(),kneeAxis=new V();
// two bones reach a foot that stands dy higher or lower than the recording had it
export function leg(b,s,dy,drop){const H=b[s+'Hp'],K=b[s+'Kn'],A=b[s+'An'],h=b.hips;qh.copy(h.quaternion);const O=a1.copy(H.position).applyQuaternion(qh);qt.copy(qh).multiply(H.quaternion);const k=a2.copy(K.position).applyQuaternion(qt).add(O);qs.copy(qt).multiply(K.quaternion);const f=a3.copy(A.position).applyQuaternion(qs).add(k);qf.copy(qs).multiply(A.quaternion);
  const T=a4.copy(f);T.y+=dy-drop;const la=K.position.length(),lb=A.position.length(),d=cl(T.distanceTo(O),.18,(la+lb)*.9985),u=a5.copy(O).sub(k).normalize(),w=shin.copy(f).sub(k).normalize(),t0=Math.acos(cl(u.dot(w),-1,1)),t1=Math.acos(cl((la*la+lb*lb-d*d)/(2*la*lb),-1,1));
  const ax=kneeAxis.crossVectors(u,w);if(ax.lengthSq()<1e-6)ax.set(-1,0,0).applyQuaternion(qt);ax.normalize();q1.setFromAxisAngle(ax,t1-t0);qs.premultiply(q1);f.sub(k).applyQuaternion(q1).add(k);arc(shin.copy(f).sub(O).normalize(),T.sub(O).normalize(),q2);qt.premultiply(q2);qs.premultiply(q2);
  H.quaternion.copy(q3.copy(qh).invert().multiply(qt));K.quaternion.copy(q3.copy(qt).invert().multiply(qs));A.quaternion.copy(q3.copy(qs).invert().multiply(qf))}
// ankle in the space of the body
export function ankle(b,s,out){qh.copy(b.hips.quaternion);out.copy(b[s+'An'].position).applyQuaternion(b[s+'Kn'].quaternion).add(b[s+'Kn'].position).applyQuaternion(b[s+'Hp'].quaternion).add(b[s+'Hp'].position).applyQuaternion(qh).add(b.hips.position);return out}
// turn neck and head towards dir (unit vector in body space) by weight w, no further than lim
const FW=new V(0,0,1);
export function gaze(b,dir,w,lim){const p=qh.copy(b.hips.quaternion).multiply(b.spine.quaternion).multiply(b.chest.quaternion);for(const[o,k]of[[b.neck,.45],[b.head,.9]]){qt.copy(p).multiply(o.quaternion);const f=a1.copy(FW).applyQuaternion(o===b.neck?qs.copy(qt).multiply(b.head.quaternion):qt),an=Math.min(lim,f.angleTo(dir));if(an>.01){const ax=a2.copy(f).cross(dir);if(ax.lengthSq()>1e-8){q1.setFromAxisAngle(ax.normalize(),an*k*w);qt.premultiply(q1);o.quaternion.copy(q2.copy(p).invert().multiply(qt))}}p.copy(qt)}}

// swing a whole arm so that the hand goes for a point (body space)
export function grasp(b,s,T,w){const p=qh.copy(b.hips.quaternion);const O=a1.copy(b.spine.position).applyQuaternion(p).add(b.hips.position);p.multiply(b.spine.quaternion);O.add(a2.copy(b.chest.position).applyQuaternion(p));p.multiply(b.chest.quaternion);const S=b[s+'Sh'],E=b[s+'El'],W=b[s+'Wr'];O.add(a2.copy(S.position).applyQuaternion(p));qt.copy(p).multiply(S.quaternion);qs.copy(qt).multiply(E.quaternion);const h=a3.copy(W.position).applyQuaternion(qs).add(a4.copy(E.position).applyQuaternion(qt)).normalize(),d=a5.copy(T).sub(O).normalize(),an=h.angleTo(d);if(an<.01)return;const ax=a2.copy(h).cross(d);if(ax.lengthSq()<1e-8)return;q1.setFromAxisAngle(ax.normalize(),Math.min(an,1.9)*w);qt.premultiply(q1);S.quaternion.copy(q2.copy(p).invert().multiply(qt))}

// ---------- a loose body: 16 points, sticks between them, floor, steps and walls
//          0 H  1 C  2 N  3 HD  4 LS 5 LE 6 LW  7 LH 8 LK 9 LA  10 RS 11 RE 12 RW  13 RH 14 RK 15 RA
const JB=['hips','chest','neck','head','lSh','lEl','lWr','lHp','lKn','lAn','rSh','rEl','rWr','rHp','rKn','rAn'],RD=[.115,.125,.10,.095,.09,.05,.045,.10,.065,.085,.09,.05,.045,.10,.065,.085],IM=[.6,.6,.8,1.1,.9,1.5,2,.8,1.2,1.6,.9,1.5,2,.8,1.2,1.6];
// Detached extremities no longer prop up the body or catch on stairs.
const contacts=Array.from({length:32},(_,mask)=>
  JB.map((_,i)=>i).filter(i=>!(({3:1,6:2,12:4,9:8,15:16})[i]&mask)));
const RIG=[[0,7],[0,13],[7,13],[0,1],[1,7],[1,13],[1,2],[1,4],[1,10],[2,4],[2,10],[4,10],[2,3],[4,5],[5,6],[10,11],[11,12],[7,8],[8,9],[13,14],[14,15]];
const SOFT=[[4,7,.86,1.05],[10,13,.86,1.05],[4,13,.86,1.06],[10,7,.86,1.06],[0,2,.86,1.02],[3,1,.80,1.02],[3,4,.74,1.22],[3,10,.74,1.22],[4,6,.30,.995],[10,12,.30,.995],[7,9,.36,.997],[13,15,.36,.997],[8,2,.52,1.5],[14,2,.52,1.5],[8,14,.55,3.2],[9,15,.5,4.5],[5,0,.55,1.9],[11,0,.55,1.9]];
const HOLD=[[7,9],[13,15],[0,3],[4,6],[10,12],[8,14],[1,8],[1,14],[5,1],[11,1]];
const T=new Float64Array(48),nv=new V(),X=new V(),Y=new V(),Zz=new V(),M=new THREE.Matrix4(),M2=new THREE.Matrix4();
const frame=(x,u,out)=>{X.copy(x).normalize();Y.copy(u).addScaledVector(X,-u.dot(X)).normalize();Zz.crossVectors(X,Y);return out.makeBasis(X,Y,Zz)};
const clamp1=(x,a,b)=>x<a?a:x>b?b:x;
export class Rag{
  // where the joints are now, in the world
  static read(z,out){z.m.updateMatrixWorld(true);for(let i=0;i<16;i++){const e=z.b[JB[i]].matrixWorld.elements;out[i*3]=e[12];out[i*3+1]=e[13];out[i*3+2]=e[14]}const e=z.b.head.matrixWorld.elements,s=.155;out[9]=e[12]+e[4]*s;out[10]=e[13]+e[5]*s;out[11]=e[14]+e[6]*s;return out}
  constructor(z,w,vel,dt){this.z=z;this.w=w;this.p=Rag.read(z,new Float64Array(48));this.o=new Float64Array(48);this.h=1/120;for(let i=0;i<48;i++)this.o[i]=this.p[i]-(vel?vel[i]:0)*this.h;const g=z.grow,R=this.rest(z);this.rig=RIG.map(([a,b])=>[a,b,R[a].distanceTo(R[b])*g]);this.soft=SOFT.map(([a,b,k,l])=>[a,b,R[a].distanceTo(R[b])*g*k,R[a].distanceTo(R[b])*g*l]);this.hold=HOLD.map(([a,b])=>[a,b,this.d(a,b)]);this.t=0;this.acc=0;this.still=0;this.tone=.35;this.E=1e9;this.legs=.30;this.thud=false;
    this.rx=R[7].clone().sub(R[13]);this.ru=R[1].clone().sub(R[0]);this.rs=R[4].clone().sub(R[10]);this.rn=R[2].clone().sub(R[1]);this.rf=[4,5,7,8,10,11,13,14].reduce((o,i)=>(o[i]=R[i+1].clone().sub(R[i]).normalize(),o),{});this.rh=new V(0,1,0);this.F1=frame(this.rx,this.ru,new THREE.Matrix4()).transpose().clone();this.F2=frame(this.rs,this.rn,new THREE.Matrix4()).transpose().clone()}
  rest(z){const P=z.rp??=(()=>{const o={},W=n=>{let v=new V(),b=z.b[n];while(b&&b.isBone){v.add(b.position);b=b.parent}return v};const hy=z.b.hips.position.clone();z.b.hips.position.copy(z.hp0);JB.forEach((n,i)=>o[i]=W(n));o[3].y+=.155;z.b.hips.position.copy(hy);return o})();return P}
  d(a,b){const p=this.p;return Math.hypot(p[a*3]-p[b*3],p[a*3+1]-p[b*3+1],p[a*3+2]-p[b*3+2])}
  // the floor under a joint: between two flights of stairs the nearest step can be the one overhead, that one does not count
  floor(w,x,y,z,by){let g=w.groundY(x,z,clamp1(y,by-.6,by+.55));if(g>y+.4){const l=w.groundY(x,z,y-1.4);if(l<g)g=l}return g}
  // push point i with speed v (m/s)
  hit(i,x,y,z){this.E=1e9;const o=this.o,h=this.h;o[i*3]-=x*h;o[i*3+1]-=y*h;o[i*3+2]-=z*h;this.still=0;this.sleep=false}
  pull(a,b,len,k){const p=this.p,i=a*3,j=b*3,x=p[j]-p[i],y=p[j+1]-p[i+1],z=p[j+2]-p[i+2],d=Math.sqrt(x*x+y*y+z*z)||1e-6,wa=IM[a],wb=IM[b],f=(d-len)/d*k/(wa+wb);p[i]+=x*f*wa;p[i+1]+=y*f*wa;p[i+2]+=z*f*wa;p[j]-=x*f*wb;p[j+1]-=y*f*wb;p[j+2]-=z*f*wb}
  step(dt){if(this.sleep)return false;this.acc=Math.min(.05,this.acc+dt);const h=this.h,p=this.p,o=this.o,w=this.w,by=this.z.y,active=contacts[this.z.missing||0];let mv=0;
    while(this.acc>=h){this.acc-=h;this.t+=h;const kt=Math.max(0,1-this.t/this.tone),kl=Math.max(0,1-this.t/this.legs),damp=this.t>2.2?.985:.9965;
      for(let i=0;i<48;i++){const v=(p[i]-o[i])*damp;o[i]=p[i];p[i]+=v+(i%3===1?-9.8*h*h:0)}
      for(let n=0;n<7;n++){
        for(let c=0;c<this.hold.length;c++){const q=this.hold[c],k=(c<2||c===5?kl*.55:kt*.35);if(k>0)this.pull(q[0],q[1],q[2],k)}
        for(const q of this.soft){const d=this.d(q[0],q[1]);if(d<q[2])this.pull(q[0],q[1],q[2],.5);else if(d>q[3])this.pull(q[0],q[1],q[3],.6)}
        this.knees();for(const q of this.rig)this.pull(q[0],q[1],q[2],1);
        for(let r=0;r<active.length;r++){const i=active[r],j=i*3,g=this.floor(w,p[j],p[j+1],p[j+2],by)+RD[i];if(p[j+1]<g){if(n===0&&!this.thud&&(i<4||i===7||i===13)&&o[j+1]-p[j+1]>.011){this.thud=true}p[j+1]=g;const f=.42;o[j]+=(p[j]-o[j])*f;o[j+2]+=(p[j+2]-o[j+2])*f;if(n===6)o[j+1]=p[j+1]-(p[j+1]-o[j+1])*.2}}
      }
      for(let r=0;r<active.length;r++){const i=active[r],j=i*3;nv.set(p[j],0,p[j+2]);w.push(nv,RD[i],Math.max(by,p[j+1]-1.2>by?p[j+1]-1.2:by));if(nv.x!==p[j]||nv.z!==p[j+2]){p[j]=nv.x;p[j+2]=nv.z;o[j]+=(p[j]-o[j])*.5;o[j+2]+=(p[j+2]-o[j+2])*.5}}
      // stiff joints and no energy out of nothing: a body only ever loses speed
      for(const[a,b]of this.rig){const i=a*3,j=b*3;for(let k=0;k<3;k++){const va=p[i+k]-o[i+k],vb=p[j+k]-o[j+k],d=(vb-va)*.035;o[i+k]-=d;o[j+k]+=d}}
      let ek=0,ep=0;for(let i=0;i<16;i++){const j=i*3,m=1/IM[i],x=(p[j]-o[j])/h,y=(p[j+1]-o[j+1])/h,z=(p[j+2]-o[j+2])/h;ek+=.5*m*(x*x+y*y+z*z);ep+=m*9.8*p[j+1]}
      if(ek+ep>this.E&&ek>1e-6){const k=1-Math.sqrt(Math.max(0,this.E-ep)/ek);for(let i=0;i<48;i++)o[i]+=(p[i]-o[i])*k;ek=Math.max(0,this.E-ep)}this.E=ek+ep}
    for(let i=0;i<48;i++)mv=Math.max(mv,Math.abs(p[i]-o[i])/h);if(mv<.09){if((this.still+=dt)>.35)this.sleep=true}else this.still=0;if(this.t>7)this.sleep=true;return true}
  // knees fold forwards, elbows fold back
  knees(){const p=this.p;X.set(p[21]-p[39],p[22]-p[40],p[23]-p[41]);Y.set(p[3]-p[0],p[4]-p[1],p[5]-p[2]);Zz.crossVectors(X,Y).normalize();for(const[a,b,c]of[[7,8,9],[13,14,15]]){const i=a*3,j=b*3,k=c*3,m=(p[j]-(p[i]+p[k])*.5)*Zz.x+(p[j+1]-(p[i+1]+p[k+1])*.5)*Zz.y+(p[j+2]-(p[i+2]+p[k+2])*.5)*Zz.z;if(m<.012){const f=(.012-m)*.5;for(let q=0;q<3;q++){const u=q===0?Zz.x:q===1?Zz.y:Zz.z;p[j+q]+=u*f;p[i+q]-=u*f*.5;p[k+q]-=u*f*.5}}}
    X.set(p[12]-p[30],p[13]-p[31],p[14]-p[32]);Y.set(p[6]-p[3],p[7]-p[4],p[8]-p[5]);Zz.crossVectors(X,Y).normalize();for(const[a,b,c]of[[4,5,6],[10,11,12]]){const i=a*3,j=b*3,k=c*3,m=(p[j]-(p[i]+p[k])*.5)*Zz.x+(p[j+1]-(p[i+1]+p[k+1])*.5)*Zz.y+(p[j+2]-(p[i+2]+p[k+2])*.5)*Zz.z;if(m>.03){const f=(m-.03)*.35;for(let q=0;q<3;q++){const u=q===0?Zz.x:q===1?Zz.y:Zz.z;p[j+q]-=u*f;p[i+q]+=u*f*.4;p[k+q]+=u*f*.6}}}}
  // points -> bones; k blends from the pose the body died in
  write(from,k){const z=this.z,b=z.b,p=this.p,g=z.grow,P=(i,o)=>o.set(p[i*3],p[i*3+1],p[i*3+2]),m=z.m;q3.setFromEuler(m.rotation).invert();const D=(i,j,o)=>{P(j,o);o.x-=p[i*3];o.y-=p[i*3+1];o.z-=p[i*3+2];return o.applyQuaternion(q3)};
    P(0,a1).sub(m.position).applyQuaternion(q3).divideScalar(g);b.hips.position.copy(a1);
    const G=this.G??={h:new Q(),s:new Q(),c:new Q(),n:new Q(),d:new Q(),u:new Q(),l:new Q()};
    frame(D(13,7,a2),D(0,1,a3),M);G.h.setFromRotationMatrix(M2.multiplyMatrices(M,this.F1));frame(D(10,4,a2),D(1,2,a3),M);G.c.setFromRotationMatrix(M2.multiplyMatrices(M,this.F2));G.s.copy(G.h).slerp(G.c,.5);
    D(2,3,a4).normalize();a5.copy(this.rh).applyQuaternion(G.c);G.d.setFromUnitVectors(a5,a4).multiply(G.c);G.n.copy(G.c).slerp(G.d,.45);
    const set=(n,i,par,glob)=>{q1.copy(par).invert().multiply(glob);b[n].quaternion.copy(from[i]).slerp(q1,k)};
    set('hips',0,q2.identity(),G.h);set('spine',1,G.h,G.s);set('chest',2,G.s,G.c);set('neck',3,G.c,G.n);set('head',4,G.n,G.d);
    const limb=(s,par,i,A,B)=>{D(A,A+1,a4).normalize();a5.copy(this.rf[A]).applyQuaternion(par);G.u.setFromUnitVectors(a5,a4).multiply(par);set(s[0],i,par,G.u);D(B,B+1,a4).normalize();a5.copy(this.rf[B]).applyQuaternion(G.u);G.l.setFromUnitVectors(a5,a4).multiply(G.u);set(s[1],i+1,G.u,G.l)};
    limb(['lSh','lEl'],G.c,5,4,5);limb(['rSh','rEl'],G.c,11,10,11);limb(['lHp','lKn'],G.h,8,7,8);limb(['rHp','rKn'],G.h,14,13,14);
    // feet hang and roll to the floor
    for(const[n,i]of[['lAn',10],['rAn',16]]){q1.setFromAxisAngle(X.set(1,0,0),.55);b[n].quaternion.copy(from[i]).slerp(q1,k)}for(const[n,i]of[['lWr',7],['rWr',13]]){q1.identity();b[n].quaternion.copy(from[i]).slerp(q1,k*.7)}}
}
