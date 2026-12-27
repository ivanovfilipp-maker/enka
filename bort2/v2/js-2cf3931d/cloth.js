// Bed linen on the lines of the yard: a sheet of points on threads, pushed aside by whoever runs through it.
import*as THREE from'three';
const NX=16,NY=12,ST=1/72,R=.27;
const S=[[-20.5,-8.6,-22.2,-16.8,-.65,.0786,.1573,1.2609,.3932,.6640,.6197,.4703],[-20.5,-8.6,-22.2,-16.8,-.65,.5908,.1904,1.3215,1.3915,.7643,.7525,.7055],[-20.5,-8.6,-22.2,-16.8,0,.0968,.0972,1.4930,.2567,.8940,.8344,.6333],[-20.5,-8.6,-22.2,-16.8,0,.5376,.1849,1.2934,2.6677,.9407,.8780,.6663],[-20.5,-8.6,-22.2,-16.8,.65,.2593,.1666,1.2216,3.4441,.8544,.5810,.5468],[-20.5,-8.6,-22.2,-16.8,.65,.6646,.1273,1.3953,5.7878,.5821,.6986,.8926],[-26.4,-9.3,-27.8,-17.2,-.65,.0783,.1119,1.2758,.1189,.9279,.8936,.8111],[-26.4,-9.3,-27.8,-17.2,-.65,.2579,.2169,1.0835,1.6601,.4449,.5338,.6821],[-26.4,-9.3,-27.8,-17.2,0,.4055,.1100,1.3953,1.4932,.7342,.6853,.5201],[-26.4,-9.3,-27.8,-17.2,.65,.0509,.1343,1.4518,1.1708,.7871,.7346,.5575],[-26.4,-9.3,-27.8,-17.2,.65,.2526,.1532,1.1829,.4865,.8987,.8654,.7855],[-26.4,-9.3,-27.8,-17.2,.65,.5654,.1612,1.4194,5.9837,.7786,.7666,.7187],[-26.4,-9.3,-27.8,-17.2,.65,.8103,.1237,1.4106,2.6155,.5229,.6275,.8018],[-31,-16.6,-38.6,-18,-.65,.4456,.2169,1.0665,3.8938,1.0078,.9923,.9303],[-31,-16.6,-38.6,-18,-.65,.7073,.1612,1.1905,1.4960,.8794,.8207,.6229],[-31,-16.6,-38.6,-18,0,.0718,.2102,1.2720,.8326,.9509,.9157,.8311],[-31,-16.6,-38.6,-18,0,.3285,.1037,1.5467,5.7608,.7689,.7571,.7098],[-31,-16.6,-38.6,-18,0,.7373,.1259,1.6021,1.7927,.8004,.5443,.5122],[-31,-16.6,-38.6,-18,.65,.0675,.1115,1.2218,3.5759,.9813,.9450,.8578],[-31,-16.6,-38.6,-18,.65,.2176,.1472,1.2245,2.8873,.9440,.9295,.8714],[-31,-16.6,-38.6,-18,.65,.4022,.2234,1.0630,.1084,.9337,.6349,.5975],[-31,-16.6,-38.6,-18,.65,.7032,.1746,1.0552,3.7423,1.0252,1.0094,.9463]];
// Stain the existing grid once. Weathering stays fixed to the fabric when it moves.
function weather(gx,gy,ph,r,g,b,vc,ix){
  let seed=1+Math.round(ph*1048576);
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const fade=.26+.33*rand(),grey=(r+g+b)/3,age=.54+.41*rand();
  const base=[r,g,b].map(t=>(t*(1-fade)+grey*fade)*(.83+.08*rand()));
  const tears=Array.from({length:1+Math.floor(rand()*3)},()=>[
    1+Math.floor(rand()*(gx-3)),1+Math.floor(rand()**1.8*4)
  ]);
  const stains=Array.from({length:12},(_,i)=>({
    x:rand(),y:i<6?.74+rand()*.27:rand(),
    w:.024+rand()*.14,h:.03+rand()*.18,opacity:.3+rand()*.54
  }));
  const color=(n,dim)=>Math.min(255,Math.round(127.5*Math.sqrt(Math.max(.008,base[n]*dim))));
  for(let j=0;j<gy;j++)for(let i=0;i<gx;i++){
    const k=j*gx+i,u=i/(gx-1),v=j/(gy-1);
    const edge=Math.min(u,1-u),tide=v+.04*Math.sin(u*17+ph)+.04*Math.sin(u*41)+.06*(rand()-.5);
    let grime=.14+Math.max(0,tide-.66)*1.42+.2*(edge<.04)+.15*(j===0);
    for(const s of stains){
      const f=1-((u-s.x)/s.w)**2-((v-s.y)/s.h)**2;
      if(f>0)grime+=f*s.opacity*(.65+.7*rand());
    }
    if(j<5&&Math.min(i%10,10-i%10)<1)grime+=.47*(1-j*.2);
    const grit=rand();
    const dirt=Math.min(.97,(grime+(grit<.04?.34:grit*.17))*age);
    const light=(1-.70*dirt)*(.89+.1*Math.sin(u*29+ph)+.08*rand());
    vc.set([color(0,light*1.05),color(1,light*(.94-.24*dirt)),color(2,light*(.83-.4*dirt)),255],k*4);
    if(i+1===gx||j+1===gy)continue;
    const hem=gy-1-j;
    const rip=tears.find(([x,h])=>hem<=h&&i===x);
    const worn=hem===1&&rand()<.14;
    if(rip&&hem<rip[1])continue;
    // The remaining triangle joins both upper corners, so the hem never floats.
    if((rip||worn)&&rand()<.5)ix.push(k,k+gx+1,k+1);
    else{
      ix.push(k,k+gx,k+1);
      if(!rip&&!worn)ix.push(k+1,k+gx,k+gx+1);
    }
  }
}
class Sheet{
  constructor(d,mat){const[X0,Y0,X1,Y1,Off,T,W,H,ph,r,g,b]=d,gz=-.42,a=Math.atan2(Y1-Y0,X1-X0),Ln=Math.hypot(X1-X0,Y1-Y0),ux=Math.cos(a),uy=Math.sin(a),sag=t=>gz+2.2-.16*Math.sin(Math.PI*t),n=NX*NY;this.ph=ph;this.c=[X0+ux*Ln*(T+W*.5),sag(T+W*.5)-H*.5,-(Y0+uy*Ln*(T+W*.5))];
    const P=this.P=new Float32Array(n*3);for(let j=0;j<NY;j++)for(let i=0;i<NX;i++){const u=i/(NX-1),v=j/(NY-1),q=T+W*u,dd=.10*v*Math.sin(u*7+ph)+.05*Math.sin(u*15+ph*2)*v+.07*v*v+.034*Math.sin(u*3*Math.PI*2+ph*.3)*(.25+.75*v)+.012*Math.sin(u*47+ph)*v,k=(j*NX+i)*3;P[k]=X0+ux*Ln*q-uy*(Off+dd);P[k+1]=sag(q)-H*v*(1+.03*Math.sin(u*5+ph));P[k+2]=-(Y0+uy*Ln*q+ux*(Off+dd))}
    this.Q=P.slice();const E=[],L=[],D=(x,y)=>Math.hypot(P[x*3]-P[y*3],P[x*3+1]-P[y*3+1],P[x*3+2]-P[y*3+2]),add=(x,y)=>{E.push(x,y);L.push(D(x,y))},I=(i,j)=>j*NX+i;for(let j=0;j<NY;j++)for(let i=0;i<NX;i++){if(i+1<NX)add(I(i,j),I(i+1,j));if(j+1<NY)add(I(i,j),I(i,j+1));if(i+1<NX&&j+1<NY){add(I(i,j),I(i+1,j+1));add(I(i+1,j),I(i,j+1))}if(i+2<NX)add(I(i,j),I(i+2,j));if(j+2<NY)add(I(i,j),I(i,j+2))}
    this.E=new Uint16Array(E);this.L=new Float32Array(L);this.ln=new Float32Array(n);for(let k=0;k<n;k++)this.ln[k]=D(k,k%NX)*1.06+(k>=NX?.01:0);
    // drawn twice as fine as it is counted
    const gx=NX*2-1,gy=NY*2-1,m=gx*gy,G=this.g=new THREE.BufferGeometry(),uv=new Float32Array(m*2),vc=new Uint8Array(m*4),ix=[];this.gx=gx;this.gy=gy;for(let j=0;j<gy;j++)for(let i=0;i<gx;i++){const k=j*gx+i;uv[k*2]=i/(gx-1)*W*Ln/.5;uv[k*2+1]=j/(gy-1)*H/.5;}
    weather(gx,gy,ph,r,g,b,vc,ix);
    this.pa=new THREE.BufferAttribute(new Float32Array(m*3),3);this.na=new THREE.BufferAttribute(new Float32Array(m*3),3);G.setAttribute('position',this.pa);G.setAttribute('normal',this.na);G.setAttribute('uv',new THREE.BufferAttribute(uv,2));G.setAttribute('vc',new THREE.BufferAttribute(vc,4,true));G.setIndex(ix);G.boundingSphere=new THREE.Sphere(new THREE.Vector3(...this.c),H*1.5);
    this.m=new THREE.Mesh(G,mat);this.m.castShadow=this.m.receiveShadow=true;this.t=0;this.warm=0;this.acc=0;this.sd=0;this.hit=0;this.draw()}
  pin(k){return k<NX&&k%5===0}
  step(t,who){const{P,Q,E,L,ln}=this,n=NX*NY,dt=ST,g=-9.8*dt*dt,dm=Math.exp(-dt*1.5),w=(14+10*Math.sin(t*1.1+this.ph))*dt*dt*.0028;
    for(let k=0;k<n;k++){if(this.pin(k))continue;const a=k*3,q=w*(.6+.4*Math.sin(t*2.3+k*.37));let x=P[a]-Q[a],y=P[a+1]-Q[a+1],z=P[a+2]-Q[a+2];const l=Math.hypot(x,y,z),c=l>.14?.14/l*dm:dm;Q[a]=P[a];Q[a+1]=P[a+1];Q[a+2]=P[a+2];P[a]+=x*c+5.5*q;P[a+1]+=y*c+g;P[a+2]+=z*c+3*q}
    for(let it=0;it<8;it++){for(let c=0;c<L.length;c++){const x=E[c*2],y=E[c*2+1],a=x*3,b=y*3;let u=P[b]-P[a],v=P[b+1]-P[a+1],w=P[b+2]-P[a+2];const d=Math.sqrt(u*u+v*v+w*w);if(d<1e-4)continue;let k=(d-L[c])/d;k*=k<0?.3:.5;const p=x<NX&&x%5===0,q=y<NX&&y%5===0;if(p&&q)continue;const i=p?0:q?2:1,j=q?0:p?2:1;u*=k;v*=k;w*=k;P[a]+=u*i;P[a+1]+=v*i;P[a+2]+=w*i;P[b]-=u*j;P[b+1]-=v*j;P[b+2]-=w*j}
      for(let k=NX;k<n;k++){const a=k*3,b=k%NX*3;let u=P[a]-P[b],v=P[a+1]-P[b+1],w=P[a+2]-P[b+2],d=Math.sqrt(u*u+v*v+w*w);if(d>ln[k]){const s=ln[k]/d;P[a]=P[b]+u*s;P[a+1]=P[b+1]+v*s;P[a+2]=P[b+2]+w*s}
        if(it<3)continue;for(const o of who){const cy=Math.min(P[a+1],o[1]-R),x=P[a]-o[0],y=P[a+1]-cy,z=P[a+2]-o[2],r=Math.sqrt(x*x+y*y+z*z);if(r>=R||r<1e-4||d>ln[k]*.995&&it>5)continue;const s=R/r;P[a]=o[0]+x*s;P[a+1]=cy+y*s;P[a+2]=o[2]+z*s;for(let e=0;e<3;e++)Q[a+e]+=(P[a+e]-Q[a+e])*.35;this.hit=1}}}}
  draw(){const{P,gx,gy}=this,A=this.pa.array,N=this.na.array;for(let j=0;j<gy;j++)for(let i=0;i<gx;i++){const k=(j*gx+i)*3,a=((j>>1)*NX+(i>>1))*3,b=((j+1>>1)*NX+(i>>1))*3,c=((j>>1)*NX+(i+1>>1))*3,d=((j+1>>1)*NX+(i+1>>1))*3;for(let e=0;e<3;e++)A[k+e]=(P[a+e]+P[b+e]+P[c+e]+P[d+e])*.25}
    // round the in-between points along the width
    for(let j=0;j<gy;j++)for(let i=1;i<gx-1;i+=2){const k=(j*gx+i)*3,l=Math.max(0,i-3),r=Math.min(gx-1,i+3),a=(j*gx+l)*3,b=(j*gx+r)*3;for(let e=0;e<3;e++)A[k+e]=A[k+e]*1.125-(A[a+e]+A[b+e])*.0625}
    for(let j=0;j<gy;j++)for(let i=0;i<gx;i++){const k=(j*gx+i)*3,l=(j*gx+Math.max(0,i-1))*3,r=(j*gx+Math.min(gx-1,i+1))*3,u=(Math.max(0,j-1)*gx+i)*3,d=(Math.min(gy-1,j+1)*gx+i)*3,x=A[r]-A[l],y=A[r+1]-A[l+1],z=A[r+2]-A[l+2],p=A[d]-A[u],q=A[d+1]-A[u+1],s=A[d+2]-A[u+2];let nx=q*z-s*y,ny=s*x-p*z,nz=p*y-q*x;const h=-1/(Math.hypot(nx,ny,nz)||1);N[k]=nx*h;N[k+1]=ny*h;N[k+2]=nz*h}
    this.pa.needsUpdate=this.na.needsUpdate=true}}
