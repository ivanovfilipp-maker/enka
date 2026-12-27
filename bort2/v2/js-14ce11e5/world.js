// Loads the baked chapter: geometry, light maps, probes; answers collision and ray questions.
import * as THREE from 'three';
import {entryData} from './entry-data.js';
import {ruinedRooms} from './ruin-data.js';
import {cityBuses} from './bus.js';
import {prepareGreenhouse,finishGreenhouse} from './greenhouse.js';
import {supplies,casePaint} from './supplies.js';
import{MeshBVH,acceleratedRaycast}from'./three-mesh-bvh.js';
THREE.Mesh.prototype.raycast=acceleratedRaycast;
export const isOut=z=>/[YGEU]/.test(z);
export const uni={uSD:{value:new THREE.Vector3(-.432,.638,.638)},uPow:{value:0},uTime:{value:0},uNoise:{value:null},uDS:{value:null},uDM:{value:new THREE.Matrix4()},uDK:{value:0}};
const cache=new Map();
export const url=u=>u+(window.HM?.[u]?'?h='+window.HM[u]:'');
export async function bytes(u,prog){
  if(cache.has(u))return cache.get(u);const r=await fetch(url(u));if(!r.ok)throw new Error(u+' '+r.status);const rd=r.body.getReader(),q=[];let n=0;for(;;){const{done,value}=await rd.read();if(done)break;q.push(value);n+=value.length;prog?.(value.length)}
  const o=new Uint8Array(n);let k=0;for(const p of q){o.set(p,k);k+=p.length}
  return o[0]===0x1f&&o[1]===0x8b?new Response(new Blob([o]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer():o.buffer}
export const json=async u=>JSON.parse(new TextDecoder().decode(await bytes(u)));
// some Safari builds ignore flipY or drop it when resizing: check once, then flip by hand if needed
let flipOK=null;
async function canFlip(){try{const c=document.createElement('canvas');c.width=c.height=8;const x=c.getContext('2d');x.fillStyle='#f00';x.fillRect(0,0,8,4);x.fillStyle='#00f';x.fillRect(0,4,8,4);const bl=await new Promise(r=>c.toBlob(r));
  for(const o of[{},{resizeWidth:4,resizeHeight:4}]){const b=await createImageBitmap(bl,{premultiplyAlpha:'none',colorSpaceConversion:'none',imageOrientation:'flipY',...o});if(b.width!==(o.resizeWidth||8))return false;x.clearRect(0,0,8,8);x.drawImage(b,0,0);if(x.getImageData(1,0,1,1).data[2]<128)return false}return true}catch{return false}}
const draw=(b,w,h,fl)=>{const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');if(fl){x.translate(0,h);x.scale(1,-1)}x.imageSmoothingQuality='high';x.drawImage(b,0,0,w,h);b.close();return c};
export async function tex(r,u,{srgb=true,max=4096,aniso=4,mip=true,wrap=true,flip=true}={},prog){
  flipOK??=canFlip();const ok=await flipOK&&!window.__noflip,blob=new Blob([await bytes(u,prog)],{type:'image/webp'}),opt={premultiplyAlpha:'none',colorSpaceConversion:'none',...(ok&&flip?{imageOrientation:'flipY'}:{})};let b=await createImageBitmap(blob,opt);
  const k=Math.min(1,max/Math.max(b.width,b.height));
  if(!ok&&(flip||k<1))b=draw(b,Math.round(b.width*k),Math.round(b.height*k),flip);
  else if(k<1){const s=await createImageBitmap(blob,{...opt,resizeWidth:Math.round(b.width*k),resizeHeight:Math.round(b.height*k),resizeQuality:'high'});b.close();b=s}
  const t=new THREE.Texture(b);t.flipY=false;t.colorSpace=srgb?THREE.SRGBColorSpace:THREE.NoColorSpace;if(wrap)t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=aniso;t.generateMipmaps=mip;t.minFilter=mip?THREE.LinearMipmapLinearFilter:THREE.LinearFilter;t.needsUpdate=true;const z={width:b.width,height:b.height};r.initTexture(t);if(b.close)b.close();else b.width=b.height=0;t.image=z;return t}
// direct sun is already in the light maps: drop it from their shader, keep torches and flashes
const LFB=THREE.ShaderChunk.lights_fragment_begin,i0=LFB.indexOf('#if ( NUM_DIR_LIGHTS > 0 )'),i1=LFB.indexOf('#endif',LFB.indexOf('unroll_loop_end',i0))+6,noSun=LFB.slice(0,i0)+LFB.slice(i1);
export const SHF=`uniform vec3 uSH[9];
vec3 shE(vec3 n){return max(vec3(0.),.886227*uSH[0]+1.023328*(uSH[1]*n.y+uSH[2]*n.z+uSH[3]*n.x)+.858086*(uSH[4]*n.x*n.y+uSH[5]*n.y*n.z+uSH[7]*n.x*n.z)+uSH[6]*(.743125*n.z*n.z-.247708)+uSH[8]*.429043*(n.x*n.x-n.y*n.y));}`;
export const newSH=()=>({value:Array.from({length:9},()=>new THREE.Vector3())});
// kind: lm (light map), dyn (probe lit), leaf (probe + sun + sway)
// one broken pixel would spread through the glow as a black square
THREE.ShaderChunk.opaque_fragment+='\n{float q=dot(abs(gl_FragColor.rgb),vec3(1.));gl_FragColor.rgb=q<9000.?gl_FragColor.rgb:vec3(.02);}\n';
// The shadow kernel is a fixed spiral, rotated per pixel. Bake the radii
// and angles when compiling the material instead of evaluating them for each tap.
function disk(n){
  let out='';
  for(let i=0;i<n;i++){
    const r=Math.sqrt((i+.5)/n)*.0016;
    const dx=(r*Math.cos(i*2.4)).toFixed(10),dy=(r*Math.sin(i*2.4)).toFixed(10);
    out+='s+=step(vDS.z-.0016,texture2D(uDS,vDS.xy+rot*vec2('+dx+','+dy+')).r);'
  }
  return out
}
export function patch(m,kind,o={}){
  m.onBeforeCompile=s=>{
    s.uniforms.uSH=o.sh;s.uniforms.uTime=uni.uTime;if(kind==='lm'){s.uniforms.uLM={value:o.lm};s.uniforms.uGain={value:o.gain};if(o.lm2){s.uniforms.uLM2={value:o.lm2};s.uniforms.uG2={value:o.gain2};s.uniforms.uPow=uni.uPow}}if(o.ds){s.uniforms.uDS=uni.uDS;s.uniforms.uDM=uni.uDM;s.uniforms.uDK=uni.uDK;s.uniforms.uSD=uni.uSD}
    if(o.uniforms)Object.assign(s.uniforms,o.uniforms);if(o.hi)s.uniforms.uHi=o.hi;
    s.vertexShader=s.vertexShader.replace('#include <common>',`#include <common>\nattribute vec4 vc;varying vec3 vC;varying vec3 vWN;${kind==='lm'?'attribute vec2 lmuv;varying vec2 vL;':''}${o.ds?'uniform mat4 uDM;varying vec3 vDS;':''}uniform float uTime;${o.vHead||''}`)
      .replace('#include <begin_vertex>',`#include <begin_vertex>\nvC=vc.rgb*vc.rgb*4.;${kind==='lm'?'vL=lmuv;':''}${o.ds?'vDS=(uDM*vec4(position,1.)).xyz;':''}
      ${o.y&&kind==='lm'?`// Zone meshes are baked in world space. Vary the light over a whole block.
      float band=abs(fract(dot(position.xz,vec2(.012,.009))+uTime*.023)-.5);
      vC*=.875+.125*smoothstep(.055,.29,band);`:''}
      ${kind==='leaf'?`{vec3 o=position;
        #ifdef USE_INSTANCING
        o=instanceMatrix[3].xyz;transformed.x+=sin(uTime*1.4+o.x*.5+o.z*.4)*.05*uv.y+sin(uTime*3.7+o.x*2.)*.018*uv.y;
        #else
        float h=max(position.y-.78,0.);
        float gust=sin(uTime*.82+o.x*.28+o.z*.21);
        float flutter=sin(uTime*3.1+o.x*2.+o.y*3.);
        transformed.xz+=vec2(.008,.0035)*(gust*h+flutter*(.78+.35*gust));
        #endif
        }`:''}${o.vBody||''}`)
      .replace('#include <defaultnormal_vertex>','#include <defaultnormal_vertex>\nvWN='+(o.y&&kind==='lm'?'normal;':'inverseTransformDirection(transformedNormal,viewMatrix);'))
      .replace('#include <project_vertex>','#include <project_vertex>'+(o.near?'\ngl_Position.z=gl_Position.z*.02-.98*gl_Position.w;':''));
    let f=s.fragmentShader.replace('#include <common>',`#include <common>\n${SHF}\nvarying vec3 vC,vWN;float gOcc;${kind==='lm'?'uniform sampler2D uLM;uniform float uGain;varying vec2 vL;':''}${o.lm2?'uniform sampler2D uLM2;uniform float uG2,uPow;':''}${o.ds?`uniform highp sampler2D uDS;uniform float uDK;uniform vec3 uSD;varying vec3 vDS;
// shadows of the living on the baked ground
float dynS(vec3 n){if(uDK<.5||vDS.x<.01||vDS.y<.01||vDS.x>.99||vDS.y>.99||vDS.z>1.||dot(n,uSD)<.05)return 1.;float s=0.,a=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2832;float ca=cos(a),sa=sin(a);mat2 rot=mat2(ca,sa,-sa,ca);${disk(o.ds)}return s/${o.ds}.;}`:''}${o.fHead||''}`)
      .replace('#include <map_fragment>',`#include <map_fragment>\ndiffuseColor.rgb*=vC;${o.fMap||''}`)
      .replace('#include <normal_fragment_maps>',m.normalMap?`vec3 mapN;{vec2 q=texture2D(normalMap,vNormalMapUv).xy*2.-1.;mapN=vec3(q*${(o.ns??1).toFixed(2)},sqrt(max(.05,1.-dot(q,q))));}normal=normalize(tbn*mapN);`:'')
      .replace('#include <roughnessmap_fragment>',`float roughnessFactor=roughness${m.normalMap?'*texture2D(normalMap,vNormalMapUv).b':''};${o.fRough||''}`)
      .replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\n'+(o.fMetal||''))
      .replace('#include <lights_fragment_maps>',`#if defined(RE_IndirectDiffuse)
        {vec3 wn=inverseTransformDirection(normal,viewMatrix),gn=normalize(vWN);
        ${kind==='lm'?`vec3 e=texture2D(uLM,vL).rgb;e*=e*e;e*=uGain;${o.lm2?'if(uPow>.001){vec3 e2=texture2D(uLM2,vL).rgb;e2*=e2*e2;e+=e2*(uG2*uPow);}':''}${o.ds?'{float l=dot(e,vec3(.333))*2.381;e*=mix(1.,mix(.74,.36,smoothstep(1.3,2.8,l)),1.-dynS(gn));}':''}vec3 a=shE(wn),b=shE(gn);float r=clamp((a.g+.004)/(b.g+.004),.45,1.7);irradiance=e*3.14159*r;gOcc=clamp(dot(e,vec3(.4))/(dot(b,vec3(.13))+.002),0.,1.)*${o.y?'.7':'.22'};`
          :`irradiance=${o.ao?'vAO*':''}shE(${kind==='leaf'?'vec3(wn.x*.4,abs(wn.y)*.6+.4,wn.z*.4)':'wn'})${kind==='leaf'?'*(.35+.65*vC.g)':''};gOcc=${(o.occ??1).toFixed(2)}${o.ao?'*vAO':''};`}}
        #endif
        #if defined(USE_ENVMAP)&&defined(RE_IndirectSpecular)
        radiance+=getIBLRadiance(geometryViewDir,geometryNormal,material.roughness)*gOcc;
        #endif`);
    if(o.hi)f=f.replace('#include <common>','#include <common>\nuniform float uHi;').replace('#include <opaque_fragment>','{float e=1.-abs(dot(normal,normalize(vViewPosition)));outgoingLight+=uHi*(vec3(1.,.70,.32)*(.28+1.2*e*e)+diffuseColor.rgb*1.7);}\n#include <opaque_fragment>');
    if(kind==='lm')f=f.replace('#include <lights_fragment_begin>',noSun);
    if(kind==='leaf')f=f.replace('#include <lights_fragment_begin>',`#include <lights_fragment_begin>
        #if NUM_DIR_LIGHTS > 0
        {float bk=max(0.,dot(-geometryNormal,directionalLights[0].direction))*.55+pow(max(0.,dot(-geometryViewDir,directionalLights[0].direction)),6.)*.35;reflectedLight.directDiffuse+=directLight.color*bk*diffuseColor.rgb*vec3(1.,1.,.5)*.32;}
        #endif`);
    s.fragmentShader=f};
  m.customProgramCacheKey=()=>'s'+kind+(m.normalMap?1:0)+(o.near?1:0)+(o.hi?'h':'')+(o.key||'');return m}
const ROUGH={glassd:.085,leaf:.8,void:1,parq:.73,ktile:.64,tileW:.61,enamel:.62,metalP:.78,steel:.71},CUT=/leaves2|plants/,BL=/^(decals[234]?|e_decals|e_chalk|e_gdec|e_road2|e_joints|e_litter|e_marking|e_sandedge|e_fdec)$/,TWO=/^(linen|plaid|wool|leaf|plain|glassd|e_leaves2|e_plants|enamel|e_sheet.*)$/;
// vehicles: the tint colours the grey paint only, rust and dirt keep their own colour; alpha holds the shade in the corners
const GUN={key:'g',fMap:'diffuseColor.rgb*=1.7;',fMetal:'metalnessFactor=.62*(1.-smoothstep(.25,.50,(max(max(diffuseColor.r,diffuseColor.g),diffuseColor.b)-min(min(diffuseColor.r,diffuseColor.g),diffuseColor.b))/max(max(max(diffuseColor.r,diffuseColor.g),diffuseColor.b),.01)));roughnessFactor=max(roughnessFactor,.30);'};
const VEH={ao:1,key:'v',vHead:'varying float vAO;',vBody:'vAO=vc.a;',fHead:'varying float vAO;',fMap:'{vec3 t=diffuseColor.rgb/max(vC,vec3(.01));float M=max(t.r,max(t.g,t.b)),s=(M-min(t.r,min(t.g,t.b)))/max(M,.004);diffuseColor.rgb=t*mix(vC,vec3(1.),smoothstep(.12,.34,s));}'};
export class World{
  constructor(scene,r,q){this.s=scene;this.r=r;this.q=q;this.T={};this.zones={};this.props={};this.env={}}
  geo(d,bin,delta){
    if(delta&&(delta[0]!==d.v||delta[1]!==d.i))delta=null;
    const dv=new DataView(bin,d.o,d.v*28);
    const extra=delta?.[3]?new DataView(Uint8Array.from(atob(delta[3]),c=>c.charCodeAt(0)).buffer):null;
    const n=d.v+(extra?extra.byteLength/28:0),P=new Float32Array(n*3),U=new Float32Array(n*2),N=new Int8Array(n*4),L=new Uint16Array(n*2),C=new Uint8Array(n*4);
    for(let i=0;i<n;i++){const o=(i<d.v?i:i-d.v)*28,src=i<d.v?dv:extra;for(let k=0;k<3;k++)P[i*3+k]=d.s[k]+src.getUint16(o+k*2,true)/65535*d.r[k];for(let k=0;k<4;k++){N[i*4+k]=src.getInt8(o+8+k);C[i*4+k]=src.getUint8(o+24+k)}L[i*2]=src.getUint16(o+12,true);L[i*2+1]=src.getUint16(o+14,true);U[i*2]=src.getFloat32(o+16,true);U[i*2+1]=src.getFloat32(o+20,true)}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(N,4),3,0,true));g.setAttribute('uv',new THREE.BufferAttribute(U,2));g.setAttribute('lmuv',new THREE.BufferAttribute(L,2,true));g.setAttribute('vc',new THREE.BufferAttribute(C,4,true));
    const x=d.o+d.v*28,Type=d.b?Uint32Array:Uint16Array;
    let index=new Type(bin.slice(x,x+d.i*Type.BYTES_PER_ELEMENT));
    if(delta){
      const cut=delta[2],added=delta[4],next=new Type(d.i-cut.length*3+added.length);
      let start=0,to=0;
      for(const t of cut){
        next.set(index.subarray(start,t*3),to);to+=t*3-start;start=t*3+3;
      }
      next.set(index.subarray(start),to);next.set(added,next.length-added.length);index=next;
    }
    g.setIndex(new THREE.BufferAttribute(index,1));g.computeBoundingSphere();return g}
  // big meshes fall into squares, so that what is behind the back is not drawn
  tiles(g,on){const I=g.index.array,n=I.length/3;if(!on||n<5000)return[g];const P=g.attributes.position.array,C=new Map(),S=28;for(let t=0;t<n;t++){const a=I[t*3]*3,k=Math.floor(P[a]/S)*64+Math.floor(P[a+2]/S);const l=C.get(k);l?l.push(t):C.set(k,[t])}
    const o=[];let rest=[];for(const l of C.values())if(l.length<900)rest=rest.concat(l);else o.push(l);if(rest.length)o.push(rest);if(o.length<2)return[g];const B=new THREE.Box3(),v=new THREE.Vector3();return o.map(l=>{const J=new I.constructor(l.length*3);B.makeEmpty();for(let i=0;i<l.length;i++)for(let k=0;k<3;k++){const q=J[i*3+k]=I[l[i]*3+k];B.expandByPoint(v.set(P[q*3],P[q*3+1],P[q*3+2]))}const h=new THREE.BufferGeometry();for(const a in g.attributes)h.setAttribute(a,g.attributes[a]);h.setIndex(new THREE.BufferAttribute(J,1));h.boundingBox=B.clone();h.boundingSphere=B.getBoundingSphere(new THREE.Sphere());return h})}
  hdset(){return this.hd??=json('data/hd.json').catch(()=>[]).then(l=>new Set(l))}
  async textures(names,prog){const big=/^(cars?|carb|busb?|wall|paintT|white|parq|mosaic|conc|ktile|decals2?|ph_|e_grass2|e_leaves2|e_path|e_wall)/,li=[];
    for(const n of names)if(!this.T[n]&&!['glass','glassd','leaf','void'].includes(n)){this.T[n]={};const e=n.startsWith('e_');li.push([n,'d','tex/'+n+'_d.webp',{max:/^e_(leaves2|plants)/.test(n)?this.q.leaf:Math.min(this.q.tex,big.test(n)?2048:n.startsWith('g_')?1024:this.q.tex>=1024?(e?512:512):this.q.tex),aniso:big.test(n)?this.q.aniso:2}]);if(this.meta.n.includes(n))li.push([n,'n','tex/'+n+'_n.webp',{srgb:false,max:/^e_(leaves2|plants)/.test(n)?this.q.leaf/2:Math.max(256,this.q.tex/(big.test(n)?1:2)),aniso:2}])}
    if(this.q.hd){const H=await this.hdset();for(const a of li){const n=a[0].slice(2);if(a[0].startsWith('e_')&&H.has(n)&&(a[1]==='d'||H.has(n+'_n')))a[2]=a[2].replace('tex/','tex/pc/');a[3].max=4096;a[3].aniso=16}}
    let k=0;const w=async()=>{while(k<li.length){const[n,c,u,o]=li[k++];this.T[n][c]=await tex(this.r,u,o,prog)}};await Promise.all([w(),w(),w(),w()])}
  mat(n,kind,o){if(/^(car|bus)b?$/.test(n))o={...o,...VEH};if(/^g_/.test(n))o={...o,...GUN};if(kind==='lm'&&n==='linen'&&o.draft)o={...o,key:o.key+'curtain',vBody:`
      if(position.x>3.7 && position.x<7.1 && abs(position.z+.62)<.115){
        float hem=clamp((9.40-position.y)*.42,0.,1.);
        float air=.56+.31*sin(uTime*1.34+position.x*1.85)+.13*sin(uTime*2.73+position.y*2.);
        transformed.z-=hem*air*.115;
        transformed.x+=hem*.025*sin(uTime*1.46+position.y);
      }`};
    const t=this.T[n]||{},m=new THREE.MeshStandardMaterial({map:t.d||null,normalMap:t.n||null,roughness:ROUGH[n]??(t.n?1:n.startsWith('e_glass')?.12:.85),metalness:/^steel$/.test(n)?.75:0,side:TWO.test(n)||CUT.test(n)||n==='conc'||n==='white'?THREE.DoubleSide:THREE.FrontSide,envMap:o.env||null,envMapIntensity:n==='glassd'?1.75:n.startsWith('e_glass')?1.26:n==='steel'?1.16:1});
    if(n==='e_yard')m.envMapIntensity=2.4;else if(n==='e_asphalt')m.envMapIntensity=1.75;
    if(CUT.test(n)||/^ph_plant/.test(n)){m.alphaTest=.42;m.alphaToCoverage=!!this.q.msaa;m.side=THREE.DoubleSide}
    if(BL.test(n)){m.transparent=true;m.depthWrite=false;m.polygonOffset=true;m.polygonOffsetFactor=-2;m.polygonOffsetUnits=-4}
    if(n==='glass'){m.transparent=true;m.color.set(.22,.24,.22);m.opacity=.16;m.roughness=.08;m.side=THREE.DoubleSide;m.depthWrite=false;m.forceSinglePass=true;m.envMapIntensity=2.85}
    if(n==='screen'){m.map=null;m.color.set(0);m.emissive.set(0xffffff);if(t.d){t.d.repeat.set(2048/382,2048/870);t.d.offset.set(-1641/382,-13/870)}m.emissiveMap=t.d||null;m.emissiveIntensity=.42;m.roughness=.25}
    if(n==='void'){m.color.set(.012,.012,.012);m.polygonOffset=true;m.polygonOffsetFactor=1;m.polygonOffsetUnits=16}m.name=n;return patch(m,kind,o)}
  async zone(z,prog){const dr=z==='Y'?'data/':this.dir,[j,b]=await Promise.all([json(`${dr}z${z}.json`),bytes(`${dr}z${z}.bin`,prog)]);const M=this.meta.lm[z]*.42;await this.textures(new Set(Object.values(j).flat().map(e=>e.m)),prog);
    const big=this.q.hd&&this.r.capabilities.maxTextureSize>=8192&&(await this.hdset()).has('lm_'+z),lm=await tex(this.r,`tex/${big?'pc/':''}lm_${z}.webp`,{srgb:false,mip:false,wrap:false,aniso:1,max:big?8192:this.q.lm},prog),lm2=this.meta.lm[z+'L']?await tex(this.r,`tex/lm_${z}L.webp`,{srgb:false,mip:false,wrap:false,aniso:1,max:Math.min(2048,this.q.lm)},prog):null,M2=lm2?this.meta.lm[z+'L']*.42:0,g=new THREE.Group(),sh=this.zoneSH(z),env=this.env[z];this.zones[z]=g;g.userData.solid=[];
    for(const part in j)for(const d of j[part]){const kind=part==='main'?'lm':part==='glass'||part==='cars'?'dyn':'leaf',mt=this.mat(d.m,kind,{draft:z==='B',lm,gain:M,sh,env,ns:1.2,ds:kind==='lm'&&this.q.fx&&isOut(z)?(this.q.hd?10:5):0,y:isOut(z),lm2,gain2:M2,key:(isOut(z)?'y':'')+(kind==='lm'&&this.q.fx&&isOut(z)?'d':'')+(kind==='lm'&&lm2?'2':'')});
      // Both chapters share the ruined apartments. Only chapter 1 has the animated entrance.
      let delta=null;
      if(z==='Y'){
        if(part==='main'&&d.m==='conc')delta=ruinedRooms;
        else if(this.dir==='data/'||part==='ivy')delta=entryData[part+'/'+d.m];
      }
      const source=this.geo(d,b,delta);
      if(d.m==='bus'||d.m==='busb')cityBuses(source,z,d.m);
      prepareGreenhouse(z,d.m,source);
      if(z==='P'&&d.m==='metalP')casePaint(source);for(const ge of this.tiles(source,isOut(z)||z==='R')){const m=new THREE.Mesh(ge,mt);m.matrixAutoUpdate=false;m.receiveShadow=true;
        const tr=m.material.transparent;m.castShadow=this.bvh&&z!=='P'&&z!=='R'?!tr&&part!=='ivy'&&!/^e_(grass|glass)/.test(d.m):z==='Y'?part==='veg':!tr&&d.m!=='white';if(tr)m.renderOrder=d.m==='glass'?30:10;if((z!=='Y'||this.bvh)&&(part==='main'||this.bvh&&part==='cars')&&!tr&&!CUT.test(d.m)){m.geometry.boundsTree=new MeshBVH(m.geometry,{maxLeafTris:8});g.userData.solid.push(m)}if(d.m==='decals2'&&z!=='Y')supplies(m);g.add(m)}}
    await finishGreenhouse(z,g,this,prog);
    this.s.add(g);return g}
  zoneSH(z){const s=newSH(),l=this.probes.filter(p=>p.z===z);for(const p of l)p.sh.forEach((c,i)=>s.value[i].add(new THREE.Vector3(...c).multiplyScalar(1/l.length)));return s}
  async load(prog){this.meta=await json(this.dir+'meta.json');this.probes=this.meta.probes;const lift=sh=>{const e=Math.max(.002,(sh[0][0]+sh[0][1]+sh[0][2])/3*.2821),g=4.5,f=Math.min(6,.42*Math.pow(e/g,-.25));return sh.map(c=>c.map(v=>v*f))};for(const p of this.probes){if(p.sl)p.sl=lift(p.sh.map((c,i)=>c.map((v,k)=>v+p.sl[i][k])));p.sh=lift(p.sh)}this.solids=this.meta.solids;
    const pm=new THREE.PMREMGenerator(this.r);for(const e of this.meta.env){const b=await bytes(this.dir+e.f),a=new Uint8Array(b),n=a.length/3,f=new Float32Array(n*4);for(let i=0;i<n;i++){for(let k=0;k<3;k++){const v=a[i*3+k]/255;f[i*4+k]=Math.min(1.6,v*v*v*v*e.g*(isOut(e.z)?1:.7))}f[i*4+3]=1}
      const t=new THREE.DataTexture(f,e.w,e.w/2,THREE.RGBAFormat,THREE.FloatType);t.mapping=THREE.EquirectangularReflectionMapping;t.minFilter=t.magFilter=THREE.LinearFilter;t.needsUpdate=true;(this.env[e.z]??=pm.fromEquirectangular(t).texture)}
    this.envAny=this.env.S||this.env.R||this.env.Y||this.env.E||this.env.U;
    const[j,b]=await Promise.all([json('data/props.json'),bytes('data/props.bin',prog)]);this.pj=j;this.pb=b;await this.textures(new Set(Object.values(j).flat().map(e=>e.m)),prog)}
  prop(name,sh,o={}){const g=new THREE.Group();for(const d of this.pj[name]){const m=new THREE.Mesh((this.pg??={})[name+d.o]??=this.geo(d,this.pb),this.mat(d.m,'dyn',{sh,env:o.env||this.envAny,near:o.near,occ:o.occ??.18,hi:o.hi}));m.receiveShadow=true;m.castShadow=!o.near;g.add(m)}return g}
  // probe blend for things that move
  light(sh,x,y,z,k=1){let w=0;const pw=Math.min(1,uni.uPow.value);const v=sh.value,t=this.tmp??=Array.from({length:9},()=>new THREE.Vector3());t.forEach(a=>a.set(0,0,0));const zn=this.zoneAt(x,y,z);
    for(const p of this.probes){const dx=p.p[0]-x,dy=(p.p[1]-y)*1.6,dz=p.p[2]-z,d=dx*dx+dy*dy+dz*dz+.05,q=(p.z===zn?1:.02)/(d*d);w+=q;for(let i=0;i<9;i++){const c=p.sh[i],l=p.sl&&pw>0?p.sl[i]:null;if(l){t[i].x+=(c[0]+(l[0]-c[0])*pw)*q;t[i].y+=(c[1]+(l[1]-c[1])*pw)*q;t[i].z+=(c[2]+(l[2]-c[2])*pw)*q;continue}t[i].x+=c[0]*q;t[i].y+=c[1]*q;t[i].z+=c[2]*q}}
    for(let i=0;i<9;i++)v[i].lerp(t[i].multiplyScalar(1/w),k)}
  // draw a small hand-held thing in front of everything else
  near(m){m.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\ngl_Position.z=gl_Position.z*.02-.98*gl_Position.w;')};m.customProgramCacheKey=()=>'near';m.envMap=this.envAny;m.envMapIntensity=1.2;return m}
  push(p,r,y,noGrid){const g=this.grid;if(g&&y<1.6&&!noGrid){const c=g.c,n=Math.ceil(r/c)+1;for(let k=0;k<2;k++){const ci=(p.x-g.x0)/c|0,cj=(-p.z-g.y0)/c|0;for(let j=cj-n;j<=cj+n;j++)for(let i=ci-n;i<=ci+n;i++){if(i>=0&&j>=0&&i<g.w&&j<g.h&&!(g.d[j*g.w+i]&1))continue;const x0=g.x0+i*c,z1=-(g.y0+j*c),cx=Math.max(x0,Math.min(x0+c,p.x)),cz=Math.max(z1-c,Math.min(z1,p.z)),dx=p.x-cx,dz=p.z-cz,d=Math.hypot(dx,dz);if(d>=r)continue;if(d>1e-5){p.x+=dx/d*(r-d);p.z+=dz/d*(r-d)}}}}
    for(let n=0;n<2;n++)for(const s of this.solids){if(s[6]==='off'||y+1.5<s[4]||y+.3>s[5])continue;const z0=-s[3],z1=-s[2],cx=Math.max(s[0],Math.min(s[1],p.x)),cz=Math.max(z0,Math.min(z1,p.z));let dx=p.x-cx,dz=p.z-cz,d=Math.hypot(dx,dz);if(d>=r)continue;
      if(d>1e-5){p.x+=dx/d*(r-d);p.z+=dz/d*(r-d)}else{const e=[p.x-s[0],s[1]-p.x,p.z-z0,z1-p.z],m=Math.min(...e),i=e.indexOf(m);if(i===0)p.x=s[0]-r;else if(i===1)p.x=s[1]+r;else if(i===2)p.z=z0-r;else p.z=z1+r}}}
  // bit: 2 blocks sight, 1 blocks a body
  solidAt(x,z,y,bit=2){const g=this.grid;if(g&&y<1.8){const i=(x-g.x0)/g.c|0,j=(-z-g.y0)/g.c|0;if(i>=0&&j>=0&&i<g.w&&j<g.h&&g.d[j*g.w+i]&bit)return true}for(const s of this.solids)if(s[6]!=='off'&&x>s[0]&&x<s[1]&&-z>s[2]&&-z<s[3]&&y>s[4]&&y<s[5])return true;return false}
  // can a body walk straight from here to there
  walkLine(ax,az,bx,bz){const g=this.grid;if(!g)return true;const dx=bx-ax,dz=bz-az,l=Math.hypot(dx,dz),n=Math.ceil(l/.12),sx=-dz/(l||1)*.2,sz=dx/(l||1)*.2;for(let i=1;i<n;i++){const t=i/n;for(const s of[-1,1]){const x=ax+dx*t+sx*s,z=az+dz*t+sz*s,a=(x-g.x0)/g.c|0,b=(-z-g.y0)/g.c|0;if(a<0||b<0||a>=g.w||b>=g.h||g.d[b*g.w+a]&1)return false}}for(const s of this.solids){if(s[6]==='off'||s[4]>1.2)continue;for(let i=1;i<n;i++){const t=i/n,x=ax+dx*t,z=az+dz*t;if(x>s[0]-.2&&x<s[1]+.2&&-z>s[2]-.2&&-z<s[3]+.2)return false}}return true}
  clearLine(ax,ay,az,bx,by,bz){const n=Math.ceil(Math.hypot(bx-ax,bz-az)/.12);for(let i=1;i<n;i++){const t=i/n;if(this.solidAt(ax+(bx-ax)*t,az+(bz-az)*t,ay+(by-ay)*t+1))return false}return true}
  ray(o,d,max,extra=[]){const R=this.R??=new THREE.Raycaster();R.firstHitOnly=true;R.ray.origin.copy(o);R.ray.direction.copy(d);R.near=0;R.far=max;const l=[];for(const k in this.zones)if(this.zones[k].visible)l.push(...this.zones[k].userData.solid);const h=R.intersectObjects(l.concat(extra),false)[0];if(!h)return null;const n=h.face.normal.clone().transformDirection(h.object.matrixWorld);if(n.dot(d)>0)n.negate();return{t:h.distance,n,k:h.object.material.name}}
}
