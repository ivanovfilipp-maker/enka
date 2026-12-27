// Particles, decals, shells, muzzle flash.
import * as THREE from 'three';
const rnd=(a,b)=>a+Math.random()*(b-a);
export class Fx{
  constructor(scene,world){this.s=scene;this.w=world;const N=this.N=420;this.p=[];for(let i=0;i<N;i++)this.p.push({l:0});this.i=0;
    const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array([-1,-1,0,1,-1,0,1,1,0,-1,1,0]),3));g.setIndex([0,1,2,0,2,3]);
    this.A=new THREE.InstancedBufferAttribute(new Float32Array(N*4),4);this.B=new THREE.InstancedBufferAttribute(new Float32Array(N*4),4);this.C=new THREE.InstancedBufferAttribute(new Float32Array(N*2),2);g.setAttribute('a',this.A);g.setAttribute('b',this.B);g.setAttribute('c',this.C);
    const cv=document.createElement('canvas');cv.width=256;cv.height=128;const x=cv.getContext('2d');const im=x.createImageData(256,128),D=im.data;const H=(a,b)=>{const v=Math.sin(a*127.1+b*311.7)*43758.5;return v-Math.floor(v)},V=(a,b)=>{const i=Math.floor(a),j=Math.floor(b),u=a-i,w=b-j,U=u*u*(3-2*u),W=w*w*(3-2*w);return(H(i,j)*(1-U)+H(i+1,j)*U)*(1-W)+(H(i,j+1)*(1-U)+H(i+1,j+1)*U)*W};
    for(let b=0;b<128;b++)for(let a=0;a<256;a++){const k=a>>7,u=(a%128)/64-1,v=b/64-1,r=Math.hypot(u,v);let n=0,am=.5,f=3;for(let o=0;o<5;o++){n+=am*V(u*f+9+k*31,v*f+5);f*=2.1;am*=.5}let al;if(!k)al=Math.max(0,1-r*r)*Math.max(0,n*1.9-.35-r*.45);else{const an=Math.atan2(v,u);const e=.42+.5*V(an*3.2+7,3)*V(an*9+2,8);al=r<e?1:Math.max(0,1-(r-e)*14);al*=n>.25?1:.6}const q=(b*256+a)*4;D[q]=D[q+1]=D[q+2]=255*(.6+n*.4);D[q+3]=Math.min(255,al*255)}
    x.putImageData(im,0,0);const t=this.tex=new THREE.CanvasTexture(cv);t.generateMipmaps=true;
    const m=new THREE.ShaderMaterial({uniforms:{t:{value:t},fogC:{value:new THREE.Color()}},transparent:true,depthWrite:false,premultipliedAlpha:true,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,
      vertexShader:'attribute vec4 a,b;attribute vec2 c;varying vec2 u;varying vec4 k;varying float e;void main(){float s=sin(c.x),q=cos(c.x);vec2 p=mat2(q,s,-s,q)*position.xy*a.w;vec4 v=viewMatrix*vec4(a.xyz,1.);v.xy+=p;float n=fract(abs(c.y)*.5)*2.;u=vec2((position.x*.5+.5)*.5+(n>.5?.5:0.),position.y*.5+.5);e=c.y>=2.?1.:0.;k=b;gl_Position=projectionMatrix*v;}',
      fragmentShader:'uniform sampler2D t;varying vec2 u;varying vec4 k;varying float e;void main(){vec4 x=texture2D(t,u);float al=x.a*k.a;gl_FragColor=vec4(x.rgb*k.rgb*al,al*(1.-e));}'});
    const me=this.mesh=new THREE.Mesh(g,m);me.frustumCulled=false;me.renderOrder=60;scene.add(me);g.instanceCount=0;
    // decals: 0 bullet holes, 1 blood
    const dt=(draw)=>{const c=document.createElement('canvas');c.width=c.height=128;draw(c.getContext('2d'));const q=new THREE.CanvasTexture(c);q.colorSpace=THREE.SRGBColorSpace;return q};
    const hole=dt(x=>{const g=x.createRadialGradient(64,64,4,64,64,60);g.addColorStop(0,'rgba(8,8,8,1)');g.addColorStop(.18,'rgba(14,13,12,1)');g.addColorStop(.24,'rgba(150,142,130,.95)');g.addColorStop(.5,'rgba(150,145,138,.45)');g.addColorStop(1,'rgba(150,145,138,0)');x.fillStyle=g;x.beginPath();for(let i=0;i<=40;i++){const a=i/40*6.283,r=30+Math.random()*30;x.lineTo(64+Math.cos(a)*r,64+Math.sin(a)*r)}x.fill()});
    const blood=dt(x=>{for(let i=0;i<90;i++){const a=Math.random()*6.283,r=Math.pow(Math.random(),1.6)*56,s=(60-r)*.38*Math.random()+1;x.fillStyle=`rgba(${38+Math.random()*22|0},2,2,${.55+Math.random()*.45})`;x.beginPath();x.ellipse(64+Math.cos(a)*r,64+Math.sin(a)*r,s,s*(.5+Math.random()*.5),a,0,7);x.fill()}});
    const splinter=dt(x=>{
      // Radial and circumferential cracks, with a chipped rim around the impact.
      x.translate(64,64);x.lineJoin='round';
      for(let i=0;i<13;i++){
        x.rotate(Math.PI*2/13);const reach=rnd(26,60);
        x.beginPath();x.moveTo(0,0);
        for(let r=4;r<reach;r+=5)x.lineTo(r,rnd(-2.1,2.1));
        x.lineWidth=rnd(.6,1.6);x.strokeStyle='#eaf5e8ce';x.stroke();
        for(let r=8;r<reach*.83;r+=rnd(9,17)){
          x.beginPath();x.moveTo(r,0);x.lineTo(r+rnd(-5,4),r*.25);
          x.lineTo(r*.885,r*.465);x.lineWidth=.85;x.strokeStyle='#bccdcfb2';x.stroke()
        }
      }
      x.fillStyle='#101515';x.beginPath();x.arc(0,0,5,0,6.29);x.fill();x.lineWidth=2;x.stroke()
    });
    this.dec=[[hole,70,.95],[blood,48,.18],[splinter,24,.22]].map(([t,n,ro])=>{const m=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1),new THREE.MeshStandardMaterial({map:t,transparent:true,depthWrite:false,roughness:ro,polygonOffset:true,polygonOffsetFactor:-8,polygonOffsetUnits:-8}),n);m.frustumCulled=false;m.count=0;m.renderOrder=22;m.receiveShadow=true;m.userData.i=0;m.userData.n=n;scene.add(m);return m});
    this.dec[2].visible=false;this.pools=[];
    // brass
    const sg=new THREE.CylinderGeometry(.0042,.0048,.037,7).rotateZ(Math.PI/2);this.shell=new THREE.InstancedMesh(sg,new THREE.MeshStandardMaterial({color:0xb88a45,metalness:.9,roughness:.3}),26);this.shell.frustumCulled=false;this.shell.count=0;scene.add(this.shell);this.sh=[];this.si=0;
    this.M=new THREE.Matrix4();this.Q=new THREE.Quaternion();this.E=new THREE.Euler();this.Z=new THREE.Vector3(0,0,1);this.V=new THREE.Vector3();this.S=new THREE.Vector3()}
  add(o){const p=this.p[this.i=(this.i+1)%this.N];Object.assign(p,{fl:this.floor??-9,vx:0,vy:0,vz:0,g:0,dr:1,s:.1,gs:0,a:1,l:1,L:1,rot:Math.random()*6.28,vr:rnd(-1,1),k:0,add:0,r:1,gn:1,b:1},o);p.L=p.l}
  blood(x,y,z,d,big){const n=big?15:8;for(let i=0;i<n;i++){const s=rnd(.6,3.2)*(big?1.4:1);this.add({x,y,z,vx:d.x*s+rnd(-1,1),vy:d.y*s+rnd(-.3,1.5),vz:d.z*s+rnd(-1,1),g:7,dr:2.2,s:rnd(.02,.06),gs:rnd(.05,.18),a:.95,l:rnd(.25,.6),k:Math.random()<.5?1:0,r:.035,gn:.002,b:.0016})}
    for(let i=0;i<(big?5:2);i++)this.add({x,y,z,vx:d.x*rnd(.3,1.2),vy:rnd(0,.4),vz:d.z*rnd(.3,1.2),dr:3,s:.09,gs:.55,a:.42,l:rnd(.35,.7),r:.03,gn:.003,b:.0025})}
  // One reusable batch of dropped slivers. Add it only after the first break.
  shards(x,y,z,bottle=false){
    if(!this.bits){
      const g=new THREE.BufferGeometry();
      g.setAttribute('position',new THREE.Float32BufferAttribute([-.56,0,-.18,.06,.04,.51,.65,0,-.36],3));
      const mat=new THREE.MeshBasicMaterial({side:THREE.DoubleSide,transparent:true,opacity:.67,depthWrite:false});
      mat.forceSinglePass=true;
      this.bits=new THREE.InstancedMesh(g,mat,64);this.bits.count=this.bitIndex=0;
      this.bits.renderOrder=23;this.s.add(this.bits);
    }
    const m=this.bits,c=new THREE.Color(),base=this.w.groundY(x,z,y);
    for(let i=0;i<10;i++){
      const j=this.bitIndex++%64,X=x+rnd(-.37,.37),Z=z+rnd(-.37,.37),Y=this.w.groundY(X,Z,base);
      if(Math.abs(Y-base)>.28)continue;
      const scale=rnd(.022,.079);
      this.M.makeRotationY(rnd(0,6.28)).scale(this.S.set(scale,scale,scale*rnd(.42,1.3))).setPosition(X,Y+.007,Z);
      m.setMatrixAt(j,this.M);m.setColorAt(j,c.setHex(bottle?0x72a891:0xb5d8de).multiplyScalar(rnd(.08,.74)));
      m.count=Math.max(m.count,j+1)
    }
    m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true;
    m.computeBoundingSphere();m.visible=true
  }
  impact(x,y,z,n,k){
    if(k==='steel'||k==='metalP'||/^(car|bus)b?$/.test(k)){
      for(let i=0;i<4;i++)this.add({x,y,z,vx:n.x*2+rnd(-1,1),vy:n.y*2+rnd(.4,2.2),vz:n.z*2+rnd(-1,1),g:9,dr:1,s:.013,gs:-.04,a:.9,l:rnd(.09,.22),k:1,add:1,r:3,gn:.94,b:.25})
    }
    if(k==='glassd'||k?.startsWith('e_glass')){
      for(let i=0;i<9;i++)this.add({x,y,z,vx:n.x*1.6+rnd(-1,1),vy:rnd(.2,2),vz:n.z*1.6+rnd(-1,1),g:9,dr:.6,s:rnd(.01,.03),a:.87,l:rnd(.3,.8),k:1,r:.55,gn:.68,b:.72});
      this.dec[2].visible=true;this.decal(2,x+n.x*.006,y+n.y*.006,z+n.z*.006,n,rnd(.20,.32));return
    }
    const c=k==='ground'?[.06,.055,.045]:k==='glass'?[.12,.13,.14]:[.10,.095,.085];for(let i=0;i<6;i++){const s=rnd(.5,2.6);this.add({x,y,z,vx:n.x*s+rnd(-.5,.5),vy:n.y*s+rnd(-.1,.9),vz:n.z*s+rnd(-.5,.5),dr:3.4,g:.5,s:rnd(.03,.07),gs:rnd(.35,.95),a:.5,l:rnd(.4,1.1),r:c[0],gn:c[1],b:c[2]})}
    for(let i=0;i<5;i++)this.add({x,y,z,vx:n.x*rnd(1,4)+rnd(-1.4,1.4),vy:n.y*rnd(1,4)+rnd(0,2.2),vz:n.z*rnd(1,4)+rnd(-1.4,1.4),g:9.8,s:rnd(.006,.014),a:1,l:rnd(.35,.7),k:1,r:c[0]*.6,gn:c[1]*.6,b:c[2]*.6});
    if(k!=='ground'&&k!=='wood')this.decal(0,x+n.x*.004,y+n.y*.004,z+n.z*.004,n,rnd(.07,.11))}
  muzzle(p,d,k,indoors=false){if(k==='shotgun'||k==='rifle'){const s=k==='shotgun'?1.7:1.15;for(let i=0;i<(k==='shotgun'?4:2);i++)this.add({x:p.x+d.x*.05*i,y:p.y+d.y*.05*i,z:p.z+d.z*.05*i,vx:d.x*2,vy:d.y*2,vz:d.z*2,l:.045,s:rnd(.022,.036)*s,gs:.7*s,a:1,k:1,add:1,r:1.8,gn:.9,b:.3})}this.add({x:p.x,y:p.y,z:p.z,l:.04,s:rnd(.022,.036),gs:.5,a:1,k:1,add:1,r:1.6,gn:.8,b:.28});this.add({x:p.x+d.x*.03,y:p.y+d.y*.03,z:p.z+d.z*.03,l:.035,s:rnd(.012,.02),a:1,k:0,add:1,r:4,gn:2.4,b:1});
    for(let i=0;i<3;i++)this.add({x:p.x+d.x*.05,y:p.y+d.y*.05,z:p.z+d.z*.05,vx:d.x*rnd(.6,1.8)+rnd(-.15,.15),vy:d.y*1.2+rnd(.05,.3),vz:d.z*rnd(.6,1.8)+rnd(-.15,.15),dr:3.5,s:.02,gs:indoors?.19:.30,a:indoors?.088:.12,l:indoors?rnd(.86,1.6):rnd(.4,.9),r:.10,gn:.10,b:.10})}
  decal(t,x,y,z,n,s,grow){const m=this.dec[t],u=m.userData,i=u.i;u.i=(u.i+1)%u.n;m.count=Math.max(m.count,i+1);this.Q.setFromUnitVectors(this.Z,n);this.E.set(0,0,Math.random()*6.28);const q=new THREE.Quaternion().setFromEuler(this.E);const Q=this.Q.clone().multiply(q);
    this.M.compose(this.V.set(x,y,z),Q,this.S.set(s,s,1));m.setMatrixAt(i,this.M);m.instanceMatrix.needsUpdate=true;if(grow){this.pools=this.pools.filter(o=>o.i!==i);this.pools.push({m,i,x,y,z,Q,s,to:grow,t:0})}}
  eject(p,r,u,big){const o={big:big?2.1:1,x:p.x,y:p.y,z:p.z,vx:r.x*rnd(1.8,3)+u.x*rnd(.6,1.6),vy:r.y*2+u.y*rnd(1,2)+.5,vz:r.z*rnd(1.8,3)+u.z*rnd(.6,1.6),rx:0,ry:rnd(0,6),rz:0,w:rnd(12,30),l:9,b:0};this.sh[this.si]=o;this.si=(this.si+1)%26;this.shell.count=Math.max(this.shell.count,this.sh.length)}
  update(dt,snd,lp){let n=0;const A=this.A.array,B=this.B.array,C=this.C.array;
    for(const p of this.p){if(p.l<=0)continue;p.l-=dt;if(p.l<=0)continue;const f=Math.exp(-p.dr*dt*(p.g>5?0.15:1));p.vx*=f;p.vy=p.vy*f-p.g*dt;p.vz*=f;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;p.s+=p.gs*dt;p.rot+=p.vr*dt;
      if(p.vy<0&&p.y<(p.fl??-9)+.02){p.y=(p.fl??-9)+.02;p.vx=p.vz=p.vy=0;p.l=Math.min(p.l,.15)}
      const u=p.l/p.L,i=n*4;A[i]=p.x;A[i+1]=p.y;A[i+2]=p.z;A[i+3]=p.s;B[i]=p.r;B[i+1]=p.gn;B[i+2]=p.b;B[i+3]=p.a*(p.add?1:Math.min(1,u*1.6));C[n*2]=p.rot;C[n*2+1]=p.k+(p.add?2:0);n++}
    this.mesh.geometry.instanceCount=n;this.mesh.visible=n>0;if(n){this.A.needsUpdate=this.B.needsUpdate=this.C.needsUpdate=true}
    for(let k=this.pools.length-1;k>=0;k--){const o=this.pools[k];o.t+=dt/5;const s=o.s+(o.to-o.s)*Math.min(1,1-Math.pow(1-Math.min(1,o.t),3));this.M.compose(this.V.set(o.x,o.y,o.z),o.Q,this.S.set(s,s,1));o.m.setMatrixAt(o.i,this.M);o.m.instanceMatrix.needsUpdate=true;if(o.t>=1)this.pools.splice(k,1)}
    let any=false;this.sh.forEach((o,i)=>{if(o.l<=0)return;any=true;o.l-=dt;if(o.b<4){o.vy-=9.8*dt;o.x+=o.vx*dt;o.y+=o.vy*dt;o.z+=o.vz*dt;o.rx+=o.w*dt;o.rz+=o.w*.6*dt;const g=this.w.groundY(o.x,o.z,o.y)+.005;if(o.y<g){o.y=g;o.vy*=-.35;o.vx*=.5;o.vz*=.5;o.w*=.4;if(!o.b)snd?.(o);o.b++}if(o.b>=4)o.rx=o.rz=0}
      this.E.set(o.rx,o.ry,o.rz);this.Q.setFromEuler(this.E);this.M.compose(this.V.set(o.x,o.y,o.z),this.Q,this.S.setScalar(o.big||1));this.shell.setMatrixAt(i,this.M)});if(any)this.shell.instanceMatrix.needsUpdate=true}
  reset(){this.dec[2].visible=false;if(this.bits){this.bits.count=this.bitIndex=0;this.bits.visible=false}this.dec.forEach(m=>{m.count=0;m.userData.i=0});this.pools=[];this.p.forEach(p=>p.l=0);this.sh=[];this.si=0;this.shell.count=0}
}
