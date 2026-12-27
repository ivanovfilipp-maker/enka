// Where to go and what to touch: a mark that leads along the walkable way, a small map with the route, a soft light on things to use.
import * as THREE from 'three';
const cl=(x,a,b)=>x<a?a:x>b?b:x,$=i=>document.getElementById(i);
// ---------- ways: nodes on a grid, over several floors if need be; next step to the target for every node
export class Way{
  // w,h,c,x0,y0: grid (yb grows to the north); X,Y,Z: nodes; at(cell)->list of nodes
  constructor(o){Object.assign(this,o);const N=this.N=this.X.length;this.nb=new Int32Array(N*8).fill(-1);this.edge=new Uint8Array(N);const D=[[1,0],[0,1],[-1,0],[0,-1],[1,1],[-1,1],[-1,-1],[1,-1]];
    for(let n=0;n<N;n++){const i=this.I[n],j=this.J[n],y=this.Y[n];for(let k=0;k<4;k++){const t=this.node(i+D[k][0],j+D[k][1],y);this.nb[n*8+k]=t;if(t<0)this.edge[n]=1}}
    for(let n=0;n<N;n++)for(let k=0;k<4;k++){const a=this.nb[n*8+k],b=this.nb[n*8+(k+1)%4];if(a<0||b<0)continue;const t=this.nb[a*8+(k+1)%4];if(t>=0&&t===this.nb[b*8+k])this.nb[n*8+4+k]=t}
    this.next=new Int32Array(N).fill(-1);this.d=new Int32Array(N);this.goal=-1}
  node(i,j,y,tol=this.tol){if(i<0||j<0||i>=this.w||j>=this.h)return-1;let n=this.head[j*this.w+i];while(n>=0){if(Math.abs(this.Y[n]-y)<tol)return n;n=this.link[n]}return-1}
  find(x,z,y,R=6){const i=(x-this.x0)/this.c|0,j=(-z-this.y0)/this.c|0,T=Math.max(this.tol,1.1);let b=-1,bd=1e9;for(let r=0;r<=R;r++){for(let v=-r;v<=r;v++)for(let u=-r;u<=r;u++){if(Math.max(Math.abs(u),Math.abs(v))!==r)continue;const n=this.node(i+u,j+v,y,T);if(n<0||!this.live(n))continue;const d=(this.X[n]-x)**2+(this.Z[n]-z)**2+(this.Y[n]-y)**2;if(d<bd){bd=d;b=n}}if(b>=0&&r>0)break}return b}
  live(n){return this.goal<0||this.next[n]>=0||n===this.goal}
  set(x,z,y){this.goal=-1;const s=this.find(x,z,y,9);this.next.fill(-1);if(s<0)return false;const d=this.d.fill(1<<30),B=Array.from({length:16},()=>[]),nb=this.nb,E=this.edge;d[s]=0;B[0].push(s);let left=1;for(let c=0;left>0;c++){const q=B[c&15];while(q.length){const n=q.pop();left--;if(d[n]!==c)continue;for(let k=0;k<8;k++){const t=nb[n*8+k];if(t<0)continue;const e=c+(k<4?5:7)+(E[t]?4:0);if(e<d[t]){d[t]=e;this.next[t]=n;B[e&15].push(t);left++}}}}this.goal=s;return true}
  clear(ax,az,ay,bx,bz){const L=Math.hypot(bx-ax,bz-az),n=Math.ceil(L/this.c*1.6);let y=ay;for(let k=1;k<=n;k++){const t=k/n,m=this.node((ax+(bx-ax)*t-this.x0)/this.c|0,(-(az+(bz-az)*t)-this.y0)/this.c|0,y,this.tol*1.5);if(m<0)return false;y=this.Y[m]}return true}
  // heading for the next few steps
  dir(x,z,y,out){let n=this.find(x,z,y);if(n<0||this.goal<0)return false;if(n===this.goal)return false;let b=-1;for(let k=0;k<9&&n!==this.goal;k++){n=this.next[n];if(n<0)break;if(b<0||this.clear(x,z,y,this.X[n],this.Z[n]))b=n;else break}if(b<0)return false;out.set(this.X[b]-x,0,this.Z[b]-z);if(out.lengthSq()<1e-4)return false;out.normalize();return true}
  // corners of the way from here, the first one is the furthest point in a straight line
  path(x,z,y){let n=this.find(x,z,y);if(n<0||this.goal<0)return null;const L=[n];while(n!==this.goal&&L.length<4000){n=this.next[n];if(n<0)return null;L.push(n)}const o=[[x,y,z]];let i=0;let px=x,pz=z,py=y;while(i<L.length-1){let j=i+1,s=1;for(let k=i+1;k<L.length;k+=s){if(this.clear(px,pz,py,this.X[L[k]],this.Z[L[k]])){j=k;if(k-i>12)s=3}else if(k>i+2)break}if(L.length-1-j<3&&this.clear(px,pz,py,this.X[this.goal],this.Z[this.goal]))j=L.length-1;i=j;px=this.X[L[i]];pz=this.Z[L[i]];py=this.Y[L[i]];o.push([px,py,pz])}return o}
}
const lists=(X,Y,Z,I,J,w,h)=>{const head=new Int32Array(w*h).fill(-1),link=new Int32Array(X.length);for(let n=0;n<X.length;n++){const c=J[n]*w+I[n];link[n]=head[c];head[c]=n}return{X,Y,Z,I,J,head,link,w,h}};
// floors and stairs: try every step with the body itself, locked doors count as open
export function floors(world,x0,x1,b0,b1,seed,c=.2){const w=Math.round((x1-x0)/c),h=Math.round((b1-b0)/c),X=[],Y=[],Z=[],I=[],J=[],S=new Set(),p=new THREE.Vector3(),off=world.solids.filter(s=>s[7]).map(s=>[s,s[6]]);for(const[s]of off)s[6]='off';
  const key=(i,j,y)=>(j*w+i)*64+Math.round(y/.35)+4,free=(x,z,y)=>{p.set(x,0,z);world.push(p,.21,y);return Math.hypot(p.x-x,p.z-z)<.03},q=[];const add=(i,j,y0,first)=>{if(i<0||j<0||i>=w||j>=h)return;const x=x0+(i+.5)*c,z=-(b0+(j+.5)*c),y=world.groundY(x,z,y0);if(!first&&Math.abs(y-y0)>.28)return;const k=key(i,j,y);if(S.has(k)||S.has(k+1)||S.has(k-1))return;S.add(k);if(!free(x,z,y))return;q.push(X.length);X.push(x);Y.push(y);Z.push(z);I.push(i);J.push(j)};
  for(const s of seed)add((s[0]-x0)/c|0,(s[1]-b0)/c|0,s[2],1);for(let a=0;a<q.length;a++){const n=q[a];add(I[n]+1,J[n],Y[n]);add(I[n]-1,J[n],Y[n]);add(I[n],J[n]+1,Y[n]);add(I[n],J[n]-1,Y[n])}for(const[s,v]of off)s[6]=v;
  return new Way({...lists(X,Y,Z,I,J,w,h),c,x0,y0:b0,tol:.3})}
