// Animation in weapon coordinates (X left, Z towards muzzle). All offsets in metres.
// A grip belongs to the moving part, including when the magazine rolls out.
import * as T from 'three';
import {FLAT,palmQ} from './hand.js';
const V=T.Vector3,Q=T.Quaternion,M=T.Matrix4,one=new V(1,1,1),mirror=new M().makeScale(-1,1,1);
const sat=x=>Math.max(0,Math.min(1,x)),step=(a,b,u)=>{const t=sat((u-a)/(b-a));return t*t*(3-2*t)};
const a0=new V(),a1=new V(),b0=new Q(),b1=new Q(),scale=new V(),mat=new M(),local=new M(),hand=new M(),item=new M(),offset=new M();
const blend=(x,y,u)=>x+(y-x)*u;
// Nonuniform cubic interpolation, with zero speed only at an actual reversal.
// Input times can be spaced closely at a contact, more widely during recovery.
export function sample(keys,t,out=[]){
  let i=0;while(i+2<keys.length&&t>keys[i+1][0])i++;
  const a=keys[i],b=keys[i+1],p=keys[i-1],n=keys[i+2],d=b[0]-a[0],u=sat((t-a[0])/d);
  const w=u*u*(3-2*u),s=d*u*(1-u);
  for(let j=1;j<a.length;j++){
    const v=(b[j]-a[j])/d,r=p?(a[j]-p[j])/(a[0]-p[0]):0,f=n?(n[j]-b[j])/(n[0]-b[0]):0;
    const va=r*v>0?2*r*v/(r+v):0,vb=v*f>0?2*f*v/(v+f):0;
    out[j-1]=blend(a[j],b[j],w)+s*(va*(1-u)-vb*u);
  }
  return out
}
function curl(f,t,spread=0,w=[0,0,0]){return [...f,spread,...t,...w]}
function grip(pos,side,normal,f){
  return {frame:new M().compose(new V(...pos),palmQ(new V(...side),new V(...normal)),one),f}
}
const thumb=[.04,-.60,.16,.22,.15];
const beforeTrigger=[.03,.089,.005];
const right={
 pistol:grip([-.020,-.040,-.046],[0,1,-.027],[1,0,.076],curl([...beforeTrigger,1.01,1.26,.78,1.01,1.05,.85,.87,.79,.61],thumb)),
 rifle:grip([-.020,-.049,-.089],[0,1,.129],[1,0,.12],curl([...beforeTrigger,1.09,1.07,.85,1.09,.87,.88,.95,.66,.51],thumb)),
 shotgun:grip([-.019,.012,-.026],[0,1,.11],[1,0,.11],curl([...beforeTrigger,.96,1.26,.84,.96,1.07,.9,.82,.82,.63],thumb)),
 bar:grip([-.022,-.073,-.074],[0,.945,.33],[1,0,.02],curl([1.04,1.32,.73,1.10,1.33,.74,1.16,1.35,.75,1.18,1.36,.7],[.16,-.92,.04,.54,.4]))
};
// The opposed thumb goes round the backstrap. Cache the three rotations in
// bind space. A rigidly rotated whole palm cannot also place the thumb tip.
function oppose(h,g,targets){
  const q=g.thumb=[];
  const m=new M().copy(g.frame),rot=new Q(),u=new V(),w=new V(),p=new V();
  let v=h.b[2].position.clone().add(h.b[1].position).applyMatrix4(m);
  m.decompose(p,rot,scale);
  for(let i=0;i<3;i++){
    u.copy(h.b[i===0?3:4].position);if(i===2)u.multiplyScalar(.89);
    w.fromArray(targets[i]).sub(v).normalize().applyQuaternion(b0.copy(rot).invert());
    const a=new Q().setFromUnitVectors(u.clone().normalize(),w);
    q.push(a);rot.multiply(a);v.add(u.applyQuaternion(rot))
  }
}
const wrapTargets={
 pistol:[[.010,-.021,-.065],[.021,-.026,-.033],[.016,-.024,-.004]],
 rifle:[[.012,-.020,-.104],[.021,-.020,-.075],[.016,-.022,-.045]],
 shotgun:[[.012,.026,-.040],[.024,.020,-.008],[.024,.015,.023]]
};
const support={
 pistol:grip([-.038,-.053,-.040],[.04,.99,.08],[.93,.26,.03],curl([.62,.69,.39,.75,.83,.5,.81,.87,.5,.86,.91,.55],[-.29,-.54,.06,.24,.17])),
 rifle:grip([-.020,-.009,.228],[-.255,-.031,1],[-.002,1.126,.02],curl([.731,.816,.632,1.23,.85,.67,1.14,.73,.60,.66,.74,.44],[-.45,.1,-.14,.25,.16])),
 shotgun:grip([-.021,.048,.346],[-.203,-.04,1],[.026,1.167,-.017],curl([.95,.94,.72,1.41,.94,.77,1.25,.81,.68,.70,.80,.47],[-.48,.08,-.15,.20,.1]))
};
const tips={
 pistol:[[-.026,-.029,-.036],[-.021,-.024,-.004],[-.016,-.026,.023]],
 rifle:[[-.035,.034,.26],[-.030,.039,.293],[-.025,.041,.324]],
 shotgun:[[-.033,.082,.389],[-.026,.088,.422],[-.023,.086,.451]]
};
const trigger={pistol:[.32,.96,.49],rifle:[.34,1.01,.55],shotgun:[.32,.95,.52]};
function thumbTo(h,g,k){
  if(g?.thumb&&k>0)for(let i=0;i<3;i++)h.b[i+2].quaternion.slerp(g.thumb[i],k)
}
const torchGrip=grip([-.023,-.015,-.008],[-.11,-.018,1],[.032,1.144,-.107],
  curl([1.33,1.07,.85,1.53,1.08,.93,1.32,.91,.82,.67,.84,.51],[.05,-.45,.30,.12,.08],0,[.45,0,-1.25]));
