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
  pin:{f:[[.72,.72,.35],[.86,.82,.42],[1.0,.95,.5],[1.1,1.0,.55]],s:0,t:[.10,-.72,.05,.25,.20],w:[0,0,0]},
  palm:{f:[[.16,.22,.14],[.20,.26,.16],[.24,.30,.18],[.30,.34,.20]],s:.03,t:[0,.05,-.05,.05,.05],w:[-.15,0,0]}};
const flat=p=>[...p.f.flat(),p.s,...p.t,...p.w],FL={};for(const k in POSE)FL[k]=flat(POSE[k]);
let geo=null,mat=null,BO=null,axT=null;
export async function loadHand(r,q,prog,w,sh){
  const[b,h,map,nr]=await Promise.all([bytes('data/hand.zb',prog),json('data/hand.json'),tex(r,'tex/hand.webp',{max:q.tex*2,wrap:false,flip:false,aniso:4},prog),tex(r,'tex/handn.webp',{srgb:false,max:q.tex*2,wrap:false,flip:false},prog)]);
  const g=geo=new THREE.BufferGeometry(),A=(T,k,n,z)=>new THREE.BufferAttribute(new T(b,h[k][0],h[k][1]),n,z),n=h.p[1]/3;g.setAttribute('position',A(Float32Array,'p',3));g.setAttribute('uv',A(Float32Array,'u',2));g.setIndex(A(Uint16Array,'x',1));g.setAttribute('skinIndex',A(Uint8Array,'j',4));g.setAttribute('skinWeight',A(Uint8Array,'w',4,true));g.setAttribute('normal',new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(new Int8Array(b,...h.n),4),3,0,true));g.setAttribute('vc',new THREE.BufferAttribute(new Uint8Array(n*4).fill(128),4,true));
  // the wrist is the root, the forearm hangs from it
  BO=h.bones.map(b=>[...b]);BO[0]=[1,...BO[1].slice(1)];BO[1][0]=-1;const d=new V(...BO[4].slice(1)).sub(new V(...BO[3].slice(1))).normalize();axT=d.clone().cross(new V(-.8,-.25,.55)).normalize();
  mat=patch(new THREE.MeshStandardMaterial({map,normalMap:nr,envMap:w.env.S||w.env.Y,envMapIntensity:.7}),'dyn',{sh,near:true,occ:.12})}
export class Hand{
  constructor(left){const bs=BO.map(()=>new THREE.Bone());BO.forEach((b,i)=>{const p=b[0];if(p>=0){bs[p].add(bs[i]);bs[i].position.set(b[1]-BO[p][1],b[2]-BO[p][2],b[3]-BO[p][3])}else bs[i].position.set(b[1],b[2],b[3])});
    this.g=new THREE.Group();this.m=new THREE.SkinnedMesh(geo,mat);this.m.add(bs[1]);bs[1].updateMatrixWorld(true);this.m.bind(new THREE.Skeleton(bs),new THREE.Matrix4());this.m.frustumCulled=false;this.g.add(this.m);this.b=bs;this.at=new THREE.Group();this.m.add(this.at);this.cur=[...FL.rest];this.apply();if(left)this.g.scale.x=-1}
  // orientation from the thumb-side axis S and the palm normal N, position of the palm centre
  place(p,S,N){Z.set(...N).normalize();X.set(...S);X.addScaledVector(Z,-X.dot(Z)).normalize();Y.crossVectors(Z,X);m0.makeBasis(X,Y,Z);this.m.quaternion.setFromRotationMatrix(m0);this.m.position.set(...p);return this}
  pose(a,b,k=1){const A=typeof a==='string'?FL[a]:a,B=b?FL[b]:A;for(let i=0;i<A.length;i++)this.cur[i]=A[i]+(B[i]-A[i])*(b?k:0);this.apply();return this}
  set(p,q){this.m.position.copy(p);this.m.quaternion.copy(q);return this}
  toward(n,k){const B=FL[n];for(let i=0;i<B.length;i++)this.cur[i]+=(B[i]-this.cur[i])*k;this.apply()}
  apply(){const c=this.cur,b=this.b;for(let f=0;f<4;f++){const i=5+f*3,j=f*3,sp=c[12]*(1.5-f);b[i].quaternion.setFromEuler(e0.set(c[j],0,-sp,'ZXY'));b[i+1].rotation.set(c[j+1],0,0);b[i+2].rotation.set(c[j+2],0,0)}
    b[2].quaternion.setFromEuler(e0.set(c[13],c[14],c[15],'XYZ'));b[3].quaternion.setFromAxisAngle(axT,c[16]);b[4].quaternion.setFromAxisAngle(axT,c[17]);b[0].rotation.set(c[18],c[19],c[20])}
}
// palm orientation from thumb axis and palm normal
export function palmQ(S,N,out=new THREE.Quaternion()){Z.copy(N).normalize();X.copy(S).addScaledVector(Z,-S.dot(Z)).normalize();Y.crossVectors(Z,X);return out.setFromRotationMatrix(m0.makeBasis(X,Y,Z))}