// the walk map of a big level, two cells in one
export function field(g,gy,min=3){const w=g.w>>1,h=g.h>>1,c=g.c*2,X=[],Y=[],Z=[],I=[],J=[];for(let j=0;j<h;j++)for(let i=0;i<w;i++){let k=0,sx=0,sy=0;for(let a=0;a<2;a++)for(let b=0;b<2;b++)if(g.d[(j*2+a)*g.w+i*2+b]&8){k++;sx+=b;sy+=a}if(k<min)continue;const x=g.x0+(i*2+sx/k+.5)*g.c,z=-(g.y0+(j*2+sy/k+.5)*g.c);X.push(x);Y.push(0);Z.push(z);I.push(i);J.push(j)}
  const o=new Way({...lists(X,Y,Z,I,J,w,h),c,x0:g.x0,y0:g.y0,tol:9});for(let n=0;n<X.length;n++)Y[n]=gy(X[n],Z[n]);return o}
// ---------- the guide itself
export class Guide{
  constructor(E){this.E=E;this.way=null;this.on=true;this.t=0;this.tm=0;this.m=new THREE.Vector3();this.p=new THREE.Vector3();this.v=new THREE.Vector3();this.v2=new THREE.Vector3();this.cv=$('map');this.x=this.cv.getContext('2d');this.lv={};this.dots=[];for(let i=0;i<6;i++){const e=document.createElement('i');e.className='dot';$('dots').append(e);this.dots.push(e)}
    const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),r=x.createRadialGradient(32,32,1,32,32,32);r.addColorStop(0,'rgba(255,255,255,.95)');r.addColorStop(.16,'rgba(255,255,255,.42)');r.addColorStop(.45,'rgba(255,255,255,.12)');r.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=r;x.fillRect(0,0,64,64);const t=new THREE.CanvasTexture(c);this.hal=[];for(let i=0;i<8;i++){const s=new THREE.Sprite(new THREE.SpriteMaterial({map:t,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true,fog:false,toneMapped:false}));s.visible=false;s.renderOrder=40;E.scene.add(s);this.hal.push(s)}}
  // target: null, an id of a thing, [x,yb,y], {foe:1} or a function that gives one of them
  target(){const{G}=this.E;let w=G.way,n=0;while(typeof w==='function'&&n++<4)w=w();if(!w)return null;if(typeof w==='string'){const i=this.E.items.find(i=>i.id===w);return i&&i.r<1e8?{x:i.x,y:i.y,z:i.z,i}:null}
    if(w.throwAt){
      // Aim at a spot to the side. Compensate for the arc of the bottle.
      const [x,yb]=w.throwAt,z=-yb,{P,world}=this.E,d=Math.hypot(P.x-x,P.z-z);
      const t=Math.max(0,d-.45)/12.5;
      return{x,z,y:world.groundY(x,z,P.gy)+4.9*t*t-2.6*t+.12,throwAt:true,far:'Бросок'};
    }
    if(w.pt)return{x:w.pt.x,y:w.pt.y+1.75,z:w.pt.z,foe:1};if(w.foe){const{P,horde}=this.E;let b=null,bd=1e9;for(const z of horde.list){if(z.dead||z.state==='idle'||z.state==='lie')continue;const d=Math.hypot(z.x-P.x,z.z-P.z)+Math.abs(z.y-P.gy)*2;if(d<bd){bd=d;b=z}}return b?{x:b.x,y:b.y+1.75,z:b.z,foe:1}:null}
    const[x,yb,y,far]=w;return{x,z:-yb,y:(y??this.E.world.groundY(x,-yb,0)+1.3),far}}
  reset(){$('nav').className='';this.T=null;this.fix=null;this.path=null;this.tm=9;this.lost=0;this.hid=1;this.lv={}}
  // what glows for this thing
  objs(i){const D=this.E.dyn;if(i.hl!==undefined)return[].concat(i.hl||[]).map(n=>D[n]).filter(Boolean);let b=null,bd=.75;for(const k in D){const o=D[k];if(!o.userData.hi||!o.visible)continue;const d=Math.hypot(o.position.x-i.x,(o.position.y-i.y)*.6,o.position.z-i.z);if(d<bd){bd=d;b=o}}return b?[b]:[]}
  step(dt){const{E}=this,{P,G,cam}=E,play=G.state==='play'&&!P.dead,quiet=!play||G.cam||document.body.classList.contains('ph');this.t+=dt;this.tm+=dt;
    if(this.tm>.2){this.tm=0;const T=this.T=play?this.target():null;this.path=null;this.len=0;if(T&&!T.foe&&!T.far&&this.way){const k=T.x.toFixed(1)+','+T.z.toFixed(1)+','+T.y.toFixed(1);if(k!==this.fix){this.fix=k;this.ok=this.way.set(T.x,T.z,T.i?T.y-.5:T.y-1.2)}if(this.ok)this.path=this.way.path(P.x,P.z,P.gy)}
      if(T){const p=this.path;if(p&&p.length>1){let L=0;for(let i=1;i<p.length;i++)L+=Math.hypot(p[i][0]-p[i-1][0],p[i][2]-p[i-1][2]);const e=p[p.length-1],g=Math.hypot(T.x-e[0],T.z-e[2]);this.len=L+g;
          // the furthest point in sight, never closer than a few steps
          if(p.length===2||L<(E.CN===4?1.2:2.6))this.m.set(T.x,T.y+(T.i?.30:0),T.z);else{let a=Math.max(E.CN===4?.85:3.2,Math.hypot(p[1][0]-p[0][0],p[1][2]-p[0][2])),i=1;for(;i<p.length;i++){const s=Math.hypot(p[i][0]-p[i-1][0],p[i][2]-p[i-1][2]);if(a<=s+1e-4||i===p.length-1){const u=cl(a/(s||1),0,1);this.m.set(p[i-1][0]+(p[i][0]-p[i-1][0])*u,p[i-1][1]+(p[i][1]-p[i-1][1])*u+(E.CN===4?1:1.3),p[i-1][2]+(p[i][2]-p[i-1][2])*u);break}a-=s}}}
        else{this.len=Math.hypot(T.x-P.x,T.z-P.z);this.m.set(T.x,T.y+(T.i?.30:0),T.z)}
        if(this.hid||this.p.distanceTo(this.m)>60||!!T.throwAt!==this.wasThrow)this.p.copy(this.m);this.wasThrow=!!T.throwAt}this.scan()}
    this.mark(dt,quiet);this.glow(dt,quiet);if((this.mt=(this.mt||0)+dt)>.045){this.mt=0;this.draw(quiet)}}
  mark(dt,quiet){const{E,T}=this,{P,G,cam}=E,e=$('nav'),on=this.on&&T&&!quiet&&!P.lock&&$('goal').textContent;if(!on){if(!this.hid){this.hid=1;e.className=''}return}
    this.p.lerp(this.m,1-Math.exp(-dt*(T.foe?14:5)));const w=innerWidth,h=innerHeight,v=this.v.copy(this.p).applyMatrix4(cam.matrixWorldInverse),a=Math.atan2(v.x,-v.z),rx=w/2-Math.min(92,w*.13),ry=h/2-Math.min(84,h*.17),cx=w/2,cy=h*.47;let sx,sy,out=0;const D=Math.hypot(v.x,v.z);
    if(v.z<-.2){const q=this.v2.copy(this.p).project(cam);sx=(q.x*.5+.5)*w;sy=(.5-q.y*.5)*h}else{sx=cx+Math.sign(a||1)*w*2;sy=cy+h*.1}
    let dx=(sx-cx)/rx,dy=(sy-cy)/ry;if(Math.abs(a)>1.2){dx=Math.sign(a||1);dy=cl((Math.abs(a)-1.2)*.55,0,.9)}const l=Math.hypot(dx,dy);if(l>1){dx/=l;dy/=l;sx=cx+dx*rx;sy=cy+dy*ry;out=1;const B=this.pad();if(B&&sx>B.x-34&&sy>B.y-52)sy=B.y-52}
    const up_=T.i&&!out&&this.len<9,near=T.i&&E.focus===T.i||!T.i&&!T.foe&&this.len<1.2,c='on'+(out?' out':'')+(T.foe?' foe':'')+(T.throwAt?' throw':'')+(near||T.foe&&!out?' near':'')+(up_?' it':'');if(e.className!==c)e.className=c;this.hid=0;const up=T.i&&!out&&this.len<9?1:0;this.up=(this.up||0)+(up-(this.up||0))*.2;e.style.transform=`translate(${sx.toFixed(1)}px,${(sy-this.up*26).toFixed(1)}px)`;if(out)$('nava').style.transform=`rotate(${Math.atan2(dy*ry,dx*rx).toFixed(3)}rad)`;
    const s=T.foe?'':T.far?T.far:this.len<1.5?'':Math.round(this.len)+' м';if(this.txt!==s)$('navd').textContent=this.txt=s}
  // the corner under the thumb: an edge mark stays above the buttons
  pad(){const k=innerWidth+'x'+innerHeight;if(this.pk!==k||this.t-(this.pt||0)>2){this.pk=k;this.pt=this.t;let x=1e9,y=1e9;for(const n of['fire','rel','swp','aim','jmp','bot','med']){const e=$(n);if(!e||!e.offsetWidth)continue;const r=e.getBoundingClientRect();x=Math.min(x,r.left);y=Math.min(y,r.top)}this.pb=x<1e8?{x,y}:null}return this.pb}
  // things in reach of the eye
  scan(){const{E}=this,{P,cam}=E;this.near=[];for(const i of E.items){if(i.r>1e8)continue;const d=Math.hypot(i.x-cam.position.x,i.y-cam.position.y,i.z-cam.position.z);if(d>16||Math.abs(i.y-P.gy)>2.6)continue;i.g??=this.objs(i);let see=true;if(d>.9){const v=this.v.set(i.x,i.y,i.z).sub(cam.position).normalize(),h=E.world.ray(cam.position,v,Math.max(.1,d-.55));see=!h}this.near.push({i,d,see})}this.near.sort((a,b)=>a.d-b.d)}
  glow(dt,quiet){const{E}=this,{P,G,cam}=E,L=this.near||[],k=.5+.5*Math.sin(this.t*2.9),x=(/[YGE]/.test(E.world.zoneAt(P.x,P.gy,P.z))?1.7:1)/Math.max(.2,G.exp||1),lit=new Set();let n=0,m=0;
    if(!quiet)for(const q of L){const i=q.i;if(!E.items.includes(i))continue;const f=cl((15-q.d)/6,0,1),hot=E.focus===i?1:0;for(const o of i.g){if(!o.visible||!o.userData.hi)continue;lit.add(o.userData.hi);const big=(o.userData.big?.34:1)*(E.CN===4?.45:1);o.userData.hi.value+=((.22+.55*k+hot*.35)*f*x*big-o.userData.hi.value)*(1-Math.exp(-dt*9))}
      if(n<8&&!(i.g.length&&i.g[0].userData.big)){const s=this.hal[n++],z=.72;s.visible=true;this.v.copy(cam.position).sub(s.position.set(i.x,i.y+(i.dy||0),i.z)).normalize();s.position.addScaledVector(this.v,Math.min(.16,q.d*.3));s.scale.setScalar(z*(.85+.3*k));s.material.opacity=1;const a=(.20+.30*k)*f*x*cl((q.d-.35)/.8,.25,1);s.material.color.setRGB(a,a*.80,a*.52)}
      if(m<6&&q.see&&q.d<6.5&&!P.lock&&!(this.T?.i===i&&this.on)){const v=this.v.set(i.x,i.y+(i.dy||0),i.z).project(cam);if(v.z<1&&Math.abs(v.x)<.96&&Math.abs(v.y)<.94){const e=this.dots[m++];e.style.transform=`translate(${((v.x*.5+.5)*innerWidth).toFixed(1)}px,${((.5-v.y*.5)*innerHeight).toFixed(1)}px)`;e.style.opacity=(cl((6.5-q.d)/1.5,0,1)*(hot?1:.8)).toFixed(2);const c=hot?'dot on':'dot';if(e.className!==c)e.className=c}}}
    for(;n<8;n++)this.hal[n].visible=false;for(;m<6;m++)if(this.dots[m].style.opacity!=='0')this.dots[m].style.opacity='0';
    for(const o of E.props)if(!lit.has(o.userData.hi)&&o.userData.hi.value>0){o.userData.hi.value*=Math.exp(-dt*8);if(o.userData.hi.value<1e-3)o.userData.hi.value=0}}
  // ---------- small map: walkable ground, the way, those who are awake
  ground(){const g=this.E.world.grid,P=this.E.P;if(g){if(this.gm)return this.gm;const c=document.createElement('canvas');c.width=g.w;c.height=g.h;const x=c.getContext('2d'),d=x.createImageData(g.w,g.h),A=new Uint8Array(g.w*g.h);for(let j=2;j<g.h-2;j++)for(let i=2;i<g.w-2;i++){const k=j*g.w+i;if(g.d[k]&1)continue;let o=0;for(let b=-2;b<3&&!o;b++)for(let a=-2;a<3;a++)if(g.d[k+b*g.w+a]&8){o=1;break}A[k]=o}
      for(let j=0;j<g.h;j++)for(let i=0;i<g.w;i++){const k=j*g.w+i,q=((g.h-1-j)*g.w+i)*4;if(!A[k])continue;d.data[q]=236;d.data[q+1]=233;d.data[q+2]=224;d.data[q+3]=118}x.putImageData(d,0,0);return this.gm={c,x0:g.x0,z0:-(g.y0+g.h*g.c),w:g.w*g.c,h:g.h*g.c,R:21}}
    const W=this.way;if(!W)return null;const lv=Math.round(P.gy/.7);if(this.lv[lv])return this.lv[lv];const k=2,c=document.createElement('canvas');c.width=W.w*k;c.height=W.h*k;const x=c.getContext('2d');x.fillStyle='rgb(236,233,224)';for(let n=0;n<W.N;n++)if(Math.abs(W.Y[n]-lv*.7)<1.05)x.fillRect(W.I[n]*k-2,(W.h-1-W.J[n])*k-2,k+4,k+4);return this.lv[lv]={c,x0:W.x0,z0:-(W.y0+W.h*W.c),w:W.w*W.c,h:W.h*W.c,R:6.2,a:.46}}
  draw(quiet){const e=this.cv,x=this.x,{E}=this,{P}=E;const on=this.on&&!quiet;if(on!==this.mo){this.mo=on;e.style.opacity=on?1:0}if(!on)return;const s=Math.round(e.clientWidth*Math.min(2,devicePixelRatio||1))||208;if(e.width!==s)e.width=e.height=s;const M=this.ground();x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,s,s);if(!M)return;const inS=/[PR]/.test(E.world.zoneAt(P.x,P.gy,P.z)),R=this.R=(this.R||M.R)+((inS?(E.ch.n===3?12:9):M.R)-(this.R||M.R))*.12,k=s/2/R,h=s/2,rot=()=>{x.setTransform(1,0,0,1,0,0);x.translate(h,h);x.rotate(P.yaw);x.scale(k,k);x.translate(-P.x,-P.z)};
    x.save();x.beginPath();x.arc(h,h,h-1,0,7);x.fillStyle='rgba(12,14,14,.58)';x.fill();x.clip();rot();x.imageSmoothingEnabled=true;x.globalAlpha=M.a||1;x.drawImage(M.c,M.x0,M.z0,M.w,M.h);x.globalAlpha=1;
    const p=this.path;if(p&&this.T){x.lineJoin=x.lineCap='round';x.beginPath();x.moveTo(P.x,P.z);for(let i=1;i<p.length;i++)x.lineTo(p[i][0],p[i][2]);x.lineTo(this.T.x,this.T.z);x.strokeStyle='rgba(12,14,14,.55)';x.lineWidth=5.6*s/208/k*1.4;x.stroke();x.strokeStyle='#f08ab4';x.lineWidth=3.6*s/208/k*1.4;x.stroke()}
    const c=Math.cos(P.yaw),n=Math.sin(P.yaw),at=(X,Z)=>{const a=X-P.x,b=Z-P.z;return[h+(a*c-b*n)*k,h+(a*n+b*c)*k]},u=s/104;x.setTransform(1,0,0,1,0,0);
    for(const q of this.near||[]){if(!E.items.includes(q.i))continue;const[a,b]=at(q.i.x,q.i.z);x.beginPath();x.arc(a,b,2.4*u,0,7);x.fillStyle='#ffe2a6';x.fill()}
    for(const z of E.horde.list){if(z.dead||z.state==='idle'||z.state==='lie'||Math.abs(z.y-P.gy)>2.4)continue;const[a,b]=at(z.x,z.z);if(Math.hypot(a-h,b-h)>h)continue;x.beginPath();x.arc(a,b,2.9*u,0,7);x.fillStyle='#ff4a36';x.fill()}
    x.restore();
    if(this.T&&!this.T.foe){let[a,b]=at(this.T.x,this.T.z);const d=Math.hypot(a-h,b-h),m=h-7*u;if(d>m){// off the map: the rim shows where the route leaves
        let q=null;if(p)for(let i=1;i<p.length&&!q;i++){const A=at(p[i-1][0],p[i-1][2]),B=at(p[i][0],p[i][2]);if(Math.hypot(B[0]-h,B[1]-h)<=m)continue;let lo=0,hi=1;for(let t=0;t<12;t++){const c=(lo+hi)/2;Math.hypot(A[0]+(B[0]-A[0])*c-h,A[1]+(B[1]-A[1])*c-h)>m?hi=c:lo=c}q=[A[0]+(B[0]-A[0])*lo,A[1]+(B[1]-A[1])*lo]}[a,b]=q||[h+(a-h)/d*m,h+(b-h)/d*m]}
      const w=5.2*u;x.beginPath();if(this.T.throwAt)x.arc(a,b,w,0,2*Math.PI);else{x.moveTo(a,b-w);x.lineTo(a+w,b);x.lineTo(a,b+w);x.lineTo(a-w,b);x.closePath()}x.fillStyle=this.T.throwAt?'#e99c36':'#f08ab4';x.fill();x.lineWidth=1.6*u;x.strokeStyle='#fff';x.stroke()}
    x.beginPath();x.moveTo(h,h-6.4*u);x.lineTo(h+4.6*u,h+4.8*u);x.lineTo(h,h+2.3*u);x.lineTo(h-4.6*u,h+4.8*u);x.closePath();x.fillStyle='#fff';x.strokeStyle='#0c0e0e';x.lineWidth=1.4*u;x.stroke();x.fill();x.beginPath();x.arc(h,h,h-1,0,7);x.strokeStyle='rgba(242,240,234,.55)';x.lineWidth=1.5*u;x.stroke()}
}
