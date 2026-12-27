// One rigged hand (MakeHuman, 17 bones). Palm frame: X thumb side, Y fingers, Z out of the palm. Left hand = mirrored right.
import * as THREE from 'three';
import{bytes,json,tex,patch}from'./world.js';
const V=THREE.Vector3,q0=new THREE.Quaternion(),q1=new THREE.Quaternion(),e0=new THREE.Euler(),m0=new THREE.Matrix4(),X=new V(),Y=new V(),Z=new V();
// pose: f = curls of index..pinky [knuckle, middle, tip], s = spread, t = thumb [rx,ry,rz, flex2, flex3], w = forearm bend at the wrist [rx,ry,rz]
export const POSE={
  rest:{f:[[.18,.28,.18],[.24,.34,.22],[.30,.40,.26],[.36,.44,.28]],s:0,t:[0,-.15,0,.15,.15],w:[0,0,0]},
  open:{f:[[.02,.12,.08],[.04,.14,.10],[.08,.16,.10],[.10,.20,.12]],s:.07,t:[0,.05,-.10,.02,.05],w:[-.35,0,0]},
  bar:{f:[[1.08,1.30,.62],[1.14,1.34,.66],[1.18,1.36,.70],[1.20,1.38,.72]],s:-.01,t:[.15,-1.05,.10,.55,.45],w:[.22,0,-.80]},
  tor:{f:[[1.10,1.22,.60],[1.14,1.26,.62],[1.16,1.28,.64],[1.18,1.30,.66]],s:0,t:[.05,-.45,.30,.12,.08],w:[.45,0,-1.25]},
  pis:{f:[[.42,.62,.35],[1.06,1.22,.62],[1.10,1.24,.66],[1.12,1.28,.70]],s:0,t:[.05,-.62,.35,.18,.10],w:[.18,0,-.72]},
  box:{f:[[.62,.80,.40],[.66,.84,.44],[.70,.88,.48],[.76,.92,.50]],s:0,t:[0,-.55,.1,.35,.25],w:[0,0,0]},
  jar:{f:[[.42,.62,.34],[.46,.66,.38],[.50,.70,.40],[.56,.74,.44]],s:.02,t:[0,-.55,.05,.20,.15],w:[0,0,0]},
  // Four fingers support the back of the print. Only the thumb crosses its face.
  photo:{f:[[.18,.20,.12],[.21,.22,.10],[.26,.24,.13],[.32,.30,.18]],s:.02,t:[.1,-.82,.28,.19,.14],w:[0,0,0]},
  pin:{f:[[.72,.72,.35],[.86,.82,.42],[1.0,.95,.5],[1.1,1.0,.55]],s:0,t:[.10,-.72,.05,.25,.20],w:[0,0,0]},
  palm:{f:[[.16,.22,.14],[.20,.26,.16],[.24,.30,.18],[.30,.34,.20]],s:.03,t:[0,.05,-.05,.05,.05],w:[-.15,0,0]}};