export class Linen{
  constructor(world,scene){const mat=world.mat('linen','dyn',{sh:world.zoneSH('Y'),env:world.env.Y,occ:.5,key:'cl'});mat.side=THREE.DoubleSide;this.L=S.map(d=>new Sheet(d,mat));this.g=new THREE.Group();for(const s of this.L)this.g.add(s.m);scene.add(this.g);this.n=0}
  update(dt,P,list,snd,vis){this.g.visible=vis;if(!vis)return;this.n++;let i=0;for(const s of this.L){i++;const d=Math.hypot(P.x-s.c[0],P.z-s.c[2]);if(d>26)continue;const who=[];if(Math.hypot(P.x-s.c[0],P.z-s.c[2])<2.4)who.push([P.x,P.y+(P.eye||1.62)+.1,P.z]);for(const z of list)if(!z.dead&&Math.hypot(z.x-s.c[0],z.z-s.c[2])<2.4)who.push([z.x,z.y+1.72,z.z]);
      s.t+=dt;s.warm=who.length?4:Math.max(0,s.warm-dt);s.sd-=dt;s.acc+=dt;if(s.warm<=0&&(this.n+i)%(d>12?6:3)){continue}const was=s.hit;s.hit=0;let k=0;while(s.acc>=ST&&k<4){s.step(s.t,who);s.acc-=ST;k++}if(k>=4)s.acc=0;if(k)s.draw();else s.hit=was;
      if(s.hit&&!was&&s.sd<=0){const o={pos:{x:s.c[0],y:s.c[1]+.4,z:s.c[2]}};snd.play('cloth',1.1,{...o,rate:.8});snd.play('whoosh',.25,{...o,rate:.6});s.sd=.55}}}}
