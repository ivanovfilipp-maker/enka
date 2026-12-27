// The offline pass (web/impact.py) splits seam vertices and precomputes caps.
// Both views share all buffers except the four byte joint indices. The intact
// view draws exactly the original triangles and uses the original 18 bones.
import * as T from 'three';
const V=T.Vector3,Q=T.Quaternion,M=T.Matrix4;
export const HEAD=1,LEFT_ARM=2,RIGHT_ARM=4,LEFT_LEG=8,RIGHT_LEG=16;

export function damageView(g,meta){
  const spec=meta.cuts;
  if(!spec)return null;
  const broken=new T.BufferGeometry();
  for(const key in g.attributes)broken.setAttribute(key,g.attributes[key]);
  broken.setIndex(g.index);
  for(const a of g.groups)broken.addGroup(a.start,a.count,a.materialIndex);
  const indices=g.attributes.skinIndex.array;
  g.setAttribute('skinIndex',new T.BufferAttribute(indices.map(i=>spec.palette[i]),4));
  g.groups[0].count-=spec.caps;
  return {broken,normal:g,...spec}
}

export function repair(z){
  if(!z.missing)return;
  const s=z.m.skeleton;
  s.bones.length=s.boneInverses.length=z.bs.length;
  for(let i=0;i<z.bs.length;i++)s.bones[i]=z.bs[i];
  z.m.geometry=z.viewData.normal;
  z.m.frustumCulled=true;z.m.boundingSphere.radius=2.1;
  z.missing=0;z.flying=null;z.landed=null
}

const tmp=new V(),flat=new V(),spin=new Q(),mat=new M(),unit=new V(1,1,1);
const pos=(bone)=>new V().setFromMatrixPosition(bone.matrixWorld);
const anchors=[[3,4],[5,7],[11,13],[8,10],[14,16]];
function separate(z,part,d,strong){
  const view=z.viewData;
  if(!view||part&z.missing)return;
  const n=Math.log2(part),s=z.m.skeleton;
  z.m.updateMatrixWorld(true);
  if(!z.missing){
    // Three allocates a 12x12 RGBA bone texture for 18 matrices. Up to 36
    // fit in those same pixels, including all the spare palette entries.
    if(!s.boneTexture)s.computeBoneTexture();
    if(view.palette.length*16>s.boneMatrices.length)return;
    for(let i=z.bs.length;i<view.palette.length;i++){
      const source=view.palette[i];
      s.bones.push(z.bs[source]);s.boneInverses.push(s.boneInverses[source])
    }
    z.m.geometry=view.broken;z.landed=new T.Box3()
  }
  z.missing|=part;z.m.frustumCulled=false;
  const [a,b]=anchors[n],head=part===HEAD,leg=part>=LEFT_LEG;
  const start=pos(z.bs[a]),end=pos(z.bs[b]);
  if(head){
    const up=tmp.setFromMatrixColumn(z.bs[b].matrixWorld,1);
    start.lerp(end,.27);end.addScaledVector(up,.15)
  }else{
    start.lerp(pos(z.bs[a+1]),leg?.57:.62);
    end.addScaledVector(tmp.subVectors(end,pos(z.bs[b-1])),leg?.13:.32);
  }
  const center=start.clone().lerp(end,.5),axis=end.sub(start);
  const half=axis.length()*.5;
  axis.normalize();
  const pivot=new M().makeTranslation(-center.x,-center.y,-center.z);
  const bones=view.chains[n].map(i=>{
    const bone=new T.Bone();
    bone.matrixWorld.copy(z.bs[view.palette[i]].matrixWorld);
    s.bones[i]=bone;
    return {dest:bone.matrixWorld,rest:new M().multiplyMatrices(pivot,bone.matrixWorld)}
  });
  // Freeze the struck pose and move it as one short capsule. The original
  // joints continue driving locomotion and the existing death ragdoll.
  const dir=new V(d.x,d.y||0,d.z).normalize();
  const side=new V(-dir.z,0,dir.x).normalize();
  const sign=n%2?1:-1;
  const v=dir.clone().multiplyScalar((strong?3.5:2.05)*(leg?.72:1))
    .addScaledVector(side,sign*(head?.25:.66));
  v.y=Math.max(.46,v.y*.4+(head?1.88:leg?.95:1.22));
  v.x+=z.vx*.25;v.z+=z.vz*.25;
  const twist=side.addScaledVector(axis,.31);twist.y+=sign*.45;twist.normalize();
  (z.flying??=[]).push({bones,p:center,v,axis,half,r:(head?.105:leg?.082:.061)*z.grow,
    q:new Q(),twist,rate:(leg?5.2:head?8:9.6)*sign,base:z.y,t:0,ground:0});
  return true
}

export function wound(z,h,dir,side){
  if(!h.gun||!z.viewData||(!z.dead&&z.type==='br'))return;
  let part;
  if(h.part==='head'){
    if(!z.dead)return;
    part=HEAD
  }else if(h.part==='arm'){
    part=side>0?LEFT_ARM:RIGHT_ARM
  }else if(h.part==='leg'){
    // A scripted runner or a standing boss must keep both supporting legs.
    if(!z.dead&&!z.crawl)return;
    part=side>0?LEFT_LEG:RIGHT_LEG
  }else return;
  return separate(z,part,dir,h.heavy)
}

// No body-part scene nodes, raycasts, intervals or work after the last landing.
export function flight(z,w,dt){
  const list=z.flying;
  for(let i=list.length-1;i>=0;i--){
    const f=list[i],{p,v,axis,q,half,r}=f;
    f.t+=dt;
    const x=p.x+v.x*dt,b=p.z+v.z*dt;
    if(w.solidAt(x,b,p.y)){
      v.x*=-.28;v.z*=-.28;f.rate*=.52
    }else{p.x=x;p.z=b}
    p.y+=dt*(v.y-4.9*dt);v.y-=9.8*dt;
    q.premultiply(spin.setFromAxisAngle(f.twist,f.rate*dt)).normalize();
    const base=w.groundY(p.x,p.z,f.base);
    if(Number.isFinite(base)&&base<f.base+.5)f.base=base;
    tmp.copy(axis).applyQuaternion(q);
    const floor=f.base+r+half*Math.abs(tmp.y);
    if(p.y<=floor||f.ground>0){
      if(!f.ground&&v.y<-2.4){
        p.y=floor;v.y*=-.18;v.x*=.46;v.z*=.46;f.rate*=.4
      }else{
        f.ground+=dt;
        flat.set(tmp.x,0,tmp.z);
        if(flat.lengthSq()<.000001)flat.set(0,0,1);
        flat.normalize();flat.lerpVectors(tmp,flat,Math.min(1,dt*19)).normalize();
        q.premultiply(spin.setFromUnitVectors(tmp,flat)).normalize();
        p.y=f.base+r+half*Math.abs(flat.y);v.y=0;
        const damp=Math.max(0,1-12*dt);v.x*=damp;v.z*=damp;f.rate*=damp
      }
    }
    mat.compose(p,q,unit);
    for(const bone of f.bones)bone.dest.multiplyMatrices(mat,bone.rest);
    if(f.ground>.34||f.t>3){z.landed.expandByPoint(p);list.splice(i,1)}
  }
  if(!list.length)z.flying=null
}
