import * as T from 'three';

const L=15.13,W=12.16;
export function insideGreenhouse(x,z,margin=0){
  x+=128.25;z-=101.29;
  const u=x*.834+z*.551,v=x*.551-z*.835;
  return u>-margin&&u<L+margin&&v>-margin&&v<W+margin;
}
export function prepareGreenhouse(zone,name,geo){
  if(!['G','E','U'].includes(zone))return;
  const school=zone==='E';
  if(school&&['metalP','plain','linen','glass'].includes(name)){
    // The wheelbarrow, watering can, coiled hose and glass shards were authored
    // 15 cm below the district terrain. Seat them on top of the repaired path.
    const p=geo.attributes.position.array;
    for(let i=0;i<p.length;i+=3){
      if(p[i]<-129||p[i]>-108||p[i+1]>.10||p[i+1]<-.42||p[i+2]<91||p[i+2]>110)continue;
      const x=p[i]+128.25,z=p[i+2]-101.29,u=x*.834+z*.551,v=x*.551-z*.835;
      const aisle=u>.27&&u<14.84&&v>5.06&&v<7.15;
      const hose=name==='plain'&&u>11&&u<14.2&&v>3.23&&v<6.98;
      if(aisle||hose)p[i+1]+=.15;
    }
  }
  if(name!=='e_details'&&!(school&&['glass','enamel','e_trims'].includes(name)))return;
  // The low-detail opaque proxy is also baked over the school's steel frame.
  // Filter the source triangles once, before splitting the tiles and building BVHs.
  const p=geo.attributes.position.array,i=geo.index.array;
  let n=0;
  for(let h=0;h<i.length;h+=3){
    const a=i[h]*3,b=i[h+1]*3,c=i[h+2]*3;
    const x=(p[a]+p[b]+p[c])/3;
    if(x>-129&&x<-108){
      const y=(p[a+1]+p[b+1]+p[c+1])/3,z=(p[a+2]+p[b+2]+p[c+2])/3;
      // Leave the hanging lamps, ground shards and the half-open door.
      if(insideGreenhouse(x,z,.17)&&y<4&&y>-.65&&
         (name==='e_details'||name==='e_trims'||(name==='glass'?y>.16:y<2.1)))continue;
    }
    i[n++]=i[h];i[n++]=i[h+1];i[n++]=i[h+2];
  }
  if(n!==i.length)geo.setIndex(new T.BufferAttribute(i.subarray(0,n),1));
}

// Coordinate system of the school building: length, breadth, elevation.
// Everything here is static. One batch for the beds and frame, one for the
// glazing; neither requires a shadow pass, a second camera or per-frame work.
const eave=1.98,ridge=3.68,dx=L/24,dz=W/18;
const roof=z=>ridge-Math.abs(z-W*.5)*(ridge-eave)*2/W;
const iron=[773,517,1019,635],brick=[773,645,890,763],earth=[775,776,1017,1017],floor=[900,645,1019,763];
class Batch{
  p=[];uv=[];color=[];idx=[];
  constructor(sunset){this.tint=sunset?[1.05,.72,.46]:[1,1,1]}
  quad(a,b,c,d,tile,shade=1,top=shade){
    const k=this.p.length/3;
    for(const [x,z,y] of [a,b,c,d]){
      this.p.push(-128.25+.835*x+.551*z,y,101.29+.551*x-.834*z);
    }
    const [u,v,U,V]=tile;
    this.uv.push(u/1024,1-V/1024,U/1024,1-V/1024,U/1024,1-v/1024,u/1024,1-v/1024);
    for(const f of [shade,shade,top,top])this.color.push(f*this.tint[0],f*this.tint[1],f*this.tint[2]);
    this.idx.push(k,k+1,k+2,k,k+2,k+3);
  }
  // The two faces of a channel remain visible at an angle.
  bar(a,b,width,k=.48,tile=iron){
    let [x,z,y]=a,[X,Z,Y]=b;
    const h=width/2,u=Math.abs(X-x)>Math.abs(Z-z);
    if(x===X&&z===Z){
      this.quad([x-h,z,y],[x+h,z,y],[x+h,z,Y],[x-h,z,Y],tile,k*.57,k);
      this.quad([x,z-h,y],[x,z+h,y],[x,z+h,Y],[x,z-h,Y],tile,k*.4,k*.66);
    }else{
      this.quad([x,z,y-h],[X,Z,Y-h],[X,Z,Y+h],[x,z,y+h],tile,k*.52,k*.79);
      const i=u?0:h,j=u?h:0;
      this.quad([x-i,z-j,y],[X-i,Z-j,Y],[X+i,Z+j,Y],[x+i,z+j,y],tile,k,k);
    }
  }
  mesh(material){
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(this.p,3));
    geo.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2));
    geo.setAttribute('color',new T.Float32BufferAttribute(this.color,3));
    geo.setIndex(this.idx);geo.computeBoundingSphere();
    const mesh=new T.Mesh(geo,material);mesh.matrixAutoUpdate=false;
    return mesh;
  }
}