const flat=p=>[...p.f.flat(),p.s,...p.t,...p.w],FL={};for(const k in POSE)FL[k]=flat(POSE[k]);
let geo=null,mat=null,BO=null,axT=null,FO=null;const UP=new V(.16,-.93,.30).normalize();
export const FLAT=n=>FL[n];
// from the wrist to the elbow, in the frame of the forearm bone
export const FOREARM=()=>FO.clone();
export async function loadHand(r,q,prog,w,sh){
  const[b,h,map,nr]=await Promise.all([bytes('data/hand.zb',prog),json('data/hand.json'),tex(r,'tex/hand.webp',{max:q.tex*2,wrap:false,flip:false,aniso:4},prog),tex(r,'tex/handn.webp',{srgb:false,max:q.tex*2,wrap:false,flip:false},prog)]);
  const g=geo=new THREE.BufferGeometry(),A=(T,k,n,z)=>new THREE.BufferAttribute(new T(b,h[k][0],h[k][1]),n,z),n=h.p[1]/3;g.setAttribute('position',A(Float32Array,'p',3));g.setAttribute('uv',A(Float32Array,'u',2));g.setIndex(A(Uint16Array,'x',1));g.setAttribute('skinIndex',A(Uint8Array,'j',4));g.setAttribute('skinWeight',A(Uint8Array,'w',4,true));g.setAttribute('normal',new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(new Int8Array(b,...h.n),4),3,0,true));g.setAttribute('vc',new THREE.BufferAttribute(new Uint8Array(n*4).fill(128),4,true));
  // the model stops half way up the sleeve: stretch it to the shoulder and give the upper arm a bone of its own
  // A packed elbow from web/forearm.cjs skips the old per-vertex tailoring loop.
  if(new Int8Array(b,...h.n)[3]!==17){const W=new V(...h.bones[1].slice(1)),E=new V(...h.bones[0].slice(1)),d=E.clone().sub(W),te=d.length();d.divideScalar(te);const p=g.attributes.position,J=g.attributes.skinIndex,K=g.attributes.skinWeight,u=UP,q=new V();for(let i=0;i<n;i++){q.fromBufferAttribute(p,i);const t=q.clone().sub(W).dot(d),th=1-.20*Math.max(0,Math.min(1,(t-.07)/.16));if(th<1){const c=W.clone().addScaledVector(d,Math.min(t,te)).addScaledVector(u,Math.max(0,t-te));q.sub(c).multiplyScalar(th).add(c);p.setXYZ(i,q.x,q.y,q.z)}const k=Math.max(0,Math.min(1,(t-te+.045)/.09));if(k<=0)continue;for(let j=0;j<4;j++)if(J.getComponent(i,j)===0&&K.getComponent(i,j)>.5){const w=K.getComponent(i,j);K.setComponent(i,j,w*(1-k));const f=[0,1,2,3].find(m=>m!==j&&K.getComponent(i,m)<.004);if(f!==undefined){J.setComponent(i,f,17);K.setComponent(i,f,w*k)}break}if(t>te){q.addScaledVector(u,(t-te)*.75);p.setXYZ(i,q.x,q.y,q.z)}}
  }
  h.bones.push([0,...h.bones[0].slice(1)])
  // the wrist is the root, the forearm hangs from it
  BO=h.bones.map(b=>[...b]);BO[0]=[1,...BO[1].slice(1)];BO[1][0]=-1;const d=new V(...BO[4].slice(1)).sub(new V(...BO[3].slice(1))).normalize();FO=new V(...h.bones[0].slice(1)).sub(new V(...h.bones[1].slice(1))).normalize();axT=d.clone().cross(new V(-.8,-.25,.55)).normalize();
  mat=patch(new THREE.MeshStandardMaterial({map,normalMap:nr,envMap:w.envAny,envMapIntensity:.90}),'dyn',{sh,near:true,occ:.12})}