export function setGrip(v){
  const g=right[v.item]||right.bar;
  g.frame.decompose(v.hr.m.position,v.hr.m.quaternion,scale);
  v.hr.pose(g.f);
  if(wrapTargets[v.item]&&!g.thumb)oppose(v.hr,g,wrapTargets[v.item]);
  thumbTo(v.hr,g,1);
  const L=support[v.item];if(L&&!L.thumb)oppose(v.hands[1],L,tips[v.item]);
  torchGrip.frame.decompose(v.hl.m.position,v.hl.m.quaternion,scale);
  v.hl.pose(torchGrip.f);
  if(!torchGrip.thumb)oppose(v.hl,torchGrip,[[-.024,.015,.014],[-.019,.016,.044],[-.015,.022,.068]]);
  v.lh.rotation.x=-.35
}
export function finger(v,dt,o){
  if(v.lup>.01){
    // Keep the pad of the thumb on the barrel while the forearm tracks turns.
    v.hl.apply();thumbTo(v.hl,torchGrip,1)
  }
  const g=right[v.item];if(!g)return;
  const h=v.hr,c=h.cur,k=v.squeeze=Math.max(0,(v.squeeze||0)-dt*7);
  if(v.item==='bar'){
    const load=v.sw?step(.05,.22,v.sw)*(1-step(.51,.92,v.sw)):0;
    for(let i=0;i<12;i++)c[i]=g.f[i]*(1+.043*load-.015*Math.sin(v.t*1.8+i*.25));
  }else{
    const reach=!v.rl&&!v.empty&&!v.hlT&&!v.stow&&(o.ads||o.body?.fire||v.sl>0);
    v.index=blend(v.index||0,reach?1:0,1-Math.exp(-dt*(reach?28:14)));
    const a=Math.max(v.index,k),t=trigger[v.item];
    for(let i=0;i<3;i++)c[i]=blend(g.f[i],t[i],a)+k*(i===1?.19:.065);
    for(let i=3;i<12;i++)c[i]=g.f[i]*(1+.035*k+.009*Math.sin(v.t*1.6-i*.27));
  }
  h.apply();thumbTo(h,g,1)
}
// Poses of the support hand are evaluated in mirrored camera space.
function onPart(g,part,extra=0){
  local.copy(item);
  if(part){part.updateMatrix();local.multiply(part.matrix)}
  if(extra)local.multiply(offset.makeTranslation(0,0,extra));
  return hand.copy(local).premultiply(mirror).multiply(mirror).multiply(g.frame)
}
function pose(h,m){m.decompose(h.m.position,h.m.quaternion,scale)}
function between(h,from,to,t,x,y,z){
  from.decompose(a0,b0,scale);to.decompose(a1,b1,scale);
  const arc=4*t*(1-t);
  h.m.position.lerpVectors(a0,a1,t);h.m.position.x+=arc*x;h.m.position.y+=arc*y;h.m.position.z+=arc*z;
  h.m.quaternion.slerpQuaternions(b0,b1,t)
}
function fingers(h,a,b,t,lift=0){
  const c=h.cur;
  for(let i=0;i<c.length;i++){
    const lag=i<12?(i/3|0)*.052:0;
    const q=sat((t-lag)/(1-lag));
    c[i]=blend(a[i],b[i],q)*(i<12?1-lift:1);
  }
  h.apply()
}
const pMag=grip([-.026,-.103,-.033],[-.43,.09,.90],[.15,.98,-.12],curl([.52,.97,.62,.68,1.12,.6,.87,1.04,.5,1,1.16,.56],[.11,-.71,.02,.48,.31]));
const pSlide=grip([-.019,.041,-.046],[.66,-.04,-.71],[.12,-.92,.24],curl([.99,1.04,.52,1.02,1.1,.64,1.12,1.23,.76,1.05,1.26,.69],[.12,-.57,.04,.4,.2]));
const aMag=grip([-.031,-.126,.135],[.09,.95,-.35],[.79,-.12,-.57],curl([.84,.93,.47,.92,1.10,.63,.89,1.02,.62,.85,1.04,.63],[.03,-.65,.12,.42,.35]));
const aBolt=grip([.001,.078,.052],[.71,.1,-.72],[.12,-.97,.22],curl([1.17,1.23,.58,1.12,1.06,.67,.98,1.16,.68,.93,1.21,.6],[.2,-.53,.22,.35,.25]));
const shell=grip([-.026,-.003,.043],[-.69,.34,.65],[.32,.88,-.49],curl([.80,1.10,.64,.86,1.15,.69,.95,1.18,.63,.98,1.16,.68],[.04,-.90,.13,.44,.26]));
const open=FLAT('palm'),rest=FLAT('rest'),belt=new M(),start=new M(),end=new M();
function pistol(v,h,g,u){
  const m=v.mag,old=u<.338,age=Math.max(0,u-.175)*(v.fastRl?1:1.7);
  const insert=step(.495,.594,u),dist=old?4.9*age*age:.125*(1-insert);
  m.position.set(0,-.98*dist,-.199*dist);m.rotation.set(0,0,0);
  if(old){m.rotation.x=-age*age*2.4;m.rotation.z=age*age*2.2}
  m.visible=old?dist<.45:true;
  v.hang(belt,{x:.203,y:-.50,z:-.19});
  if(u<.338){
    const s=v.reloadBrace||0,k=s*(1-step(.025,.24,u));
    h.g.visible=k>.005;
    if(h.g.visible){between(h,belt,onPart(g),k,.076,-.015,.01);fingers(h,rest,g.f,k);thumbTo(h,g,k)}
    return
  }
  const M=onPart(pMag,m);
  if(u<.49){
    const t=step(.338,.49,u);
    between(h,belt,M,t,.045,.022,-.015);
    // Reconstruct the magazine from the palm until it is lined up with the well.
    mat.compose(h.m.position,h.m.quaternion,one).multiply(offset.copy(pMag.frame).invert()).premultiply(mirror).multiply(mirror);
    mat.premultiply(offset.copy(item).invert()).decompose(m.position,m.quaternion,scale);
    h.pose(pMag.f);
  }else if(u<.65){
    pose(h,M);
    h.m.position.y-=.013*Math.sin(Math.PI*step(.594,.65,u));
    fingers(h,pMag.f,open,step(.57,.65,u))
  }else{
    start.copy(M);
    const rack=v.rk,reach=step(.65,.78,u),returnAt=rack?.854:.66;
    if(rack){
      end.copy(onPart(pSlide,null,-.030-.004*step(.78,.842,u)));
      if(u<returnAt){
        between(h,start,end,reach,.116,.022,.025);fingers(h,open,pSlide.f,step(.716,.791,u));return
      }
      start.copy(end)
    }
    const t=step(returnAt,.994,u),back=v.torch?belt:onPart(g);
    between(h,start,back,t,.108,.019,rack?.051:.012);
    fingers(h,rack?pSlide.f:open,v.torch?rest:g.f,t,.53*Math.sin(t*Math.PI));
    if(!v.torch)thumbTo(h,g,t)
  }
}
function automatic(v,h,g,u){
  const m=v.long3.rifle.mv;
  start.copy(onPart(g));
  const remove=step(.221,.411,u),bring=step(.442,.62,u),out=remove-bring;
  const rock=step(.20,.293,u)-step(.536,.627,u);
  // Pivot about the magazine catch, then lower the whole assembly.
  m.rotation.set(-.32*rock,.12*out,-.19*out,'YXZ');
  a0.set(0,-.012,.118);m.position.copy(a0).sub(a0.applyQuaternion(m.quaternion));
  m.position.x+=.104*out;m.position.y-=.326*out+.043*rock;m.position.z+=.045*out;
  m.visible=u<.41||u>.44;
  const pull=step(.78,.828,u)*(1-step(.828,.849,u));
  v.bolt?.(.081*pull);
  end.copy(onPart(aMag,m));
  if(u<.21){
    const k=step(.01,.205,u);
    between(h,start,end,k,.052,-.048,.015);fingers(h,g.f,aMag.f,k,.43*Math.sin(k*Math.PI));thumbTo(h,g,1-k);
  }else if(u<.655){
    pose(h,end);h.pose(aMag.f)
  }else{
    const bolt=onPart(aBolt,null,-.081*step(.78,.828,u));
    if(u<.83){
      const t=step(.655,.776,u);
      between(h,end,bolt,t,.135,.086,-.008);fingers(h,aMag.f,aBolt.f,t,.68*Math.sin(t*Math.PI))
    }else{
      const t=step(.83,.991,u);
      between(h,bolt,start,t,.087,.082,.045);fingers(h,aBolt.f,g.f,t,.56*Math.sin(t*Math.PI));thumbTo(h,g,t)
    }
  }
}
function shotgun(v,h,g,u){
  const part=v.long3.shotgun.mv;
  start.copy(onPart(g,part));
  v.hang(belt,{x:.216,y:-.44,z:-.224});
  if(v.fin){
    const t=step(0,.58,1-v.fin/.42);
    between(h,belt,start,t,.082,.055,-.05);fingers(h,rest,g.f,t,.35*Math.sin(t*Math.PI));thumbTo(h,g,t);return
  }
  if(!v.shellCount&&u<.221){
    const t=step(0,.221,u);
    between(h,start,belt,t,.063,-.041,-.04);fingers(h,g.f,rest,t,.37*Math.sin(t*Math.PI));thumbTo(h,g,1-t);return
  }
  const feed=step(.38,.547,u),t=step(v.shellCount?.05:.221,.473,u)-step(.587,.97,u);
  end.copy(onPart(shell,null,.042*feed));end.elements[13]+=.014*feed;
  between(h,belt,end,t,.049,-.019,-.023);
  fingers(h,rest,shell.f,t,.22*step(.52,.62,u));h.b[3].rotateX(-.42*feed*t);
  if(u<.554){
    // Cartridge and palm form one moving frame until the thumb pushes it in.
    v.cart.visible=true;
    hand.compose(h.m.position,h.m.quaternion,one).multiply(offset.copy(shell.frame).invert()).premultiply(mirror).multiply(mirror);
    hand.multiply(offset.makeTranslation(0,.017,.063+.022*feed)).decompose(v.cart.position,v.cart.quaternion,scale)
  }
}
export function supportHand(v,dt,guard){
  const h=v.hands[1],g=support[v.item];
  if(v.cart)v.cart.visible=false;
  if(v.tk||v.act||v.ts||v.hlT||guard){v.bracePM=0;return}
  if(!g||!v.R.visible){h.g.visible=false;v.bracePM=0;return}
  h.g.visible=true;
  v.R.updateMatrix();v.rg.updateMatrix();item.multiplyMatrices(v.R.matrix,v.rg.matrix);
  if(v.rl){
    if(v.item==='pistol')pistol(v,h,g,v.rl);
    else if(v.item==='rifle')automatic(v,h,g,v.rl);
    else shotgun(v,h,g,v.rl);
    return
  }
  const m=onPart(g,v.item==='shotgun'?v.long3.shotgun.mv:null);
  if(v.item==='pistol'){
    const want=(!v.torch||v.ads>.12)&&v.lup<.32;
    v.bracePM=sat((v.bracePM||0)+(want?1:-1)*dt*5.1);
    const t=step(0,1,v.bracePM);
    if(t<.001){h.g.visible=false;return}
    if(t<1){
      v.hang(belt,{x:.222,y:-.49,z:-.21});between(h,belt,m,t,.082,.026,0);fingers(h,rest,g.f,t);thumbTo(h,g,t);return
    }
  }
  pose(h,m);h.pose(g.f);thumbTo(h,g,1)
}
