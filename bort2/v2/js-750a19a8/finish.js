// Close-up assets. Keep moving parts separate, but weld their small details
// into the original draw. Shared level props and the shooting anchors stay intact.
import * as T from 'three';
import {patch} from './world.js';
const TAU=Math.PI*2,clamp=x=>Math.max(0,Math.min(1,x));
let field;
// One deterministic, tileable 128² surface field for the locally modelled props.
// Red is pitting, green patina, blue veneer grain and alpha fine scores.
function surfaces(){
  if(field)return field;
  const size=128,data=new Uint8ClampedArray(size*size*4),A=TAU/size;
  let seed=1207;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const bed=Float32Array.from({length:1024},rand);
  const at=(x,y)=>bed[(x&31)+32*(y&31)],mix=(x,y,a)=>x+(y-x)*a;
  const noise=(x,y)=>{
    const i=Math.floor(x),j=Math.floor(y);
    return mix(mix(at(i,j),at(i+1,j),x-i),mix(at(i,j+1),at(i+1,j+1),x-i),y-j)
  };
  for(let y=0;y<128;y++)for(let x=0;x<128;x++){
    const i=(y*128+x)*4,u=A*x,v=A*y;
    const vein=v+.095*Math.sin(u+.58*Math.sin(v*3))+.028*Math.sin(u*2+v*3)+.013*Math.sin(4*u-v);
    const streak=at(1,y)+at(2,y>>1)-1;
    data[i]=255*rand();
    data[i+1]=255*(.64*noise(x/4,y/4)+.23*noise(x/2,y/2)+.13*rand());
    data[i+2]=136+28*Math.sin(6*vein)+18*Math.sin(21*vein)+23*Math.sin(39*vein)
      -58*Math.pow(.5+.5*Math.sin(15*vein),8)+28*streak+28*(rand()-.5);
    data[i+3]=0
  }
  for(let n=0;n<131;n++){
    const x=rand()*size,y=rand()*size,t=rand()*TAU,L=2+rand()**3*34,strength=65+190*rand();
    for(let j=0;j<L;j++){
      const i=4*((Math.floor(x+Math.cos(t)*j)&127)+128*(Math.floor(y+Math.sin(t)*j)&127))+3;
      data[i]=Math.max(data[i],strength*(1-j/L)*(.5+.5*rand()))
    }
  }
  field=new T.DataTexture(new Uint8Array(data.buffer),size,size);
  field.wrapS=field.wrapT=T.RepeatWrapping;field.magFilter=T.LinearFilter;
  field.generateMipmaps=true;field.minFilter=T.LinearMipmapLinearFilter;field.anisotropy=2;
  field.needsUpdate=true;return field
}
// Exposure rises as high as 40 indoors. The light probes already reflect the
// room, but the outdoor specular cube and sun do not. Compensate only those
// high-energy terms and the small luminous sight inlays, leaving the probe
// diffuse term (including its warm/cool colour changes) intact.
function balance(m,exposure){
  if(!exposure)return;
  const build=m.onBeforeCompile,key=m.customProgramCacheKey();
  m.customProgramCacheKey=()=>key+'ViewExposure';
  m.onBeforeCompile=(s,r)=>{
    build(s,r);s.uniforms.uViewExp=exposure;
    s.fragmentShader=s.fragmentShader
      .replace('#include <common>','#include <common>\nuniform float uViewExp;')
      .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
      float viewGain=1./(1.+1.35*max(0.,uViewExp-1.18));
      reflectedLight.directDiffuse*=viewGain;
      reflectedLight.directSpecular*=viewGain;
      reflectedLight.indirectSpecular*=viewGain;
      totalEmissiveRadiance*=viewGain;`)
  }
}
// Reuse the packed normals and roughness in the sourced PM/M37 maps.
// The remaining props use the channels of the surface field in place of diffuse.
// The fourth colour component stores local wear or a painted sight stencil.
function finishMat(m,sh,style,bolt){
  const atlas=style==='atlas',wood=style==='wood',paint=style==='bar',lamp=style==='lamp',glass=style==='glass';
  if(!atlas)m.map=surfaces();
  m.color.setRGB(1,1,1);m.metalness=atlas?.46:wood?.035:paint?.36:lamp?.48:style==='steel'?.60:.09;
  m.roughness=m.normalMap?1:.49;
  m.envMapIntensity=wood?.86:glass?1.42:1.16;
  patch(m,'dyn',{near:true,sh,occ:wood?.33:.49,ns:atlas?1.07:wood?.65:.74,
    key:atlas?'closeAtlas':wood?'closeWood':'closeDetail',
    vHead:'varying float vWear;uniform float uBolt;'+(atlas?'varying vec2 vSteel;':''),
    vBody:'vWear=vc.a;if(abs(vc.a-.98039)<.003){transformed.z-=uBolt;vWear=.35;}'+(atlas?'vSteel=uv*5.;':''),
    fHead:'varying float vWear;uniform vec3 uFinish;'+(atlas?'varying vec2 vSteel;uniform sampler2D uScuffs;':''),
    uniforms:{uBolt:bolt,uScuffs:{value:surfaces()},uFinish:{value:new T.Vector3(+wood,+paint,glass?-1:+lamp)}},
    fMap:`
      float enamel=step(.995,vWear);
      float scuff=min(vWear,.92)*(1.-enamel);
      ${atlas?`
      vec4 patina=texture2D(uScuffs,vSteel);
      float delta=(max(max(diffuseColor.r,diffuseColor.g),diffuseColor.b)-min(min(diffuseColor.r,diffuseColor.g),diffuseColor.b))/max(.01,max(diffuseColor.r,max(diffuseColor.g,diffuseColor.b)));
      float gunMetal=1.-smoothstep(.24,.55,delta);
      diffuseColor.rgb*=mix(1.68,1.35,gunMetal)*(.75+.37*patina.g+.13*patina.r);
      float salt=patina.a*(.12+.27*scuff)+.016*patina.g;
      diffuseColor.rgb+=gunMetal*(vec3(.028,.033,.039)*(.46+scuff*1.03)+salt);
      `:`
      float wood=uFinish.x,chip=uFinish.y,lamp=max(0.,uFinish.z),glass=max(0.,-uFinish.z);
      float wear=smoothstep(.62,.92,surface.g+.21*surface.r+.16*scuff);
      float scratch=surface.a*(.4+.6*scuff);
      vec3 alloy=vec3(.28,.285,.277);
      float specEdge=scuff*(.32+.42*surface.g)+.1*wear+scratch*.38;
      float vein=.47+surface.b*1.09;
      vec3 base=vC*(.64+.64*surface.g+surface.r*.12);
      vec3 steel=mix(base,alloy,min(.83,specEdge));
      vec3 veneer=vC*vec3(vein,vein*vein,vein*vein)*(.92+.13*surface.r)+vec3(.095,.069,.037)*(scratch+.37*scuff);
      float chipMix=smoothstep(.645,.90,surface.g+.41*scuff+.4*scratch);
      diffuseColor.rgb=mix(mix(steel,veneer,wood),mix(base,alloy*.72,chipMix),chip);
      diffuseColor.rgb*=1.+lamp*(surface.r-.5)*.22;
      diffuseColor.rgb=mix(diffuseColor.rgb,vC*(.68+.09*surface.g),glass);
      `}
      diffuseColor.rgb=mix(diffuseColor.rgb,vC,enamel);
      totalEmissiveRadiance+=vC*enamel*.16;`,
    fRough:`roughnessFactor=clamp(roughnessFactor*.68+.135-.09*scuff+${atlas?'(patina.g-.45)*.17':'(surface.g-.5)*.14'},.29,.73);`,
    fMetal:`${atlas?'metalnessFactor*=gunMetal;':'metalnessFactor+=chip*chipMix*.29;roughnessFactor=mix(roughnessFactor,.127+surface.g*.08,glass);'} metalnessFactor*=1.-enamel;`
  });
  const build=m.onBeforeCompile;
  m.onBeforeCompile=(s,r)=>{
    build(s,r);
    // Fetch packed RG normals and B roughness once. On the sourced guns
    // the second lookup is reserved for close-up scratches and patina.
    if(m.normalMap)s.fragmentShader=s.fragmentShader
      .replace('texture2D(normalMap,vNormalMapUv).xy','packedNormal.xy')
      .replace('texture2D(normalMap,vNormalMapUv).b','packedNormal.b')
      .replace('float roughnessFactor=', 'vec3 packedNormal=texture2D(normalMap,vNormalMapUv).rgb;float roughnessFactor=');
    if(!atlas)s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>','vec4 surface=texture2D(map,vMapUv);')
  }
}
// The authoring dimensions for these close-up fittings use millimetres.
function mesh(source,select,paint){
  const a=source.attributes,n=a.position.count;
  const pos=[],normal=[],uv=[],colors=[],tri=[];
  const vertex=(x,y,z,nx,ny,nz,u,v,r,g,b,w)=>{
    const i=pos.length/3;
    pos.push(x*.001,y*.001,z*.001);normal.push(nx,ny,nz);uv.push(u,v);
    colors.push(r,g,b,w);return i
  };
  const vec=new T.Vector3();
  for(let i=0;i<n;i++){
    const x=1000*a.position.getX(i),y=1000*a.position.getY(i),z=1000*a.position.getZ(i);
    vec.fromBufferAttribute(a.normal,i);
    const idx=i*4,c=a.vc.array;
    const p=paint(i,x,y,z,vec,c[idx],c[idx+1],c[idx+2]);
    vertex(x,y,z,vec.x,vec.y,vec.z,p[4]??a.uv.getX(i),p[5]??a.uv.getY(i),p[0],p[1],p[2],p[3])
  }
  const old=source.index.array;
  for(let j=0;j<old.length;j+=3)if(!select||select(old[j]))tri.push(old[j],old[j+1],old[j+2]);
  // Rear-facing inlaid dots or dark rivets.
  function disc(x,y,z,r,c,wear=255,sides=10){
    const hub=vertex(x,y,z,0,0,-1,.5,.5,...c,wear);
    for(let j=0;j<sides;j++){
      const u=Math.cos(j*TAU/sides),v=Math.sin(j*TAU/sides);
      vertex(x+u*r,y+v*r,z,0,0,-1,.5+u*.002,.5+v*.002,...c,wear);
      tri.push(hub,hub+1+(j+1)%sides,hub+1+j)
    }
  }
  function block(x,y,z,w,h,d,c,wear=0,slope=0){
    const geo=new T.BoxGeometry(w,h,d);geo.rotateX(slope);geo.translate(x,y,z);
    const {position:p,normal:n,uv:q}=geo.attributes,start=pos.length/3;
    for(let i=0;i<p.count;i++)vertex(p.getX(i),p.getY(i),p.getZ(i),n.getX(i),n.getY(i),n.getZ(i),
      .1+q.getX(i)*.08,.1+q.getY(i)*.08,...c,wear);
    for(const id of geo.index.array)tri.push(id+start);
  }
  function shell(rows,section,zAxis=true,closed=false){
    const k=section.length,offset=pos.length/3;
    for(let j=0;j<rows.length;j++){
      const [z,y,r,h,c,w]=rows[j];
      for(let i=0;i<=k;i++){
        const [a,b,nx,ny,edge=0,shade=1]=section[i%k];
        const A=a*r,B=b*h+y,wear=Math.min(245,w+edge);
        const rgb=c.map(x=>x*shade);
        if(zAxis)vertex(A,B,z,nx,ny,0,z/154,i*1.1/k,...rgb,wear);
        else vertex(A,z,-B,nx,0,-ny,z/91,i/k,...rgb,wear);
        if(j&&i){const e=offset+j*(k+1)+i;tri.push(e-k-2,e-k-1,e,e,e-1,e-k-2)}
      }
    }
    if(closed)for(const first of [true,false]){
      const [z,y,r,h,c,w]=rows[first?0:rows.length-1];
      const sign=first?-1:1,start=pos.length/3;
      vertex(0,y,z,0,0,sign,.5,.5,...c,w);
      for(let i=0;i<k;i++){
        const [a,b]=section[i];
        vertex(a*r,b*h+y,z,0,0,sign,.5+a*.17,.5+b*.17,...c,w);
        const l=start+i+1,rn=start+(i+1)%k+1;
        tri.push(start,first?rn:l,first?l:rn)
      }
    }
  }
  function plate(x,y,z,r,c,wear,axis=1,slot=0){
    const n=14,start=pos.length/3;
    // Disc normal points up (1) or to the gun's left/right (±2).
    const put=(u,v,l,t)=>{
      const A=axis===1?x+u:x+l*Math.sign(axis),B=axis===1?y+l:y+u,C=axis===1?z-v:z+v*Math.sign(axis);
      return vertex(A,B,C,axis===1?0:Math.sign(axis),axis===1?1:0,0,.5+.001*u,.5+.001*v,...c.map(x=>x*t),wear)
    };
    put(0,0,.18,1);
    for(let j=0;j<n;j++){
      const u=Math.cos(j*TAU/n),v=Math.sin(j*TAU/n);
      put(r*u,r*v,0,.72);tri.push(start,start+j+1,start+(j+1)%n+1)
    }
    if(slot>0){
      const dark=[11,12,12];
      if(axis===1)block(x,y+.22,z,slot,.26,r*1.8,dark,8);
      else block(x+.21*Math.sign(axis),y,z,.3,slot,r*1.8,dark,255,.37)
    }
  }
  // A short, fine stencil on the receiver. The local +X face is visible
  // during a reload. The pieces all belong to the existing metal mesh.
  function mark(x,y,z,strokes,c,t=.54){
    for(const [a,b,u,v] of strokes){
      const length=Math.hypot(u-a,v-b),dy=t*(u-a)/(length*2),dz=t*(v-b)/(length*2);
      const start=pos.length/3;
      for(const [r,s,w,h] of [[a-dz,b+dy,0,0],[u-dz,v+dy,1,0],[u+dz,v-dy,1,1],[a+dz,b-dy,0,1]])
        vertex(x,y+s,z-r,1,0,0,.45+.002*w,.42+.003*h,...c,255);
      tri.push(start,start+2,start+1,start,start+3,start+2)
    }
  }
  function done(){
    const g=new T.BufferGeometry(),attr=(key,array,size,normalized=false)=>g.setAttribute(key,new T.BufferAttribute(array,size,normalized));
    attr('position',new Float32Array(pos),3);attr('uv',new Float32Array(uv),2);
    attr('normal',Int8Array.from(normal,x=>Math.round(127*x)),3,true);
    attr('vc',new Uint8Array(new Uint8ClampedArray(colors).buffer),4,true);
    g.setIndex(tri);g.computeBoundingSphere();return g
  }
  return {done,disc,block,shell,plate,mark}
}
const pearl=[121,117,95],amber=[127,76,38];
const circle=n=>Array.from({length:n},(_,i)=>{
  const u=Math.cos(i*TAU/n),v=Math.sin(i*TAU/n);return [u,v,u,v]
});
function imported(src,name){
  const pistol=name==='pistol'||name==='mag'||name==='slide';
  const g=mesh(src,null,(i,x,y,z,n)=>{
    const flat=Math.max(Math.abs(n.x),Math.abs(n.y),Math.abs(n.z));
    let w=14+Math.min(72,420*(1-flat)),l=128;
    if(pistol){
      if(name==='slide'){
        if(y>15&&y<22.2)w+=42;
        if(z<-25&&Math.abs(x)>10)w+=35;
        if(y<0)l=114;
      }else if(y<-18&&Math.abs(x)>9)l=145;
    }else{
      if(y>100&&Math.abs(x)>10)w+=51;
      if(y<68&&z<27)l=116;
      if(z>200&&name==='m37')l=112;
    }
    return [l,l,l,Math.min(w,212)]
  });
  if(name==='slide'){
    for(const s of [-1,1])g.disc(3.1*s,23.38,-35.8,.77,pearl);
    g.disc(0,23.25,89.52,.64,amber);
    // Indexing witness mark on the slide.
    g.plate(12.55,7.6,13.4,1.23,[95,35,19],255,2);
  }else if(name==='m37'){
    g.disc(0,113.5,513.25,1.38,amber);
    const ink=[24,23,22],nickel=[67,67,63];
    for(const s of [1,-1]){
      const x=s>0?13.69:-15.15;
      g.plate(x,75,171,2.85,ink,255,s*2);
      g.plate(x+s*.18,75,171,2.37,nickel,255,s*2,.75);
      g.plate(x,95,67,2,ink,255,s*2);
      g.plate(x+s*.2,95,67,1.6,nickel,255,s*2);
    }
    // Two shallow, stamped digits, visible only while handling the receiver.
    for(const z of [89,93.1]){
      for(const y of [77,79.4,81.8])g.block(13.52,y,z,.33,.61,3.1,ink,255);
      g.block(13.52,78.2,z+1.24,.33,2.24,.6,ink,255);
      g.block(13.52,80.6,z-1.24,.33,2.24,.6,ink,255)
    }
    g.block(13.52,84.5,99,.33,.57,26,ink,255);
    g.block(13.52,74.6,99,.33,.57,26,ink,255);
    g.plate(13.5,79.35,106.2,2.85,ink,255,2);
    g.plate(13.71,79.35,106.2,1.93,nickel,255,2);
  }
  return g.done()
}
function rifle(src,mat,mag){
  if(mat==='walnut'){
    // Three solid, contoured pieces replace the squared butt and hand guards.
    const g=mesh(src,i=>src.attributes.position.getZ(i)>-.102&&src.attributes.position.getZ(i)<.1,
      (i,x,y,z,n)=>[57,35,24,Math.abs(n.y)>.8?135:36,y/74,(z+x*.65)/68]);
    const rect=[
      [1,.45,1,0,8],[.96,.74,.95,.30,28],[.78,.93,.64,.76,31],[.45,1,.23,.97,10],
      [-.45,1,-.23,.97,10],[-.78,.93,-.64,.76,31],[-.96,.74,-.95,.30,28],[-1,.45,-1,0,8],
      [-1,-.46,-1,0,5],[-.94,-.79,-.90,-.43,12],[-.74,-.96,-.47,-.88,16],
      [-.39,-1,-.08,-1],[.39,-1,.08,-1],[.74,-.96,.47,-.88,16],[.94,-.79,.90,-.43,12],[1,-.46,1,0,5]
    ];
    const a=[61,40,27],b=[53,33,21],c=[36,22,13];
    g.shell([[-345,-33,18,54,c,18],[-340,-32,17.8,54,b,105],[-312,-26,17.6,52,a,48],
      [-226,-7,16.5,38,a,44],[-162,6.6,15.8,27,b,52],[-123,12,15.1,23,a,83],[-107,13,14.8,23,c,20]],rect,true,true);
    g.shell([[154,19,18,15,c,0],[162,17,20.4,17,b,63],[181,16,21,18,a,20],
      [229,15.5,21.5,18.5,b,44],[282,17,21,17,a,82],[310,19,18.6,15,b,60],[321,20,17.3,13.6,c,0]],rect,true,true);
    g.shell([[169,52,11.7,13.3,c,0],[175,52,13.2,15,b,71],[186,52.4,14,16.6,a,10],
      [228,52,14.1,16.6,b,64],[268,52,14,16.4,b,33],[294,52,13.9,15.7,a,43],[304,52,12,13.4,c,0]],rect,true,true);
    return g.done()
  }
  const g=mesh(src,null,(i,x,y,z,n,r,gr,bl)=>{
    if(mat==='plain')return [13,14,14,4,z/95,(x+y)/63];
    let b=r*.53,w=12;
    const curve=1-Math.max(Math.abs(n.x),Math.abs(n.y),Math.abs(n.z));
    if(!mag&&(r===83||r===86)&&x<-15.8&&y>=36.9&&y<=47.7&&z>=51.9&&z<=68.1){
      b=43;w=250;
    }else{
      w+=Math.min(73,curve*237);
      if(!mag&&y>=33.9&&y<=61.8&&z>=-103.1&&z<=118.1){
        // Rolled ridge tops catch wear, the lower part of each rib keeps its bluing.
        const ridge=z>=-77.1&&z<=82.1&&Math.abs((z+72.5)-30*Math.round((z+72.5)/30))<5;
        if(ridge){b=32;w+=19}
        if(z< -102.9&&y>44)w+=48;
        if(y<39){b=23;w*=.48}
      }
      if(!mag&&z>99&&z<160&&y>66)w+=82;
      if(mag&&Math.abs(x)>13){b=36;w+=57}
    }
    return [b*.96,b,b*1.035,w,mag?y/137:z/173,mag?(x+z)/103:(x+y*.8)/102]
  });
  if(!mag&&mat==='steel'){
    // The bolt handle, its stem and carrier share the same vertex displacement.
    const bright=[58,60,61],dark=[18,19,19],steel=[39,40,40];
    g.block(-17.14,41.65,-13.2,1.08,10.5,29.6,dark);
    g.block(-18.15,41.65,77.3,.63,8.65,45,steel,250);
    g.block(-18.51,44.45,77.3,.34,.56,45,bright,250);
    for(const side of [-1,1]){
      g.disc(5.0*side,81.7,97.37,1.26,pearl);
      g.block(6.6*side,72,131.2,2.5,5.4,7.2,steel,64,.207);
      for(let j=0;j<6;j++)g.block((j%2?.66:1.38)*side,78.61-j*1.39,108.6+j*6.7,4.1-j%2*1.56,.28,.94,bright,84,.207);
      g.block(5.94*side,33.7,-71,.95,.83,53,dark,6);
      // Upper handguard ferrules.
      for(const z of [167,309])g.block(side*12,50,z,2.6,24,6,steel,66)
    }
    for(const z of [167,309])g.block(0,63,z,23.7,2.5,6,steel,82);
    g.block(0,56,163,22,21,13,dark,11);
    g.block(0,55,311,21,19,12,dark,11);
    g.disc(0,83.57,510.9,1.20,amber);
    for(let j=0;j<4;j++)g.block(0,42.5+2.2*j,-110.05,8,.6,.6,steel,40);
    // An arsenal proof and a faded rack number.
    g.mark(16.88,16,107,[[0,0,12,0],[0,0,6,10],[6,10,12,0],[6,1.6,6,7],[4,4.8,6,7],[6,7,8,4.8]],bright,.72);
    const two=[[0,4,1,5],[1,5,3.3,5],[3.3,5,3.3,3],[3.3,3,0,.2],[0,.2,3.7,.2]];
    g.mark(16.88,18,90,two,[56,55,49],.68);g.mark(16.88,18,85,two,[56,55,49],.68);
    // Top tang over the stock, with a slotted screw.
    g.block(0,34.6,-126,10.3,2,36,dark,24,-.04);
    g.plate(0,35.02,-143.95,5.16,dark,29);
    g.plate(0,35.42,-138.4,3.96,[12,12,13],3);
    g.plate(0,35.69,-138.4,3.25,[42,44,45],84,1,.90);
  }
  return g.done()
}
function bar(src){
  const g=mesh(src,null,(i,x,y,z,n)=>{
    const k=clamp((Math.abs(y)-220)/160);
    const lip=clamp((z-66)/21)+clamp((-165-y)/33);
    const worn=clamp((.20+.26*k+.38*lip+.27*Math.abs(n.x))**1.35);
    const v=clamp(lip);
    return [67-v*4,22+39*v,15+42*v,215*worn,(y+.71*z)/94,(x*.89+z)/59]
  });
  // Rubber wrapping and faded brass-coloured bands at the upper grip.
  const C=circle(12),a=[18,17,15],b=[27,26,24],d=[68,47,25];
  g.shell([[95,0,10.2,10.2,a,1],[96,0,11.5,11.5,b,5],[133,0,11.5,11.5,a,0],[135,0,10.1,10.1,b,5]],C,false);
  for(let j=0;j<4;j++){
    const y=97+9*j,c=j===3?d:b;
    g.shell([[y,0,11.35,11.35,a,1],[y+1,0,12,12,c,16],[y+6,0,12,12,c,27],[y+7,0,11.35,11.35,a,4]],C,false)
  }
  return g.done()
}
function lamp(src){
  return mesh(src,null,(i,x,y,z,n,r,gr,b)=>{
    const polished=z< -67||z>85||Math.abs(z-65)<1||Math.abs(z-48)<2;
    const w=polished?102:Math.abs(n.z)>.7?58:13,v=r<40?r*.92:r;
    return r>60?[r,gr,b,24,z/72,(x+y)/60]:[v*.92,v*.98,v,w,z/89,(x+y)/56]
  }).done()
}
function other(src,name,mat){
  if(name==='cart'){
    const g=mesh(src,null,(i,x,y,z,n)=>[80,18,12,4,z/69,(x+y)/87]);
    const gold=[83,64,34],patina=[55,38,22],C=circle(12);
    g.shell([[-25.3,0,11.1,11.1,patina,17],[-24.0,0,11.1,11.1,gold,99],[-23.9,0,10.43,10.43,patina,42],[-15.2,0,10.43,10.43,gold,75],[-14.8,0,10.18,10.18,gold,29]],C);
    g.disc(0,0,-25.33,11.13,gold,41,12);g.disc(0,0,-25.42,3.2,patina,14);g.disc(0,0,-25.45,2.62,[86,79,61],51);
    return g.done()
  }
  const g=mesh(src,null,(i,x,y,z,n,r,gr,b)=>{
    if(mat==='linen'){
      const k=1-.77*clamp((y-297)/35);
      return [r*k,gr*k,b*k,0,y/71,(x+z)/57]
    }
    if(mat==='glassd'){
      const k=.6+.3*Math.abs(n.y)+.4*clamp((y-165)/45);
      return [r*.78*k,gr*.97*k,b*k,10,y/132,(x+z)/118]
    }
    return [r*.82,gr*.82,b*.75,0,y/93,(x+z)/66]
  });
  if(name==='bottleG'&&mat==='plain'){
    const C=circle(20),a=[38,39,26],b=[81,69,45];
    for(const [y,h,rgb] of [[59,4,a],[66,1.25,b],[118,1.5,a],[122,4,a]]){
      g.shell([[y,0,37.24,37.24,rgb,1],[y+h,0,37.24,37.24,rgb,1]],C,false)
    }
  }
  return g.done()
}
export function finish(view){
  if(view._finished)return;
  view._finished=true;
  balance(view.hr.m.material,view.exposure); // Shared by both arms and pickup hands.
  const cache=new Map(),bolt={value:0},rest={value:0};
  view.bolt=z=>{bolt.value=Math.max(0,Math.min(.081,z))};
  const dress=(name,group,active=false)=>{
    if(!group)return;
    group.traverse(m=>{
      if(!m.isMesh)return;
      const mat=m.material.name,id=name+'/'+mat;
      let style,g=cache.get(id);
      if(name==='pistol'||name==='slide'||name==='mag'||name==='m37'||name==='m37p'){
        style='atlas';g??=imported(m.geometry,name)
      }else if(name==='ak'||name==='akmag'){
        style=mat==='walnut'?'wood':mat==='steel'?'steel':'other';
        g??=rifle(m.geometry,mat,name==='akmag')
      }else if(name==='crowbar'){style='bar';g??=bar(m.geometry)}
      else if(name==='torch'){style='lamp';g??=lamp(m.geometry)}
      else if(name==='cart'||name==='bottleG'||name==='molotov'){style=mat==='glassd'?'glass':'other';g??=other(m.geometry,name,mat)}
      else return;
      if(!cache.has(id))cache.set(id,g);
      m.geometry=g;
      finishMat(m.material,view.sh,style,active&&name==='ak'?bolt:rest);
      balance(m.material,view.exposure)
    });
    return group
  };
  for(const [key,o] of [['pistol',view.body],['slide',view.slide],['mag',view.mag],['torch',view.tor],['crowbar',view.bar],['cart',view.cart]])dress(key,o,true);
  for(const [key,name,mv] of [['shotgun','m37','m37p'],['rifle','ak','akmag']]){
    const l=view.long3[key];
    if(l){dress(name,l.g.children[0],true);dress(mv,l.mv,true)}
  }
  const make=view.prop;
  view.prop=name=>dress(name,make(name))
}