function facade(frame,glass,school,rnd){
  // Each pane has independent grime and damage. The central gap is where
  // the fallen tree comes through the roof of the full-detail school model.
  function pane(a,b,c,d,top=false,impact=false){
    const kind=rnd();
    if(kind < (impact ? .6 : top ? .16 : .13))return;
    const i=!impact&&kind>.55?(rnd()>.44?0:1):2+Math.floor(rnd()*6);
    const u=i%4*192+4,v=512+Math.floor(i/4)*256+5;
    const shift=i>1?kind*22:0;
    const tile=rnd()<.5?[u+shift,v,u+184,v+246-shift]:[u+184,v+shift,u,v+246];
    if(i>1&&(a[0]*37.7+a[1]*11.35)%3<1.5)[tile[1],tile[3]]=[tile[3],tile[1]];
    const k=(.68+rnd()*.4)*(top?1.2:1);
    glass.quad(a,b,c,d,tile,k*.59,k);
  }
  for(const side of [0,1]){
    const z=side?W-.03:.03,x=side?L-.03:.03;
    if(!school){
      frame.quad([0,z,-.36],[L,z,-.36],[L,z,.16],[0,z,.16],brick,.37,.78);
      frame.quad([x,0,-.36],[x,W,-.36],[x,W,.16],[x,0,.16],brick,.3,.65);
      for(let h of [.17,1.05,eave]){
        frame.bar([0,z,h],[L,z,h],.06);
        frame.bar([x,0,h],[x,side&&h!==.17?dz*8:W,h],.06);
        if(side&&h!==.17)frame.bar([x,dz*10,h],[x,W,h],.06);
      }
      frame.bar([x,0,eave],[x,W/2,ridge],.06);
      frame.bar([x,W,eave],[x,W/2,ridge],.06);
    }
    for(let j=0;j<=18;j++){
      const a=dz*j,b=a+dz;
      if(!school)frame.bar([x,a,side&&j===9?eave:.16],[x,a,roof(a)],.041);
      if(j===18)continue;
      for(const [l,h] of [[.18,1.05],[1.05,eave],[eave,4]]){
        if(side&&(j===8||j===9)&&l<eave)continue;
        pane([x,a,l],[x,b,l],[x,b,Math.min(roof(b),h)],[x,a,Math.min(roof(a),h)]);
      }
    }
    for(let i=0;i<=24;i++){
      const a=i*dx,b=a+dx;
      if(!school){
        frame.bar([a,z,.16],[a,z,eave],i%3===0 ? .069 : .038);
        frame.bar([a,z,eave],[a,W/2,ridge],i%3===0 ? .056 : .035);
        if(i%3===0&&side===0)frame.bar([a,.02,eave],[a,W-.02,eave],.031,.32);
      }
      if(i===24)continue;
      for(const [l,h] of [[.18,1.05],[1.05,eave]])pane([a,z,l],[b,z,l],[b,z,h],[a,z,h]);
      for(let j=0;j<4;j++){
        const m=(W/2-z)*.25,s=z+j*m,t=s+m;
        if(!school&&i===0&&j>0)frame.bar([0,s,roof(s)],[L,s,roof(s)],.04);
        pane([a,s,roof(s)+.008],[b,s,roof(s)+.008],[b,t,roof(t)+.008],[a,t,roof(t)+.008],true,!side&&i>=13&&i<17&&j>0&&j<3);
      }
    }
  }
  if(!school)frame.bar([0,W/2,ridge],[L,W/2,ridge],.086);
}

