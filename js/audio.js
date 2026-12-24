// All sound is synthesised on the device: shots, echoes off the blocks, voices, steps, wind.
const rnd=(a,b)=>a+Math.random()*(b-a);
export class Sound{
  constructor(){this.on=false;this.vol=1}
  start(){
    if(this.on){this.c.resume?.();return}
    const C=window.AudioContext||window.webkitAudioContext;if(!C)return;const c=this.c=new C();this.on=true;c.resume?.();
    this.master=c.createGain();this.master.gain.value=this.vol;const cp=c.createDynamicsCompressor();cp.threshold.value=-14;cp.ratio.value=9;cp.attack.value=.002;cp.release.value=.16;
    const lp=this.lp=c.createBiquadFilter();lp.type='lowpass';lp.frequency.value=14000;this.master.connect(lp).connect(cp).connect(c.destination);
    const sr=c.sampleRate,mk=(s,f)=>{const b=c.createBuffer(1,sr*s|0,sr),d=b.getChannelData(0);f(d,sr);return b};this.mk=mk;
    // outdoor reverb with slap-back from the panel blocks
    const ir=c.createBuffer(2,sr*2.4|0,sr);for(let h=0;h<2;h++){const d=ir.getChannelData(h);let l=0;for(let i=0;i<d.length;i++){const t=i/sr;l+=(Math.random()*2-1-l)*(.5*Math.exp(-t*1.4)+.05);d[i]=l*Math.exp(-t*2.5)*.55}
      for(const[t,g]of[[.085+h*.012,.55],[.17+h*.02,.42],[.31-h*.03,.34],[.52+h*.03,.22]]){const o=t*sr|0;for(let i=0;i<sr*.03;i++)d[o+i]+=(Math.random()*2-1)*g*Math.exp(-i/(sr*.007))}}
    this.rev=c.createConvolver();this.rev.buffer=ir;const rg=c.createGain();rg.gain.value=.9;this.rev.connect(rg).connect(this.master);
    this.shots=[0,1,2,3].map(()=>mk(.75,(d,s)=>{let a=0,b=0,p=0;const f0=rnd(118,140);for(let i=0;i<d.length;i++){const t=i/s,n=Math.random()*2-1;a+=(n-a)*.62;b+=(n-b)*.09;p+=6.2832*(48+f0*Math.exp(-t*26))/s;
      d[i]=Math.tanh((n*Math.exp(-t*420)*1.6+a*Math.exp(-t*62)*1.5+b*Math.exp(-t*17)*2.4+Math.sin(p)*Math.exp(-t*20)*1.5)*1.7)*.9*Math.min(1,i/8)}}));
    this.groans=[...Array(7)].map((_,k)=>mk(rnd(1.1,2.3),(d,s)=>{const L=d.length/s,f0=rnd(62,104)*(k===5?1.7:1),F=[rnd(380,640),rnd(820,1250),rnd(2100,2700)],st=F.map(()=>[0,0]);let ph=0,jit=0,br=0;
      for(let i=0;i<d.length;i++){const t=i/s,u=t/L;jit+=(Math.random()*2-1-jit*.02)*.02;const f=f0*(1+.28*Math.sin(u*3.1)-.18*u+jit*.10+.04*Math.sin(t*31));ph+=f/s;const sw=((ph%1)*2-1),fry=(Math.sin(ph*3.1416)>0?1:.35);br+=(Math.random()*2-1-br)*.35;let x=sw*fry*.6+br*.55,o=0;
        for(let q=0;q<3;q++){const fc=F[q]*(1+.16*Math.sin(u*4+q)),w=6.2832*fc/s,r=1-.012*(1+q*.7),z=st[q],y=x*(1-r)*2.4+2*r*Math.cos(w)*z[0]-r*r*z[1];z[1]=z[0];z[0]=y;o+=y*[1,.75,.32][q]}
        d[i]=Math.tanh(o*1.5)*Math.pow(Math.sin(Math.min(1,u*1.02)*3.1416),.6)*.8}}));
    this.steps=[0,1].map(g=>[0,1,2,3].map(()=>mk(.24,(d,s)=>{let a=0;const k=g?.16:.34;for(let i=0;i<d.length;i++){const t=i/s,n=Math.random()*2-1;a+=(n-a)*k;const e=Math.exp(-t*(g?30:48))+.55*Math.exp(-Math.pow((t-.075)*(g?28:42),2));d[i]=(a*(g?1.6:1.2)+(g?n*.16*(Math.random()<.3):Math.sin(t*480)*Math.exp(-t*70)*.5))*e*.8}})));
    this.flesh=[0,1,2].map(()=>mk(.22,(d,s)=>{let a=0;for(let i=0;i<d.length;i++){const t=i/s,n=Math.random()*2-1;a+=(n-a)*.13;d[i]=Math.tanh(a*Math.exp(-t*26)*4+Math.sin(t*6.28*(75+90*Math.exp(-t*40)))*Math.exp(-t*30)*.9)*.9}}));
    this.hard=[0,1,2].map(()=>mk(.3,(d,s)=>{const f=rnd(1900,3400);for(let i=0;i<d.length;i++){const t=i/s,n=Math.random()*2-1;d[i]=(n*Math.exp(-t*70)+Math.sin(t*6.28*f*(1-t))*Math.exp(-t*24)*.25)*.7}}));
    this.click=(f,q,l)=>mk(l,(d,s)=>{for(let i=0;i<d.length;i++){const t=i/s;d[i]=((Math.random()*2-1)*Math.exp(-t*q)+Math.sin(t*6.28*f)*Math.exp(-t*q*.6)*.5+Math.sin(t*6.28*f*2.76)*Math.exp(-t*q*.8)*.3)*.8}});
    this.cl=[this.click(950,95,.12),this.click(420,60,.18),this.click(1500,80,.12),this.click(700,45,.2)];
    const w=mk(6,(d,s)=>{let a=0,b=0;for(let i=0;i<d.length;i++){const n=Math.random()*2-1;a+=(n-a)*.018;b+=(a-b)*.05;d[i]=b*5.5*(.7+.3*Math.sin(i/s*2.09))}for(let i=0;i<s*.5;i++){const k=i/(s*.5);d[i]=d[i]*k+d[d.length-(s*.5|0)+i]*(1-k)}});
    const ws=c.createBufferSource();ws.buffer=w;ws.loop=true;ws.loopEnd=5.5;const wg=c.createGain();wg.gain.value=.42;ws.connect(wg).connect(this.master);ws.start();
    const h=c.createOscillator(),hg=c.createGain();h.type='sine';h.frequency.value=2.1;hg.gain.value=0;this.heart=hg;const ho=c.createOscillator();ho.frequency.value=52;const am=c.createGain();am.gain.value=0;h.connect(am.gain);ho.connect(am).connect(hg).connect(this.master);h.start();ho.start();
  }
  play(b,g=1,o={}){if(!this.on||this.c.state!=='running')return;const c=this.c,s=c.createBufferSource();s.buffer=b;s.playbackRate.value=o.rate??1;const a=c.createGain();a.gain.value=g;s.connect(a);let e=a;
    if(o.pos){const{x,z,l,yaw}=o.pos,dx=x-l.x,dz=z-l.z,d=Math.hypot(dx,dz);a.gain.value=g/(1+d*.16);const p=c.createStereoPanner?.();if(p){const rx=Math.cos(yaw),rz=-Math.sin(yaw);p.pan.value=Math.max(-.9,Math.min(.9,(dx*rx+dz*rz)/(d+1)));a.connect(p);e=p}const f=c.createBiquadFilter();f.type='lowpass';f.frequency.value=9000/(1+d*.07);e.connect(f);e=f;if(o.wet===undefined)o.wet=Math.min(.5,.08+d*.01)}
    e.connect(this.master);if(o.wet){const w=c.createGain();w.gain.value=o.wet;e.connect(w).connect(this.rev)}s.start(c.currentTime+(o.at||0))}
  pick(a){return a[Math.random()*a.length|0]}
  shot(){this.play(this.pick(this.shots),.95,{rate:rnd(.95,1.05),wet:.62});this.duck=1}
  update(dt,hurt){if(!this.on)return;this.duck=Math.max(0,(this.duck||0)-dt*.8);if(Math.abs(hurt-(this.h0??-1))>.02){this.h0=hurt;const t=this.c.currentTime;this.heart.gain.setTargetAtTime(hurt*.8,t,.1);this.lp.frequency.setTargetAtTime(14000-hurt*10500,t,.5)}}
}
