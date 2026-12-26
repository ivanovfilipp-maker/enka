// A nailed board that bends under the crowbar, tears off one nail, hangs on the other, drops and clatters down.
import * as THREE from 'three';
const V=THREE.Vector3,Q=THREE.Quaternion,a=new V(),b=new V(),c=new V(),q=new Q(),q2=new Q(),Y=new V(0,1,0);
const NX=.62; // nails sit this far from the middle; the board is prised at its +x end
// cut the geometry across its length so that it can bend
function slice(g,n){const at=['position','normal','uv','lmuv','vc'].filter(k=>g.attributes[k]),A=at.map(k=>g.attributes[k]),S=A.map(x=>Math.min(x.itemSize,k4(x))),ix=g.index,T=[];function k4(x){return x.itemSize}
  const get=i=>{const r=[];A.forEach((x,k)=>{for(let j=0;j<S[k];j++)r.push(x.getComponent(i,j))});return r},mix=(p,q,t)=>p.map((v,i)=>v+(q[i]-v)*t),clip=(P,x,s)=>{const o=[];for(let i=0;i<P.length;i++){const p=P[i],r=P[(i+1)%P.length],d=(p[0]-x)*s,e=(r[0]-x)*s;if(d>=0)o.push(p);if(d*e<0)o.push(mix(p,r,d/(d-e)))}return o};
  let lo=1e9,hi=-1e9;for(let i=0;i<A[0].count;i++){const x=A[0].getX(i);lo=Math.min(lo,x);hi=Math.max(hi,x)}
  for(let t=0;t<ix.count;t+=3){const P=[0,1,2].map(k=>get(ix.getX(t+k))),x0=Math.min(...P.map(p=>p[0])),x1=Math.max(...P.map(p=>p[0]));if(x1-x0<(hi-lo)/n*.6){T.push(...P);continue}for(let k=0;k<n;k++){const l=lo+(hi-lo)*k/n,r=lo+(hi-lo)*(k+1)/n;if(r<=x0||l>=x1)continue;let o=clip(clip(P,l,1),r,-1);for(let i=1;i+1<o.length;i++)T.push(o[0],o[i],o[i+1])}}
  const o=new THREE.BufferGeometry();let f=0;at.forEach((k,m)=>{const s=S[m],F=new Float32Array(T.length*s);T.forEach((v,i)=>{for(let j=0;j<s;j++)F[i*s+j]=v[f+j]});f+=s;o.setAttribute(k,new THREE.BufferAttribute(F,s))});o.userData.p0=o.attributes.position.array.slice();return o}
export class Board{
  constructor(o,floor,k,play){this.o=o;this.fl=floor+.015+k*.027;this.play=play;this.st=0;this.a=0;this.va=0;this.t=0;this.v=new V();this.w=new V();o.updateMatrixWorld(true);this.p0=o.position.clone();this.q0=o.quaternion.clone();
    this.ms=[];o.traverse(m=>{if(m.isMesh){m.geometry.computeBoundingBox();const B=m.geometry.boundingBox;if(B.max.x-B.min.x>1)m.geometry=slice(m.geometry,16);else{m.geometry=m.geometry.clone();m.geometry.userData.p0=m.geometry.attributes.position.array.slice()}m.frustumCulled=false;this.ms.push(m)}});
    // height of the free end in the board's own frame
    let y=0,n=0;const P=this.ms[0].geometry.userData.p0;for(let i=0;i<P.length;i+=3)if(P[i]>.66){y+=P[i+1];n++}this.ey=n?y/n:0;this.sl=this.ey/.68}
  // the free end in the world
  end(x=.683,out=new V()){return out.set(x,this.sl*x,0).applyQuaternion(this.q0).add(this.p0)}
  bend(z){for(const m of this.ms){const p=m.geometry.attributes.position,P=m.geometry.userData.p0;for(let i=0;i<p.count;i++){const s=Math.max(0,(P[i*3]+NX)/(2*NX));p.array[i*3+2]=P[i*3+2]+z*s*s*(1.35-.35*s);p.array[i*3]=P[i*3]-Math.abs(z)*s*.10}p.needsUpdate=true}}
  lift(x){if(this.st===0){this.a=x;this.bend(x)}}
  pop(){if(this.st)return;this.st=1;this.t=0;this.th=.02;this.ph=0;this.om=4.6;this.oph=.6;this.a0=this.a}
  pose(){const o=this.o;// turned out round the nail that still holds, the free end dropping
    q.setFromAxisAngle(Y,-this.th);q2.setFromAxisAngle(a.set(0,0,1),-this.ph);o.quaternion.copy(this.q0).multiply(q).multiply(q2);b.set(-NX,-NX*this.sl,0);o.position.copy(b).applyQuaternion(this.q0).add(this.p0).sub(c.copy(b).applyQuaternion(o.quaternion))}
  step(dt){if(!this.st||this.st===4)return;this.t+=dt;
    if(this.st<3){const k=Math.exp(-this.t*7);this.bend(this.a0*k*Math.cos(this.t*52)*.9)}
    if(this.st===1){this.om*=Math.exp(-dt*3.2);this.th=Math.min(1.05,this.th+this.om*dt);this.oph+=12.5*Math.cos(this.ph)*dt;this.ph+=this.oph*dt;const p=c.copy(this.o.position).clone();const r=q2.copy(this.o.quaternion).clone();this.pose();this.v.subVectors(this.o.position,p).divideScalar(dt||.016);
      if(this.t>.30){this.st=2;this.play('snap');this.v.add(a.set(0,.35,0));const d=this.o.quaternion.clone().multiply(r.invert());const an=2*Math.acos(Math.min(1,Math.abs(d.w)));a.set(d.x,d.y,d.z).multiplyScalar(d.w<0?-1:1);if(a.lengthSq()>1e-10)this.w.copy(a.normalize()).multiplyScalar(Math.min(6,an/(dt||.016)));this.w.x+=.7}}
    else if(this.st===2){this.v.y-=9.8*dt;this.o.position.addScaledVector(this.v,dt);const l=this.w.length();if(l>1e-3)this.o.quaternion.premultiply(q.setFromAxisAngle(a.copy(this.w).divideScalar(l),l*dt));let lo=1e9;for(const x of[-.68,.68])for(const y of[-.085,.085]){a.set(x,y+this.sl*x,0).applyQuaternion(this.o.quaternion);lo=Math.min(lo,a.y)}if(this.o.position.y+lo<this.fl){this.st=3;this.t=0;this.play('hit');this.q1=this.o.quaternion.clone();this.y1=this.o.position.y;
        a.set(0,0,1).applyQuaternion(this.q1);q.setFromUnitVectors(a,b.set(0,a.y<0?-1:1,0));this.q2=q.clone().multiply(this.q1)}}
    else if(this.st===3){const T=.46,u=Math.min(1,this.t/T),k=u*u*(1+.0*u),wob=Math.sin(Math.min(1,Math.max(0,(this.t-T)/.18))*Math.PI)*.035;this.v.multiplyScalar(Math.exp(-dt*5));this.o.position.x+=this.v.x*dt;this.o.position.z+=this.v.z*dt;this.o.position.y=this.y1+(this.fl-this.y1)*k+wob*.4;this.o.quaternion.copy(this.q1).slerp(this.q2,k);if(wob)this.o.quaternion.multiply(q.setFromAxisAngle(a.set(0,1,0),wob*.4));if(u>=1&&!this.h2){this.h2=1;this.play('hit2')}if(this.t>T+.2){this.st=4;this.bend(0)}}}
}
