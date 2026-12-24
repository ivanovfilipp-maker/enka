// Loads the baked district (geometry, instances, grids) and draws only what the camera can see.
import * as THREE from 'three';
const GROUND=new Set(['asphalt','yard','path_asph','path','paver_grey','paver_red','paver_fig','r23asphalt','r23pave','rub_track','rub_navy']);
const LEAF=new Set(['leaves2','plants']);
const DECAL_ORDER={sandedge:1,gdec:2,road2:3,joints:4,marking:5,decals:6,litter:7,chalk:8};
export const uni={uTime:{value:0},uNoise:{value:null},uWet:{value:1},uPlayer:{value:new THREE.Vector3()}};

// Textures, meshes and maps travel in three packs: [u32 header length][JSON {name:[offset,length]}][data]
const pack=new Map();
export async function loadPacks(list,prog){await Promise.all(list.map(async u=>{const b=await fetchBytes(u,prog),n=new DataView(b).getUint32(0,true),h=JSON.parse(new TextDecoder().decode(new Uint8Array(b,4,n)));for(const k in h)pack.set(k,new Uint8Array(b,4+n+h[k][0],h[k][1]))}))}
export const dropPacks=()=>pack.clear();
export const getJSON=async u=>JSON.parse(new TextDecoder().decode(await fetchBytes(u)));
const unzip=u=>u[0]===0x1f&&u[1]===0x8b?new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer():u.slice().buffer;
export async function fetchBytes(url,onBytes){
  if(pack.has(url))return unzip(pack.get(url));
  const r=await fetch(url);if(!r.ok)throw new Error(url+' '+r.status);
  if(!r.body){const b=await r.arrayBuffer();onBytes?.(b.byteLength);return b}
  const rd=r.body.getReader(),parts=[];let n=0;
  for(;;){const{done,value}=await rd.read();if(done)break;parts.push(value);n+=value.length;onBytes?.(value.length)}
  const out=new Uint8Array(n);let o=0;for(const p of parts){out.set(p,o);o+=p.length}
  return out.buffer;
}
export async function loadTex(renderer,url,{srgb=true,max=4096,aniso=4,repeat=true,flip=false}={},onBytes){
  const buf=await fetchBytes(url,onBytes);
  const blob=new Blob([buf],{type:'image/webp'});
  const opt={premultiplyAlpha:'none',colorSpaceConversion:'none'};if(flip)opt.imageOrientation='flipY';
  let bmp=await createImageBitmap(blob,opt).catch(()=>createImageBitmap(blob));
  if(Math.max(bmp.width,bmp.height)>max){
    const k=max/Math.max(bmp.width,bmp.height);
    const small=await createImageBitmap(blob,{...opt,resizeWidth:Math.max(4,Math.round(bmp.width*k)),resizeHeight:Math.max(4,Math.round(bmp.height*k)),resizeQuality:'high'});
    bmp.close();bmp=small;
  }
  const t=new THREE.Texture(bmp);t.flipY=false;t.colorSpace=srgb?THREE.SRGBColorSpace:THREE.NoColorSpace;
  if(repeat)t.wrapS=t.wrapT=THREE.RepeatWrapping;
  t.anisotropy=aniso;t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;t.needsUpdate=true;
  const sz={width:bmp.width,height:bmp.height};renderer.initTexture(t);bmp.close();t.image=sz;   // free the decoded copy at once
  return t;
}
function noiseTex(){
  const n=256,d=new Uint8Array(n*n*4),r=[];let s=7;const R=()=>(s=(s*16807)%2147483647)/2147483647;
  for(let o=0;o<4;o++){const g=8<<o,a=new Float32Array(g*g);for(let i=0;i<g*g;i++)a[i]=R();r.push([g,a])}
  for(let c=0;c<4;c++)for(let y=0;y<n;y++)for(let x=0;x<n;x++){let v=0,am=.5;
    for(let o=0;o<4;o++){const[g,a]=r[(o)%4],fx=x/n*g+c*3,fy=y/n*g+c*5,ix=fx|0,iy=fy|0,u=fx-ix,w=fy-iy,U=u*u*(3-2*u),V=w*w*(3-2*w),q=(i,j)=>a[(j%g)*g+i%g];
      v+=am*((q(ix,iy)*(1-U)+q(ix+1,iy)*U)*(1-V)+(q(ix,iy+1)*(1-U)+q(ix+1,iy+1)*U)*V);am*=.5}
    d[(y*n+x)*4+c]=v/.9375*255}
  const t=new THREE.DataTexture(d,n,n);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t;
}
export function patch(m,kind){
  m.onBeforeCompile=s=>{
    Object.assign(s.uniforms,uni);
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute float aAo;varying float vAo;varying vec3 vW;uniform float uTime;')
      .replace('#include <begin_vertex>',`#include <begin_vertex>
        vAo=aAo;
        ${kind==='leaf'?`{vec3 o=vec3(0.);
          #ifdef USE_INSTANCING
          o=instanceMatrix[3].xyz;
          #endif
          float h=max(position.y,0.);float w=sin(uTime*1.3+o.x*.31+o.z*.23+position.x*.7)*.018*h+sin(uTime*4.1+position.x*3.+position.z*2.3)*.011*min(h,2.);transformed.x+=w;transformed.z+=w*.6;}`:''}`)
      .replace('#include <project_vertex>',`#include <project_vertex>
        {vec4 wp=vec4(transformed,1.);
        #ifdef USE_INSTANCING
        wp=instanceMatrix*wp;
        #endif
        vW=(modelMatrix*wp).xyz;}`);
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying float vAo;varying vec3 vW;uniform sampler2D uNoise;uniform float uWet;float gWet;')
      .replace('#include <map_fragment>',`#include <map_fragment>
        gWet=0.;
        diffuseColor.rgb*=vAo;
        ${kind==='ground'||kind==='roaddecal'?`{vec2 q=vW.xz;float a=texture2D(uNoise,q*.011).r*.6+texture2D(uNoise,q*.043).g*.4;float b=texture2D(uNoise,q*.31).b;
          float damp=smoothstep(.40,.62,a+b*.12)*uWet;float pud=smoothstep(.605,.66,a+b*.05)*uWet;
          diffuseColor.rgb*=mix(1.,.62,damp);gWet=max(damp*.45,pud);}`:''}
        ${kind==='solid'||kind==='wall'?`{float g=texture2D(uNoise,vec2(vW.x+vW.z,vW.y*.35)*.11).r*.6+texture2D(uNoise,vec2(vW.x-vW.z,vW.y*1.2)*.027).g*.4;
          diffuseColor.rgb*=mix(1.,.72+g*.42,.7);float lo=smoothstep(1.4,0.,vW.y);diffuseColor.rgb*=1.-lo*.28*(.4+g);}`:''}
        ${kind==='grass'?`{float g=texture2D(uNoise,vW.xz*.021).r;float g2=texture2D(uNoise,vW.xz*.17).g;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.4,.5,.1)))*vec3(1.22,1.02,.58),smoothstep(.35,.7,g*.7+g2*.35)*.75);diffuseColor.rgb*=.62+g2*.5;}`:''}
        ${kind==='leaf'?`{float g=texture2D(uNoise,vW.xz*.013).g;float l=dot(diffuseColor.rgb,vec3(.3,.6,.1));diffuseColor.rgb=mix(diffuseColor.rgb,l*vec3(1.28,1.02,.55),smoothstep(.3,.75,g)*.55);diffuseColor.rgb*=.86;}`:''}`)
      .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.07,gWet);')
      .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n#ifdef USE_NORMALMAP_TANGENTSPACE\nnormal=normalize(mix(normal,nonPerturbedNormal,clamp(gWet*1.1,0.,1.)));\n#endif')
      ;
    if(kind==='leaf')s.fragmentShader=s.fragmentShader.replace('#include <lights_fragment_begin>',`#include <lights_fragment_begin>
        #if NUM_DIR_LIGHTS > 0
        {float bk=max(0.,dot(-geometryNormal,directionalLights[0].direction));reflectedLight.directDiffuse+=directionalLights[0].color*bk*diffuseColor.rgb*vec3(.9,1.,.4)*.22;}
        #endif`);
  };
  m.customProgramCacheKey=()=>'w'+kind;
}
export class World{
  constructor(scene,renderer,q){this.scene=scene;this.r=renderer;this.q=q;this.mats={};this.chunks=[];this.types=[];this.group=new THREE.Group();scene.add(this.group);uni.uNoise.value=noiseTex()}
  async load(base,prog){
    const[idx,mats]=await Promise.all([getJSON(base+'world/world.json'),getJSON(base+'world/materials.json')]);
    const bin=await fetchBytes(base+'world/world.bin.gz',prog);this.idx=idx;this.bin=bin;this.matInfo=mats;
    const names=Object.keys(mats),need=new Map();
    for(const n of names){need.set(n,1);if(mats[n].n)need.set(mats[n].n,0)}
    const list=[...need],tex={};let k=0;
    const work=async()=>{while(k<list.length){const[n,c]=list[k++];tex[n]=await loadTex(this.r,base+'tex/'+n+'.webp',{srgb:!!c,max:this.q.texMax,aniso:c?this.q.aniso:2},prog)}};
    await Promise.all([work(),work(),work(),work()]);
    for(const n of names){const i=mats[n],dec=i.a==='BLEND',leaf=LEAF.has(n);
      const m=new THREE.MeshStandardMaterial({map:tex[n],normalMap:i.n?tex[i.n]:null,roughness:n.startsWith('window')||n==='glass2'?.16:Math.min(1,i.ro),metalness:0,side:i.ds||leaf?THREE.DoubleSide:THREE.FrontSide});
      if(leaf){m.alphaTest=.42;m.envMapIntensity=.75}
      if(n.startsWith('window')||n==='glass2'||n==='r23vitrine'){m.envMapIntensity=1.25;m.roughness=.14}
      if(dec){m.transparent=true;m.depthWrite=false;m.polygonOffset=true;m.polygonOffsetFactor=-1-(DECAL_ORDER[n]||0)*.4;m.polygonOffsetUnits=-2}
      if(m.normalMap)m.normalScale.set(1.15,1.15);
      patch(m,GROUND.has(n)?'ground':n==='road2'?'roaddecal':n==='grass2'?'grass':leaf?'leaf':n.startsWith('wall')||['balcony','brick','plaster','concrete','trims','r23concrete'].includes(n)?'wall':'plain');
      m.name=n;this.mats[n]=m}
    this.build();
  }
  geo(d){
    const g=new THREE.BufferGeometry(),b=this.bin;
    const p=new THREE.InterleavedBuffer(new Int16Array(b,d.p,d.v*4),4);g.setAttribute('position',new THREE.InterleavedBufferAttribute(p,3,0,true));
    const n=new THREE.InterleavedBuffer(new Int8Array(b,d.n,d.v*4),4);g.setAttribute('normal',new THREE.InterleavedBufferAttribute(n,3,0,true));g.setAttribute('aAo',new THREE.InterleavedBufferAttribute(n,1,3,true));
    g.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(b,d.u,d.v*2),2));
    g.setIndex(new THREE.BufferAttribute(d.b?new Uint32Array(b,d.x,d.i):new Uint16Array(b,d.x,d.i),1));
    g.boundingSphere=new THREE.Sphere(new THREE.Vector3(),1.733);g.boundingBox=new THREE.Box3(new THREE.Vector3(-1,-1,-1),new THREE.Vector3(1,1,1));return g;
  }
  build(){
    for(const d of this.idx.tiles){
      const m=new THREE.Mesh(this.geo(d),this.mats[d.m]);m.position.fromArray(d.c);m.scale.setScalar(d.r);m.matrixAutoUpdate=false;m.updateMatrix();
      const dec=this.matInfo[d.m].a==='BLEND';m.receiveShadow=true;m.castShadow=!dec&&!GROUND.has(d.m)&&d.m!=='grass2';if(dec)m.renderOrder=10+(DECAL_ORDER[d.m]||0);
      this.group.add(m);this.chunks.push(m)}
    const T=new THREE.Matrix4();
    for(const e of this.idx.inst){
      const W=new Float32Array(this.bin,e.w,e.c*12),M=new Float32Array(e.c*16),C=new Float32Array(e.c*4);
      for(let i=0;i<e.c;i++){const o=i*12,q=i*16;for(let k=0;k<4;k++){M[q+k*4]=W[o+k*3];M[q+k*4+1]=W[o+k*3+1];M[q+k*4+2]=W[o+k*3+2]}M[q+15]=1;
        const s=Math.hypot(W[o],W[o+1],W[o+2]);C[i*4]=W[o+9];C[i*4+1]=W[o+10]+e.h*s*.5;C[i*4+2]=W[o+11];C[i*4+3]=e.rad*Math.max(s,Math.hypot(W[o+3],W[o+4],W[o+5]))*1.05}
      const veg=e.g==='Vegetation',tree=veg&&e.h>4,t={e,M,C,tree,lods:[]};
      // distances where each level starts
      const n=e.lod.length;t.dist=tree?(n===3?[0,this.q.treeNear,this.q.treeFar]:[0,this.q.treeFar]):n===2?[0,this.q.propFar]:n===3?[0,20,60]:[0];
      t.max=tree?420:e.h>3?260:veg?120:e.h>1.4?150:95;t.max*=this.q.draw;
      for(const prims of e.lod){
        const L={n:0,arr:new Float32Array(e.c*16),mesh:[]};L.at=new THREE.InstancedBufferAttribute(L.arr,16);L.at.setUsage(THREE.DynamicDrawUsage);
        for(const d of prims){const g=this.geo(d);
          // move the unit-cube quantisation into the instance matrices' space through a baked child matrix: rescale geometry in shader-free way
          const pos=new Float32Array(d.v*3),q=new Int16Array(this.bin,d.p,d.v*4);for(let i=0;i<d.v;i++){pos[i*3]=q[i*4]/32767*d.r+d.c[0];pos[i*3+1]=q[i*4+1]/32767*d.r+d.c[1];pos[i*3+2]=q[i*4+2]/32767*d.r+d.c[2]}
          g.setAttribute('position',new THREE.BufferAttribute(pos,3));
          const im=new THREE.InstancedMesh(g,this.mats[d.m],1);im.instanceMatrix=L.at;im.count=0;im.frustumCulled=false;im.castShadow=!(veg&&!tree)||true;im.receiveShadow=true;im.matrixAutoUpdate=false;
          this.group.add(im);L.mesh.push(im)}
        t.lods.push(L)}
      this.types.push(t)}
    const g=this.idx.grid;this.g=g;const N=g.w*g.h,bits=new Uint8Array(this.bin,g.solid,Math.ceil(N/8));this.solid=new Uint8Array(N);for(let i=0;i<N;i++)this.solid[i]=bits[i>>3]>>(i&7)&1;
    this.top=new Uint8Array(this.bin.slice(g.top,g.top+N));const h=N/4;this.gy=new Uint8Array(this.bin.slice(g.gy,g.gy+h));this.surf=new Uint8Array(this.bin.slice(g.surf,g.surf+h));
    this.edt();
  }
  edt(){ // distance (in cells) to the nearest solid cell, two-pass chamfer
    const{w,h}=this.g,D=this.dist=new Float32Array(w*h),s=this.solid,A=1,B=1.4142;
    for(let i=0;i<D.length;i++)D[i]=s[i]?0:40;
    for(let y=1;y<h;y++)for(let x=1;x<w-1;x++){const i=y*w+x;let d=D[i];if(d){d=Math.min(d,D[i-1]+A,D[i-w]+A,D[i-w-1]+B,D[i-w+1]+B);D[i]=d}}
    for(let y=h-2;y>=0;y--)for(let x=w-2;x>0;x--){const i=y*w+x;let d=D[i];if(d){d=Math.min(d,D[i+1]+A,D[i+w]+A,D[i+w+1]+B,D[i+w-1]+B);D[i]=d}}
  }
  cell(x,z){const g=this.g,i=(x-g.x0)/g.r|0,j=(z-g.z0)/g.r|0;return i<0||j<0||i>=g.w||j>=g.h?-1:j*g.w+i}
  distAt(x,z){ // bilinear distance in metres
    const g=this.g,fx=(x-g.x0)/g.r-.5,fz=(z-g.z0)/g.r-.5,i=Math.floor(fx),j=Math.floor(fz);if(i<1||j<1||i>=g.w-2||j>=g.h-2)return 0;
    const u=fx-i,v=fz-j,k=j*g.w+i,D=this.dist;return((D[k]*(1-u)+D[k+1]*u)*(1-v)+(D[k+g.w]*(1-u)+D[k+g.w+1]*u)*v)*g.r}
  push(p,r){ // keep a circle out of walls
    for(let n=0;n<3;n++){const d=this.distAt(p.x,p.z)-.12;if(d>=r)return;const e=.2,gx=this.distAt(p.x+e,p.z)-this.distAt(p.x-e,p.z),gz=this.distAt(p.x,p.z+e)-this.distAt(p.x,p.z-e),l=Math.hypot(gx,gz);if(l<1e-4)return;p.x+=gx/l*(r-d);p.z+=gz/l*(r-d)}}
  groundY(x,z){const g=this.g,w=g.w>>1,h=g.h>>1,fx=(x-g.x0)/.5-.5,fz=(z-g.z0)/.5-.5,i=Math.floor(fx),j=Math.floor(fz);if(i<0||j<0||i>=w-1||j>=h-1)return 0;const u=fx-i,v=fz-j,k=j*w+i,G=this.gy;return((G[k]*(1-u)+G[k+1]*u)*(1-v)+(G[k+w]*(1-u)+G[k+w+1]*u)*v)*.01}
  surfAt(x,z){const g=this.g,i=(x-g.x0)*2|0,j=(z-g.z0)*2|0;return i<0||j<0||i>=g.w>>1||j>=g.h>>1?0:this.surf[j*(g.w>>1)+i]}
  // bullet ray: grid walk, then exact triangles near the hit
  ray(o,d,max,R){
    const g=this.g;let t=0,hit=max;
    if(d.y<-1e-4){const y0=this.groundY(o.x,o.z);hit=Math.min(hit,(o.y-y0)/-d.y)}
    const st=.12;let wall=false;
    for(t=.2;t<hit;t+=st){const c=this.cell(o.x+d.x*t,o.z+d.z*t);if(c<0)break;const y=o.y+d.y*t;if(this.top[c]&&y<(this.top[c]-1)*.25+.25){hit=t;wall=true;break}}
    if(!wall)return hit<max?{t:hit,n:new THREE.Vector3(0,1,0),k:'ground'}:null;
    R.ray.origin.copy(o);R.ray.direction.copy(d);R.near=Math.max(0,hit-1.2);R.far=hit+1.5;
    const s=new THREE.Vector3(),cand=[];for(const m of this.chunks){if(!m.castShadow)continue;const rad=m.scale.x*1.733;s.copy(m.position);if(R.ray.distanceSqToPoint(s)<rad*rad)cand.push(m)}
    const h=R.intersectObjects(cand,false)[0];
    if(h){const n=h.face.normal.clone();if(n.dot(d)>0)n.negate();return{t:h.distance,n,k:h.object.material.name.startsWith('window')?'glass':'wall'}}
    const x=o.x+d.x*hit,z=o.z+d.z*hit;return{t:hit,n:new THREE.Vector3(-d.x,0,-d.z).normalize(),k:'wood'}}
  clearLine(ax,az,bx,bz){const l=Math.hypot(bx-ax,bz-az),n=Math.ceil(l/.2);for(let i=1;i<n;i++){const c=this.cell(ax+(bx-ax)*i/n,az+(bz-az)*i/n);if(c<0||this.solid[c])return false}return true}
  // fills instance buffers; planes=null → everything within `radius` (shadow pass)
  cull(cam,planes,radius){
    const px=cam.x,pz=cam.z,py=cam.y;let tris=0;
    for(const t of this.types){
      for(const L of t.lods)L.n=0;
      const C=t.C,mx=planes?t.max:radius,n=t.e.c,last=t.lods.length-1;
      for(let i=0;i<n;i++){const x=C[i*4],y=C[i*4+1],z=C[i*4+2],r=C[i*4+3],dx=x-px,dz=z-pz,d=Math.sqrt(dx*dx+dz*dz);
        if(d-r>mx)continue;
        if(planes){let out=false;for(let k=0;k<5;k++){const p=planes[k];if(p.normal.x*x+p.normal.y*y+p.normal.z*z+p.constant<-r){out=true;break}}if(out)continue}
        let l=0;if(planes){while(l<last&&d>t.dist[l+1])l++}else l=Math.min(last,1);
        const L=t.lods[l];const s=i*16,o=L.n*16;for(let k=0;k<16;k++)L.arr[o+k]=t.M[s+k];L.n++}
      for(let l=0;l<=last;l++){const L=t.lods[l];for(const m of L.mesh){m.count=L.n;m.visible=L.n>0}if(L.n){L.at.clearUpdateRanges();L.at.addUpdateRange(0,L.n*16);L.at.needsUpdate=true;tris+=L.n*t.e.nl[l]}}
    }
    this.instTris=tris}
}
