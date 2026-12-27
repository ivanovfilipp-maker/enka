// A small, one-off calibration on the same WebGL context as the game.
// No renderer names are collected. All measurements stay in local storage.
import * as THREE from 'three';

const levels=['light','high','ultra'];
const key='autoDevice2', lifetime=7*86400000;
const now=()=>performance.now();

// Rotate a small point cloud, project it and test distances, as in culling.
// Warm the loop first and use a median so a single GC doesn't set the tier.
export function cpuTest(){
  const points=new Float32Array(3*1024);
  for(let i=0;i<points.length;i++)points[i]=Math.sin(i*.37)*15;
  function work(){
    let sum=0;
    for(let j=0;j<64;j++){
      const c=Math.cos(j*.013),s=Math.sin(j*.013);
      for(let i=0;i<points.length;i+=3){
        const x=points[i],y=points[i+1],z=points[i+2];
        const a=x*c-z*s,b=x*s+z*c+16;
        if(b>.05&&Math.abs(a)<b)sum+=(a+y)/Math.sqrt(1+a*a+y*y+b*b);
        points[i+1]=y*.9999+.0001*a;
      }
    }
    return sum;
  }
  const start=now(),times=[];
  let check=work();
  for(let j=0;j<5;j++){
    const t=now();check+=work();times.push(now()-t);
    if(now()-start>19)break;
  }
  if(!Number.isFinite(check))return null;
  times.sort((a,b)=>a-b);
  return times[times.length>>1]||Math.max(.5,(now()-start)/(times.length+1));
}

// Poll the GPU fence on later turns, never finish/read back the screen.
async function drain(gl){
  const fence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);
  if(!fence)return false;
  try{
    gl.flush();
    const t=now();
    while(!document.hidden&&now()-t<60){
      await new Promise(resolve=>setTimeout(resolve,1));
      const status=gl.clientWaitSync(fence,0,0);
      if(status===gl.ALREADY_SIGNALED||status===gl.CONDITION_SATISFIED)return true;
      if(status!==gl.TIMEOUT_EXPIRED)return false;
    }
    return document.hidden?false:'timeout';
  }finally{gl.deleteSync(fence)}
}