function beds(batch,school,rnd){
  // The tile under the old opaque shell was baked almost black. Give the
  // path a sun-bleached centre and leave narrow contact shadows at the beds.
  const y=-.239;
  for(const [a,b] of [[.13,.8],[2.3,3.4],[5,7.15],[8.75,9.85],[11.35,12.04],[.8,2.3],[3.4,5],[7.15,8.75],[9.85,11.35]]){
    const edge=b-a>1.3&&b-a<2;
    for(let i=0;i<15;i++){
      if(edge&&i>0&&i<14)continue;
      const x=.12+i,X=x+1,f=.46+.15*Math.sin(i*.86+a);
      const t=i%3===0?[1019,763,900,645]:floor;
      const m=(a+b)/2;
      batch.quad([x,a,y],[X,a,y],[X,m,y],[x,m,y],t,.18,f);
      batch.quad([x,m,y],[X,m,y],[X,b,y],[x,b,y],t,f,.18);
    }
  }
  for(const [a,b] of [[.75,2.35],[3.35,5.05],[7.10,8.8],[9.8,11.4]]){
    const boxtop=-.045;
    if(!school){
      for(const z of [a,b])for(let n=0;n<6;n++){
        const x=.9+n*2.205;
        batch.quad([x,z,-.37],[x+2.205,z,-.37],[x+2.205,z,boxtop],[x,z,boxtop],brick,.16,.31);
      }
      for(const x of [.9,14.13])batch.quad([x,a,-.37],[x,b,-.37],[x,b,boxtop],[x,a,boxtop],brick,.13,.33);
    }
    for(let i=0;i<8;i++){
      const x=.90+i*(13.23/8),X=x+13.23/8;
      const pad=school ? .06 : 0;
      batch.quad([x,a+pad,-.066],[X,a+pad,-.066],[X,b-pad,-.066],[x,b-pad,-.066],earth,.53,.48);
    }
    for(const z of [a+.42,b-.42])for(let i=0;i<21;i++){
      const x=1.35+i*.62;
      if(rnd()<.14)continue;
      const h=.56+rnd()*1.04,w=.22+rnd()*.18,lean=rnd()*.32-.16,shade=.61+.57*rnd();
      if(!school&&i%2===0)batch.bar([x,z,-.09],[x+lean,z,h],.026,.47);
      const angle=rnd()*Math.PI;
      for(const t of [angle,angle+Math.PI*.5]){
        const s=Math.cos(t)*w,f=Math.sin(t)*w,u=Math.floor(4*rnd())*256;
        const tile=rnd()<.5?[u+3,4,u+253,509]:[u+253,4,u+3,509];
        batch.quad([x-s,z-f,-.13],[x+s,z+f,-.13],[x+s+lean,z+f,h],[x-s+lean,z-f,h],tile,shade*.31,shade);
      }
    }
  }
}

export async function finishGreenhouse(zone,g,world,prog){
  if(!['G','E','U'].includes(zone))return;
  await world.textures(new Set(['g_greenhouse']),prog);
  const map=world.T.g_greenhouse.d;
  let seed=1817;
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const frame=new Batch(zone==='U'),glass=new Batch(zone==='U');
  facade(frame,glass,zone==='E',rnd);
  beds(frame,zone==='E',rnd);
  const opts={map,side:T.DoubleSide,vertexColors:true};
  const solid=frame.mesh(new T.MeshBasicMaterial({...opts,alphaTest:.31,name:'Greenhouse beds'}));
  const windows=glass.mesh(new T.MeshBasicMaterial({...opts,transparent:true,depthWrite:false,forceSinglePass:true,name:'Greenhouse glass'}));
  windows.renderOrder=30;
  g.add(solid,windows);
}