export class Hand{
  constructor(left){const bs=BO.map(()=>new THREE.Bone());BO.forEach((b,i)=>{const p=b[0];if(p>=0){bs[p].add(bs[i]);bs[i].position.set(b[1]-BO[p][1],b[2]-BO[p][2],b[3]-BO[p][3])}else bs[i].position.set(b[1],b[2],b[3])});
    this.g=new THREE.Group();this.m=new THREE.SkinnedMesh(geo,mat);this.m.add(bs[1]);bs[1].updateMatrixWorld(true);this.m.bind(new THREE.Skeleton(bs),new THREE.Matrix4());this.m.frustumCulled=false;this.g.add(this.m);this.b=bs;this.at=new THREE.Group();this.m.add(this.at);this.cur=[...FL.rest];this.apply();if(left)this.g.scale.x=-1}
  // orientation from the thumb-side axis S and the palm normal N, position of the palm centre
  place(p,S,N){Z.set(...N).normalize();X.set(...S);X.addScaledVector(Z,-X.dot(Z)).normalize();Y.crossVectors(Z,X);m0.makeBasis(X,Y,Z);this.m.quaternion.setFromRotationMatrix(m0);this.m.position.set(...p);return this}
  pose(a,b,k=1){const A=typeof a==='string'?FL[a]:a,B=b?FL[b]:A;for(let i=0;i<A.length;i++)this.cur[i]=A[i]+(B[i]-A[i])*(b?k:0);this.apply();return this}
  set(p,q){this.m.position.copy(p);this.m.quaternion.copy(q);return this}
  toward(n,k){const B=FL[n];for(let i=0;i<B.length;i++)this.cur[i]+=(B[i]-this.cur[i])*k;this.apply()}
  // close the fingers round a shape until the skin touches it. G: palm -> item, shape: capsules {c:[ax,ay,az,bx,by,bz,r]} and boxes {b:[x0,y0,z0,x1,y1,z1]}
  static fit(shape,G,base='rest',o={}){const out=[...FL[base]],P=new V(),q=new THREE.Quaternion(),B=i=>new V(...BO[i].slice(1)),D=(p,r)=>{P.copy(p).applyMatrix4(G);for(const s of shape){let d;if(s.c){const c=s.c,ax=c[3]-c[0],ay=c[4]-c[1],az=c[5]-c[2],t=Math.max(0,Math.min(1,((P.x-c[0])*ax+(P.y-c[1])*ay+(P.z-c[2])*az)/(ax*ax+ay*ay+az*az||1)));d=Math.hypot(P.x-c[0]-ax*t,P.y-c[1]-ay*t,P.z-c[2]-az*t)-c[6]}else{const b=s.b,x=Math.max(b[0]-P.x,P.x-b[3]),y=Math.max(b[1]-P.y,P.y-b[4]),z=Math.max(b[2]-P.z,P.z-b[5]);d=Math.hypot(Math.max(x,0),Math.max(y,0),Math.max(z,0))+Math.min(0,Math.max(x,y,z))}if(d<r)return true}return false};
    const RR=[.0098,.0086,.0076],pt=new V();
    // which link touches first, with the joints at a: 3 = none
    const link=(p0,L,rot,R,t0)=>{const p=p0.clone();q.identity();for(let k=0;k<3;k++){q.multiply(rot[k]);const v=L[k].clone().applyQuaternion(q);for(const t of k?[.35,.7,1]:t0)if(D(pt.copy(p).addScaledVector(v,t),R[k]))return k;p.add(v)}return 3};
    for(let f=0;f<4;f++){const i=5+f*3,sp=(o.s??out[12])*(1.5-f),L=[B(i+1).sub(B(i)),B(i+2).sub(B(i+1))];L[2]=L[1].clone().multiplyScalar(.85);const X=new V(1,0,0),rot=a=>[new THREE.Quaternion().setFromEuler(e0.set(a[0],0,-sp,'ZXY')),new THREE.Quaternion().setFromAxisAngle(X,a[1]),new THREE.Quaternion().setFromAxisAngle(X,a[2])],hit=a=>link(B(i),L,rot(a),RR,[.55,.8,1]);
      let a=[0,0,0],h=3;const w=o.w||[1.0,1.12,.55];for(let s=-.06;s<1.42;s+=.02){a=w.map(k=>k*s);h=hit(a);if(h<3)break}if(h===3){if(o.miss!=='close')continue}
      else for(let j=h+1;j<3;j++){const mx=[1.5,1.6,1.05][j];while(a[j]<mx){a[j]+=.03;const k=hit(a);if(k<3&&k>=j){a[j]-=.03;break}}}
      for(let j=0;j<3;j++)out[f*3+j]=Math.max(-.12,a[j])}
    {const L=[B(3).sub(B(2)),B(4).sub(B(3))];L[2]=L[1].clone().multiplyScalar(.92);const T=o.t||[[.05,.25,0],[.18,-1.25,.12]],rot=a=>[new THREE.Quaternion().setFromEuler(e0.set(a[0],a[1],a[2],'XYZ')),new THREE.Quaternion().setFromAxisAngle(axT,a[3]),new THREE.Quaternion().setFromAxisAngle(axT,a[4])],R=[.0115,.0100,.0088],hit=a=>link(B(2),L,rot(a),R,[.9,1]);
      let a=null,h=3;for(let s=0;s<=1;s+=.02){const c=[0,1,2].map(k=>T[0][k]+(T[1][k]-T[0][k])*s);c.push(.06+.22*s,.05+.12*s);h=hit(c);a=c;if(h<3)break}
      if(h<3)for(let j=Math.max(3,h+3);j<5;j++)while(a[j]<.95){a[j]+=.03;const k=hit(a);if(k<3&&k>=j-2){a[j]-=.03;break}}for(let j=0;j<5;j++)out[13+j]=a[j]}
    return out}
  // the forearm points at an elbow that hangs from the shoulder. S: shoulder, R: to the right, both in the world; sx: 1 right, -1 left
  arm(S,Rt,Fw,sx,k=1){const m=this.m;m.updateWorldMatrix(true,false);const W=X.set(0,-.054,0).applyMatrix4(m.matrixWorld),A=Y.copy(W).sub(S),d=A.length();A.divideScalar(d||1);const a=.29,b=.265,L=Math.min(d,a+b-.004),x=(a*a-b*b+L*L)/(2*L),h=Math.sqrt(Math.max(0,a*a-x*x)),p=this.pl?Z.set(0,this.pl[1],0).addScaledVector(Rt,this.pl[0]*sx).addScaledVector(Fw,this.pl[2]):Z.set(0,-1,0).addScaledVector(Rt,.5*sx).addScaledVector(Fw,-.3);p.addScaledVector(A,-p.dot(A)).normalize();
    const E=p.multiplyScalar(h).addScaledVector(A,d>L?d-b:x).add(S).sub(W).normalize().transformDirection(m0.copy(m.matrixWorld).invert());q0.setFromUnitVectors(FO,E);const an=2*Math.acos(Math.min(1,Math.abs(q0.w)));const limit=this.bendLimit??1.2;if(an>limit)q0.slerp(q1.identity(),1-limit/an);const B=this.b[0],U=this.b[17];B.quaternion.slerp(q0,k);
    // upper arm: from the elbow, wherever it ended up, to the shoulder
    const s=Y.copy(S).applyMatrix4(m0),e=X.copy(U.position).applyQuaternion(B.quaternion).add(B.position),l=s.sub(e).length();s.divideScalar(l||1).applyQuaternion(q1.copy(B.quaternion).invert());U.quaternion.setFromUnitVectors(UP,s);U.scale.setScalar(Math.max(.9,Math.min(1.2,l/.31)))}
  apply(){const c=this.cur,b=this.b;for(let f=0;f<4;f++){const i=5+f*3,j=f*3,sp=c[12]*(1.5-f);b[i].quaternion.setFromEuler(e0.set(c[j],0,-sp,'ZXY'));b[i+1].rotation.set(c[j+1],0,0);b[i+2].rotation.set(c[j+2],0,0)}
    b[2].quaternion.setFromEuler(e0.set(c[13],c[14],c[15],'XYZ'));b[3].quaternion.setFromAxisAngle(axT,c[16]);b[4].quaternion.setFromAxisAngle(axT,c[17]);b[0].rotation.set(c[18],c[19],c[20])}
}
// palm orientation from thumb axis and palm normal
export function palmQ(S,N,out=new THREE.Quaternion()){Z.copy(N).normalize();X.copy(S).addScaledVector(Z,-S.dot(Z)).normalize();Y.crossVectors(Z,X);return out.setFromRotationMatrix(m0.makeBasis(X,Y,Z))}

