// Use the existing label quads. The imported atlas has only two stencils and one shelf.
import * as T from 'three';
const names=['ПЕРЕВЯЗКА','ПЛАЗМА','БИНТЫ','РАСТВОРЫ','ШИНЫ','АПТЕЧКИ','МАСКИ','ПЕРЧАТКИ','МЕДИКАМЕНТЫ','БЕЛЬЁ','ИНСТРУМЕНТ','ХРУПКОЕ'];
const inks=['#9a4334','#356372','#586f43','#a76b31','#476871','#643d37'];
let atlas;
function makeAtlas(){
  const c=document.createElement('canvas');c.width=c.height=512;
  const x=c.getContext('2d');
  let seed=32;const rng=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  for(let i=0;i<12;i++){
    const ox=i%2*256,oy=(i>>1)*48;
    x.save();x.translate(ox+5,oy+4);
    const sticker=i%3===1;
    if(sticker){x.fillStyle='#ddcfaa';x.fillRect(0,0,246,40)}
    const ink=inks[i%6];
    x.fillStyle=sticker?ink:i%3?'#d6af66':'#e9e4cd';x.fillRect(5,16,22,8);x.fillRect(12,9,8,22);
    x.font='900 29px Arial';x.fillText(names[i],34,30,174);
    x.font='bold 13px monospace';x.fillText('04',219,17);x.fillText(String(i+21),219,32);
    x.fillRect(211,6,2,29);
    for(let j=0;j<270;j++)x.clearRect(rng()*244,rng()*40,1+rng()*2,rng()*2);
    x.restore()
  }
  // Eight arrangements: faded cardboard sleeves, glass bottles and folded gauze.
  for(let i=0;i<8;i++){
    x.save();x.translate(i%2*256,288+(i>>1)*56);
    x.beginPath();x.rect(3,3,250,50);x.clip();
    for(let left=6;left<236;){
      const w=14+Math.floor(rng()*15),h=20+Math.floor(rng()*28);
      const ink=inks[Math.floor(rng()*6)];
      if(rng()<.24){
        x.fillStyle='#51331c';x.beginPath();x.roundRect(left,55-h,w,h-4,[5,5,2,2]);x.fill();
        x.fillStyle='#857156';x.fillRect(left+w*.2,50-h,w*.6,6);
        x.fillStyle='#eee4cb';x.fillRect(left+w*.2,50-h,w*.6,2);
        x.fillStyle='#fff6';x.fillRect(left+3,58-h,2,h*.76);
        x.fillStyle='#e2d7bf';x.fillRect(left,64-h,w,h*.45);
      }else{
        x.fillStyle=['#d0cbb6','#a49f88','#eef1e0','#c3c6b3'][i%4];x.fillRect(left,51-h,w,h);
        x.fillStyle=ink;x.fillRect(left,51-h+(i%3)*4,w,7);x.fillRect(left+2,46,w-4,2);
        x.fillStyle='#5a5447';for(let j=0;j<3;j++)x.fillRect(left+3,69-h+j*3,w-6-j,1);
        x.fillStyle=ink;x.fillRect(left+w-6,61-h,3,3);
        x.fillStyle='#0004';x.fillRect(left,51-h,3,h);
        x.fillStyle='#fff6';x.fillRect(left+3,51-h,1,h);
      }
      const sh=x.createLinearGradient(left,0,left+w,0);
      sh.addColorStop(0,'#1f160c77');sh.addColorStop(.36,'#33271a08');sh.addColorStop(1,'#2e271974');
      x.fillStyle=sh;x.fillRect(left,50-h,w,h+2);
      left+=w+1+(rng()<.14?12:0);
    }
    x.globalCompositeOperation='source-atop';
    const shade=x.createLinearGradient(0,0,0,52);
    shade.addColorStop(0,'#211e19bd');shade.addColorStop(.46,'#362a1b17');shade.addColorStop(.8,'#3826140a');shade.addColorStop(1,'#110f0c99');
    x.fillStyle=shade;x.fillRect(0,0,256,56);
    for(let j=0;j<770;j++){x.fillStyle=rng()<.5?'#edeace30':'#100c0a33';x.fillRect(rng()*256,rng()*56,1,1)}
    x.restore()
  }
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=2;return t
}