export async function gpuTest(r){
  const gl=r.getContext();
  if(!gl.fenceSync||!gl.clientWaitSync||document.hidden)return null;
  const old=r.getRenderTarget(),clear=r.autoClear;
  const target=new THREE.WebGLRenderTarget(512,512,{depthBuffer:false});
  const geometry=new THREE.PlaneGeometry(2,2);
  const material=new THREE.ShaderMaterial({
    depthTest:false,depthWrite:false,transparent:true,blending:THREE.AdditiveBlending,
    vertexShader:'void main(){gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:`void main(){
      vec3 n=vec3(gl_FragCoord.xy*.007,1.);
      for(int i=0;i<14;i++)n=normalize(n.zxy*vec3(.83,.92,.7)+sin(n.yzx+.02));
      gl_FragColor=vec4(abs(n)*.12,.9);
    }`
  });
  try{
    const scene=new THREE.Scene(),cam=new THREE.Camera();
    const mesh=new THREE.Mesh(geometry,material);
    mesh.frustumCulled=false;scene.add(mesh);
    r.setRenderTarget(target);r.autoClear=false;r.clear();
    r.render(scene,cam); // compile and allocate outside the measurement
    const warm=await drain(gl);
    if(!warm||document.hidden)return null;
    // Compilation can take a while even on a good device. Don't time the
    // measurement behind the first draw if it hasn't finished yet.
    if(warm==='timeout'&&await drain(gl)!==true)return null;
    let best=Infinity;
    for(let pass=0;pass<2;pass++){
      const t=now();
      for(let j=0;j<6;j++)r.render(scene,cam);
      const result=await drain(gl);
      if(!result||document.hidden)return null;
      best=Math.min(best,now()-t);
      if(best<=9||result==='timeout')break;
    }
    return best||null;
  }finally{
    r.setRenderTarget(old);r.autoClear=clear;
    target.dispose();geometry.dispose();material.dispose();r.info.reset();
  }
}

// Timings are for the fixed workloads above, in ms. Memory and concurrency
// are optional, rounded browser hints. Missing hints aren't treated as zeros.
export function classify({cpu,gpu,cores,ram,maxTexture,samples,pixels}){
  if((ram>0&&ram<=2)||maxTexture<4096||samples<2||cpu>=3.8||gpu>=21)return 'light';
  const limited=(ram>0&&ram<=4)||(cores>0&&cores<=4);
  if(limited&&(cpu>=2.2||gpu>=13))return 'light';
  if(!limited&&cpu>0&&cpu<=1.45&&gpu>0&&gpu<=9&&samples>=4&&pixels>=1500000)return 'ultra';
  return 'high';
}

export function resetProfile(LS){LS.s(key,'')}

export async function mobileProfile(r,LS){
  const cores=navigator.hardwareConcurrency||0,ram=navigator.deviceMemory||0;
  const {maxTextureSize:maxTexture,maxSamples:samples}=r.capabilities;
  const pixels=screen.width*screen.height*Math.min(3,devicePixelRatio||1)**2;
  const signature=[cores,ram,maxTexture,samples].join('/');
  let profile;
  try{profile=JSON.parse(LS.g(key,'null'))}catch{}
  const age=Date.now()-profile?.at;
  const cached=profile?.signature===signature&&age>=0&&age<(profile.gpu===null||profile.gpu>=21||profile.cpu>=3.8?86400000:lifetime)&&
    Number.isFinite(profile.cpu)&&profile.cpu>0&&(profile.gpu===null||(Number.isFinite(profile.gpu)&&profile.gpu>0));
  if(!cached){
    if(document.hidden)return {tier:classify({cores,ram,maxTexture,samples,pixels})};
    const cpu=cpuTest();
    let gpu=null;
    // Skip the shader on devices already limited by memory or CPU.
    if(classify({cpu,cores,ram,maxTexture,samples,pixels})!=='light'){
      try{gpu=await gpuTest(r)}catch{} // an unavailable timer must not block launch
    }
    profile={cpu,gpu,at:Date.now(),signature};
  }
  const ceiling=classify({...profile,cores,ram,maxTexture,samples,pixels});
  const best=levels.indexOf(ceiling);
  const index=levels.indexOf(profile.next);
  const current=index<0?best:Math.min(best,index);
  const save=()=>LS.s(key,JSON.stringify(profile));
  if(!cached&&profile.cpu&&!document.hidden)save();
  return {tier:levels[current],remember(direction){
    const next=levels[Math.max(0,Math.min(best,current+direction))];
    if(profile.next!==next){profile.next=next;save()}
  }};
}


// Only sample visible, interactive gameplay. A scene change is the safe point
// for different texture sizes and shadow maps. This session only resizes the image.
export function framePolicy(profile,min){
  let frames=0,total=0,logic=0,samples=0,slow=0,fast=0,lastMs=0,previousScale=1;
  let nextRaise=0,retry=15000,raisedUntil=0,holdDown=0,recommended=0;
  function reset(){
    frames=total=logic=samples=slow=fast=lastMs=holdDown=0;
  }
  function record(t,ms,work,scale){
    total+=Math.min(80,ms);frames++;
    if(work>=0){logic+=work;samples++}
    if(total<2500)return scale;
    const avg=total/frames,cpu=logic/Math.max(1,samples);
    frames=total=logic=samples=0;
    // 30 Hz browser cap or CPU bottleneck: lowering resolution further won't help.
    const stalled=lastMs>0&&avg>=lastMs*.96&&avg<=lastMs*1.05;
    const capped=avg>=31.5&&avg<=34.8&&cpu<12&&(stalled||holdDown>t);
    if(capped){
      holdDown=t+4000;
      // Restore the trial cut once if the browser is simply running at 30 Hz.
      if(stalled)scale=previousScale;
    }else if(stalled&&avg<36)holdDown=t+16000;
    lastMs=0;
    const heavy=!capped&&avg>25&&(scale<=.82||cpu>15||stalled);
    slow=heavy?slow+1:0;
    fast=avg<17.6&&cpu<9&&scale>=.99?fast+1:0;
    if(slow>=4&&recommended!==-1){
      profile.remember(-1);recommended=-1;
    }else if(fast>=16&&recommended===0){
      profile.remember(1);recommended=1;
    }
    if(avg>21){
      const cutting=t>=holdDown||avg>=36;
      if(t<raisedUntil){retry=Math.min(retry*2,120000);raisedUntil=0}
      nextRaise=t+retry;
      if(cutting&&scale>min){
        lastMs=avg;previousScale=scale;
        return Math.max(min,scale*.90);
      }
    }else if(avg<17.6&&scale<1&&t>=nextRaise){
      nextRaise=t+4000;raisedUntil=t+10000;
      return Math.min(1,scale*1.06);
    }
    return scale;
  }
  return {reset,record};
}
