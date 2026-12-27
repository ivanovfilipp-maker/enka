// Crouch, jump, climb on things. On the ground the walk map rules; in the air and on top of things the ground is the geometry itself,
// and a step down is allowed only where the level can be walked.
import * as THREE from 'three';
const V=THREE.Vector3,a=new V(),b=new V(),c=new V(),p=new V(),DN=new V(0,-1,0),UP=new V(0,1,0);
export function mover(X){
  const{P,G,snd,cl,lerp,ss,jolt}=X,STAND=1.62,LOW=.98;
  const eyeT=()=>P.cr?LOW:STAND;
  // 0 never, 1 ground to walk on, 2 only on top of something
  function free(x,z){const w=X.world,g=w.grid;if(!g||P.base>1.6)return 1;const i=(x-g.x0)/g.c|0,j=(-z-g.y0)/g.c|0;if(i<2||j<2||i>=g.w-2||j>=g.h-2)return 0;const k=j*g.w+i,d=g.d[k];if(d&4)return 0;if(d&1)return 2;if(d&8)return 1;for(let u=-2;u<3;u++)for(let v=-2;v<3;v++)if(g.d[k+u*g.w+v]&8&&!(g.d[k+Math.round(u/2)*g.w+Math.round(v/2)]&1))return 1;return 0}
  // ground step: remember good places, never slip through a wall
  const calm=(x,z)=>{p.set(x,0,z);X.world.push(p,.27,P.base);return Math.hypot(p.x-x,p.z-z)<.03&&free(x,z)===1};
  function guard(q,dt){const g=X.world.grid;let bad=false;if(Math.hypot(q.x-P.x,q.z-P.z)>.45){q.x=P.x;q.z=P.z;bad=true}if(!g||P.base>1.6)return;if(free(q.x,q.z)!==1)bad=true;const H=P.hs??=[];
    if(!bad){P.bt=0;if((P.ht=(P.ht||0)+dt)>.3){P.ht=0;const l=H[H.length-1];if((!l||Math.hypot(l[0]-q.x,l[1]-q.z)>.12)&&calm(q.x,q.z)){H.push([q.x,q.z]);if(H.length>16)H.shift()}}}
    else if((P.bt=(P.bt||0)+dt)>.25){P.bt=0;while(H.length){const l=H.pop();if(calm(l[0],l[1])){q.x=l[0];q.z=l[1];break}}}}
  const ray=(x,y,z,d,l)=>X.world.ray(a.set(x,y,z),d,l),top=(x,z,y,l)=>{const h=ray(x,y,z,DN,l);return h&&h.n.y>.68?y-h.t:null};
  // the height to stand on at x,z for feet at y; null: not a place to be
  function floor(x,z,y){const f=free(x,z);if(!f)return null;const g=X.world.groundY(x,z,P.base),t=top(x,z,y+.42,y+.42-g+.25);if(t!==null&&t>g+.16)return t;return f===2?null:g}
  function walls(q,r,y){for(let i=0;i<8;i++){const s=i*Math.PI/4;b.set(Math.sin(s),0,Math.cos(s));for(const h of P.cr?[.36,.8]:[.36,1.15]){const k=ray(q.x,y+h,q.z,b,r);if(k&&Math.abs(k.n.y)<.8){const l=Math.hypot(k.n.x,k.n.z)||1;q.x+=k.n.x/l*(r-k.t);q.z+=k.n.z/l*(r-k.t)}}}}
  function land(f){const v=-P.vy;P.vy=0;P.y=P.gy=f;P.mode=f>P.base+.18?'plat':'';if(v>1.2){const k=Math.min(1,v/6);P.land=k;jolt(0,-.55*k,(Math.random()-.5)*.3*k,1.5*k);X.view.ly.v+=26*k;snd.play('step_'+X.ch.surface(P.x,P.gy,P.z),.5+.5*k,{rate:.9});if(k>.6)snd.play('cloth',.4)}}
  // off the ground or on top of something: replaces the ordinary step
  function step(dt){const k=1-Math.exp(-dt*9);if(P.mode==='climb')return climbStep(dt);
    p.set(P.x+P.vx*dt,0,P.z+P.vz*dt);walls(p,.25,P.y);X.world.push(p,.25,P.y,true);X.ch.bounds(p);
    let f=floor(p.x,p.z,P.y);if(f===null){f=floor(p.x,P.z,P.y);if(f!==null)p.z=P.z;else{f=floor(P.x,p.z,P.y);if(f!==null)p.x=P.x;else{p.x=P.x;p.z=P.z;f=floor(P.x,P.z,P.y);if(f===null){f=P.gx?.[1]??P.base;if(P.gx&&P.y<P.base+.05){p.x=P.gx[0];p.z=P.gx[2]}}}}}
    P.x=p.x;P.z=p.z;P.base=X.world.groundY(P.x,P.z,P.base);
    if(P.mode==='plat'){if(f<P.y-.30){P.mode='air';P.vy=0}else{P.y=lerp(P.y,f,k);P.gy=f;if(f<P.base+.12)P.mode=''}}
    if(P.mode==='air'){P.vy-=12.2*dt;if(P.vy>0&&ray(P.x,P.y+1.1,P.z,UP,.62))P.vy=0;P.y+=P.vy*dt;P.gy=P.y;if(P.vy<=0&&P.y<=f)land(f);else if(P.want>.3&&P.vy<1.6&&(P.lt=(P.lt||0)+1)%3===0){const L=ledge(.22,1.35);if(L)climb(L)}}}
  // a wall between here and there, for the houses without a walk map
  function walled(x,z,y){const d=Math.hypot(x-P.x,z-P.z),n=Math.ceil(d/.08);for(let i=1;i<=n+2;i++){const q=Math.min(1.12,i/n),u=P.x+(x-P.x)*q,v=P.z+(z-P.z)*q;for(const s of X.world.solids)if(s[6]!=='off'&&u>s[0]-.1&&u<s[1]+.1&&-v>s[2]-.1&&-v<s[3]+.1&&y+1.0>s[4]&&y+.45<s[5])return true}return false}
  // something ahead to get on or over
  function ledge(lo=.40,hi=1.72){const sx=-Math.sin(P.yaw),sz=-Math.cos(P.yaw),w=X.world;
    for(const s of[.34,.45,.57,.70,.86]){const x=P.x+sx*s,z=P.z+sz*s,t=top(x,z,P.y+2.0,2.0-lo);if(t===null)continue;const h=t-P.y;if(h<lo||h>hi||t-P.base>2.05||t-P.base<.30)continue;
      c.set(sx,0,sz);if(ray(P.x,t+.28,P.z,c,s+.34)||ray(P.x,t+.75,P.z,c,s+.25))continue;
      const e=ray(P.x,t-.05,P.z,c,s+.2),n=e&&Math.abs(e.n.y)<.6?new V(e.n.x,0,e.n.z).normalize():c.clone().negate(),de=e?e.t:s-.05,L={top:t,h,ex:P.x+sx*de,ez:P.z+sz*de,n};if(n.x*sx+n.z*sz>-.45)continue;
      for(const q of[.34,.22]){const X2=x+sx*q,Z2=z+sz*q,t2=top(X2,Z2,t+.5,.75);if(t2===null||Math.abs(t2-t)>.30||!free(X2,Z2)||walled(X2,Z2,t2))continue;const u=ray(X2,t2+.12,Z2,UP,1.6);if(u&&u.t<.95)continue;return{...L,x:X2,z:Z2,y:t2,low:!!u}}
      if(w.grid&&P.base<1.6&&h<1.25)for(const q of[.62,.85,1.1]){const X2=x+sx*q,Z2=z+sz*q;if(free(X2,Z2)!==1||walled(X2,Z2,t)||w.solidAt(X2,Z2,P.base+.9,1)||ray(P.x,t+.28,P.z,c,s+q+.2))continue;const g=w.groundY(X2,Z2,P.base);p.set(X2,0,Z2);w.push(p,.26,g);if(Math.hypot(p.x-X2,p.z-Z2)>.3)continue;return{...L,x:p.x,z:p.z,y:g,over:true}}}
    return null}
  function climb(L){const T=L.over?.62+.30*L.h:.52+.40*L.h,v=X.view;P.mode='climb';P.lock=1;P.cl={...L,t:0,T,x0:P.x,y0:P.y,z0:P.z,e0:P.eye,st:0};P.vx=P.vz=P.vy=0;P.ads=P.fire=false;snd.play('cloth',.6);
    // hands: flat on the edge, pushing down
    const tx=-L.n.z,tz=L.n.x,F=new V(-L.n.x,0,-L.n.z),N=new V(0,-1,0),at=(s,q)=>new V(L.ex+tx*s-L.n.x*q,L.top+.012,L.ez+tz*s-L.n.z*q),rs=(Math.cos(P.yaw)*tx-Math.sin(P.yaw)*tz)>0?1:-1,G_=L.h>.85?.24:.20;
    v.plant({T:T+.22,R:[{a:.20*T,b:.70*T,p:at(G_*rs,.07),F:F.clone().addScaledVector(new V(tx*rs,0,tz*rs),-.25),N,pose:'palm'}],L:[{a:.15*T,b:(L.over?.80:.74)*T,p:at(-G_*rs,.07),F:F.clone().addScaledVector(new V(tx*rs,0,tz*rs),.25),N,pose:'palm'}]})}
  function climbStep(dt){const C=P.cl;C.t+=dt;const u=cl(C.t/C.T,0,1),k1=ss(0,.34,u),k2=ss(.20,.76,u),k3=ss(.52,1,u),ax=C.ex+C.n.x*.30,az=C.ez+C.n.z*.30;
    P.x=lerp(lerp(C.x0,ax,k1),C.x,k3);P.z=lerp(lerp(C.z0,az,k1),C.z,k3);
    if(C.over){const m=C.top-.12;P.y=u<.52?lerp(C.y0,m,ss(.14,.52,u)):lerp(m,C.y,ss(.60,1,u)**1.5)}else P.y=lerp(C.y0,C.y,k2)-.05*Math.sin(Math.PI*k1)*(1-k2);
    const tuck=ss(.24,.62,u)*(1-ss(.78,1.12,u));P.eye=lerp(C.e0,C.low?LOW:STAND,u)-(C.over?.42:.62)*tuck;P.ofs=[-.30*ss(.05,.35,u)*(1-ss(.55,.95,u)),.07*Math.sin(Math.PI*u)*(C.over?1:.5)];
    P.gy=P.y;if(!C.st&&u>.30){C.st=1;snd.play('cloth',.7);jolt(0,-.2,.2,.2)}if(C.st<2&&u>.74){C.st=2;snd.play('step_'+X.ch.surface(P.x,C.y,P.z),.8,{rate:.9})}
    if(u>=1){P.lock=0;P.ofs=null;P.base=X.world.groundY(P.x,P.z,P.base);P.y=P.gy=C.y;P.mode=C.y>P.base+.18?'plat':'';if(C.low)P.cr=1;P.cl=null;jolt(0,-.15,0,.5)}}
  const busy=()=>P.lock||P.dead||G.cam||G.grab||X.view.tk||X.view.act||P.mode==='air'||P.mode==='climb';
  function jump(){if(busy())return;const L=ledge();if(L)return climb(L);if(P.cr)return crouch(0);P.base=X.world.groundY(P.x,P.z,P.base??P.gy);P.gx=[P.x,P.gy,P.z];P.vy=3.75;P.mode='air';P.y=P.gy;snd.play('cloth',.45);jolt(0,.25,0,.35);X.view.ly.v-=16}
  function crouch(v){if(P.lock||P.dead||G.cam||P.mode==='climb')return;const n=v??(P.cr?0:1);if(!n&&ray(P.x,P.gy+.9,P.z,UP,.78))return;if(n!==(P.cr||0)){P.cr=n;snd.play('cloth',.35)}}
  return{guard,step,jump,crouch,ledge,eyeT,climb,free,floor}}