// The clinic's pressed-steel cases have a bevelled body and two thin ribs.
// Repaint each complete case before the BVH changes the triangle order.
export function casePaint(g){
  const palette=[[1,1,1],[1.32,1.08,.98],[.94,1.03,1.35],[1.21,1.22,1.41],[1.18,.9,.91],[.92,1.1,1.14],[1.38,1.23,1.05]];
  const {position:p,vc}=g.attributes,ix=g.index.array,block=36*3;
  function bounds(start){
    const b=new T.Box3(),q=new T.Vector3();
    for(let k=0;k<block;k++)b.expandByPoint(q.fromBufferAttribute(p,ix[start+k]));
    return b
  }
  for(let i=0,n=0;i+3*block<=ix.length;i+=block){
    const b=bounds(i),lo=bounds(i+block),hi=bounds(i+block*2);
    const rib=r=>r.max.y-r.min.y<.055&&r.min.y>b.min.y&&r.max.y<b.max.y&&Math.abs(r.min.x-b.min.x)<.02&&Math.abs(r.max.z-b.max.z)<.02;
    if(b.max.y-b.min.y<.21||!rib(lo)||!rib(hi))continue;
    const tint=palette[(n++*3+Math.round(Math.abs(b.min.z)*3))%palette.length];
    for(const j of new Set(ix.subarray(i,i+3*block))){
      for(let c=0;c<3;c++)vc.array[j*4+c]=Math.min(255,Math.round(vc.array[j*4+c]*tint[c]))
    }
    i+=2*block
  }
  return g
}

export function supplies(mesh){
  const g=mesh.geometry,{uv,position:p}=g.attributes,ix=g.index.array;
  const plain=[],marked=[],labels=[],seen=new Set();
  // The top left and bottom right atlas coordinates identify the original decals.
  for(let i=0;i<ix.length;i+=3){
    const ids=[ix[i],ix[i+1],ix[i+2]];
    const x=Math.round(2048*Math.min(...ids.map(j=>uv.getX(j))));
    const y=Math.round(2048*(1-Math.max(...ids.map(j=>uv.getY(j)))));
    const box=(x===771||x===1181)&&y===581;
    if(!box&&!(x===1546&&y===1535)){plain.push(...ids);continue}
    marked.push(...ids);
    // All four corners of each quad share range extrema.
    const mid=axis=>(Math.min(...ids.map(j=>p[axis](j)))+Math.max(...ids.map(j=>p[axis](j))))*.5;
    const center=[mid('getX'),mid('getY'),mid('getZ')];
    if(!labels.length||labels.at(-1).key!==center.map(t=>t.toFixed(2)).join(',')){
      labels.push({key:center.map(t=>t.toFixed(2)).join(','),ids:[],box,x,y,center})
    }
    labels.at(-1).ids.push(...ids)
  }
  if(!marked.length)return;
  let crate=0,row=0;
  for(let i=0;i<labels.length;){
    const a=labels[i],{center:[x,y,z]}=a;
    // The exporter emits four consecutively labelled sides per intact crate.
    let faces=1;
    if(a.box&&labels[i+3]?.box){
      const q=labels.slice(i,i+4);
      const near=f=>f.box&&Math.abs(f.center[1]-y)<.025&&Math.hypot(f.center[0]-x,f.center[2]-z)<1.25;
      if(q.every(near))faces=4;
      else if(q.slice(0,3).every(near))faces=3
    }
    const n=a.box?((crate++*5+Math.floor(Math.abs(z+x)*.53))%12):row++*3%8;
    for(const f of labels.slice(i,i+faces))for(const j of f.ids){
      if(seen.has(j))continue;seen.add(j);
      const right=uv.getX(j)*2048>f.x+8,down=(1-uv.getY(j))*2048>f.y+8;
      const xx=n%2*256+(right?251:5),yy=f.box?(n>>1)*48+(down?44:4):288+(n>>1)*56+(down?52:4);
      uv.setXY(j,xx/512,1-yy/512)
    }
    i+=faces
  }
  const m=mesh.material,alt=m.clone();
  alt.map=atlas??=makeAtlas();alt.onBeforeCompile=m.onBeforeCompile;alt.customProgramCacheKey=m.customProgramCacheKey;
  g.setIndex(plain.concat(marked));g.addGroup(0,plain.length,0);g.addGroup(plain.length,marked.length,1);
  mesh.material=[m,alt]
}
