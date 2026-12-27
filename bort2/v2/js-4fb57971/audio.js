// Sound: recorded effects from one pack, three rooms of reverb, voices, ambience and music that follows the danger.
import{bytes,json}from'./world.js';
const rnd=(a,b)=>a+Math.random()*(b-a),cl=(x,a,b)=>x<a?a:x>b?b:x;
const VAR={step_c:.08,step_w:.08,step_g:.08,step_m:.08,flesh:.1,head:.08,bar:.08,conc:.12,metal:.1,wood:.1,groan:.09,attack:.08,die:.08,scream:.06,whoosh:.12,scratch:.12,cloth:.15,shot:.03,shotin:.03,rifle:.03,riflein:.03,shotgun:.03,shotgunin:.03,shell:.1,thud:.08,glass:.08,crow:.06};
export class Sound{
  constructor(){this.on=false;this.B={};this.ear={x:0,y:0,z:0,yaw:0};this.last={};this.loops={};this.fight=0;this.q=[]}
  // everything is decoded while the game loads, before the first tap
  async load(ch,prog){try{const C=window.OfflineAudioContext||window.webkitOfflineAudioContext;const oc=new C(1,1,44100),dec=(b,o,n)=>new Promise((r,j)=>{const p=oc.decodeAudioData(b.slice(o,o+n),r,j);p?.then?.(r,j)});
      const[J,P,VJ,VP]=await Promise.all([json('snd/fx.json'),bytes('snd/fx.pak',prog),json(`snd/v${ch}.json`),bytes(`snd/v${ch}.pak`,prog)]);this.V={};this.VI=VJ;
      const jobs=[];const skip=ch<3?/^(shotgun|rifle|roar|siren|klik|big(step|door)|_alarm|_gen|_fire|_hum|genstart|collapse|m_dawn|chain|pump|relay|fire$|lighter)/:ch===3?/^(roar|rifle|_heli|bigstep|collapse|m_dawn|_fire|fire$)/:/^(_heli|klik|genstart|_gen|m_dawn|bigdoor|bigstep|roar|collapse)/;for(const n in J){if(skip.test(n))continue;this.B[n]=[];J[n].forEach(([o,l,d],i)=>jobs.push(async()=>{try{this.B[n][i]=await dec(P,o,l);this.B[n][i].len=d}catch(e){}}))}for(const t in VJ)jobs.push(async()=>{try{this.V[t]=await dec(VP,VJ[t][0],VJ[t][1])}catch(e){}});
      let k=0;await Promise.all([0,1,2,3,4,5].map(async()=>{while(k<jobs.length)await jobs[k++]()}))
      // Use only the spoken class number before the pause on the classroom sign.
      if(ch===3){
        const t='Третий «Б».',b=this.V[Object.keys(this.V).find(k=>k.startsWith(t+' '))];
        if(b&&!this.V[t]){
          const u=oc.createBuffer(b.numberOfChannels,Math.floor(.96*b.sampleRate),b.sampleRate);
          for(let i=0;i<b.numberOfChannels;i++)u.getChannelData(i).set(b.getChannelData(i).subarray(0,u.length));
          this.V[t]=u;
        }
      }
    }catch(e){console.warn('sound',e)}}
  start(){
    if(this.on){this.c.resume?.();return}const C=window.AudioContext||window.webkitAudioContext;if(!C)return;try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch{}
    const c=this.c=new C({latencyHint:'interactive'});this.on=true;c.resume?.();const G=(v,to)=>{const g=c.createGain();g.gain.value=v;if(to)g.connect(to);return g};
    const lim=c.createDynamicsCompressor();lim.threshold.value=-9;lim.knee.value=8;lim.ratio.value=8;lim.attack.value=.002;lim.release.value=.18;lim.connect(c.destination);
    const lp=this.lp=c.createBiquadFilter();lp.type='lowpass';lp.frequency.value=18000;lp.connect(lim);this.master=G(1.15,lp);this.fx=G(1,this.master);this.amb=G(1,this.master);this.mus=G(.55,this.master);this.vo=G(1.25,lim);
    // rooms: a flat, the concrete stairwell, the yard with slap-back from the blocks
    const ir=(len,t60,lo,early)=>{const n=c.sampleRate*len|0,b=c.createBuffer(2,n,c.sampleRate);for(let h=0;h<2;h++){const d=b.getChannelData(h);let l=0,s=0;for(let i=0;i<n;i++){const t=i/c.sampleRate,k=lo*Math.exp(-t*1.2)+.03;l+=(Math.random()*2-1-l)*k;d[i]=l/Math.sqrt(k)*Math.exp(-6.9*t/t60)}for(const[t,g]of early){const o=(t+h*.0031*(1+t*8))*c.sampleRate|0;for(let i=0;i<c.sampleRate*.014&&o+i<n;i++)d[o+i]+=(Math.random()*2-1)*g*Math.exp(-i/(c.sampleRate*.004))}for(let i=0;i<n;i++)s+=d[i]*d[i];s=1/Math.sqrt(s);for(let i=0;i<n;i++)d[i]*=s}return b};
    this.rooms={A:ir(.6,.42,.42,[[.004,.6],[.009,.5],[.015,.35]]),S:ir(2.2,1.9,.5,[[.006,.6],[.013,.55],[.024,.45],[.037,.3]]),Y:ir(1.9,1.35,.22,[[.085,1.3],[.148,.9],[.231,.7],[.36,.4]])};this.rv={};for(const k in this.rooms){const v=c.createConvolver();v.normalize=false;v.buffer=this.rooms[k];const g=G(0,this.master),i=G(1,v);v.connect(g);this.rv[k]={i,g}}this.rin=G(1);for(const k in this.rv)this.rin.connect(this.rv[k].i);this.room('A',1);
    this.heart=this.loop('_heart',0);this.breath=this.loop('_breath',0);this.A={yard:this.loop('_yard',0),room:this.loop('_room',0)};this.M={dread:this.loop('_dread',0,this.mus),fight:this.loop('_fight',0,this.mus)}}
  get live(){return this.on&&this.c.state==='running'}
  room(k,v){if(!this.on)return;const t=this.c.currentTime,W={A:.75,S:1.05,Y:.75};for(const n in this.rv)this.rv[n].g.gain.setTargetAtTime(n===k?W[n]*(v??1):0,t,.12);this.rk=k}
  buf(n){const a=this.B[n];if(!a||!a.length)return null;let i=Math.random()*a.length|0;if(a.length>1&&i===this.last[n])i=(i+1)%a.length;this.last[n]=i;return a[i]}
  // o: pos {x,y,z}, rate, wet, at, far (distance that halves the level), bus
  play(n,g=1,o={}){if(!this.live)return null;const b=typeof n==='string'?this.buf(n):n;if(!b)return null;const c=this.c,s=c.createBufferSource(),a=c.createGain(),v=VAR[n]||.02;s.buffer=b;s.playbackRate.value=(o.rate??1)*rnd(1-v,1+v);let e=s,wet=o.wet??.22;
    if(o.pos){const E=this.ear,dx=o.pos.x-E.x,dz=o.pos.z-E.z,dy=(o.pos.y??E.y)-E.y,d=Math.hypot(dx,dz,dy),f=o.far||4.5,oc=this.occ?this.occ(o.pos,E):0,rx=(dx*Math.cos(E.yaw)-dz*Math.sin(E.yaw))/(d+.6),fr=(-dx*Math.sin(E.yaw)-dz*Math.cos(E.yaw))/(d+.6);g*=1/(1+(d/f)**1.35)*(1-.55*oc);if(g<.004)return null;
      const l=c.createBiquadFilter();l.type='lowpass';l.frequency.value=cl(16000/(1+d*.10)*(1-.82*oc)*(fr<0?.62:1),350,18000);e.connect(l);e=l;const p=c.createStereoPanner?.();if(p){p.pan.value=cl(rx*.85,-.85,.85);e.connect(p);e=p}wet=o.wet??cl(.18+d*.035+oc*.2,0,.8)}
    a.gain.value=g;e.connect(a).connect(o.bus||this.fx);if(wet){const w=c.createGain();w.gain.value=wet;a.connect(w).connect(this.rin)}s.start(c.currentTime+(o.at||0));return s}
  loop(n,g=0,bus){if(!this.on)return null;const b=(this.B[n]||[])[0];if(!b)return{set(){},stop(){}};const c=this.c,s=c.createBufferSource(),a=c.createGain();s.buffer=b;s.loop=true;s.loopStart=0;s.loopEnd=Math.min(b.duration,b.len||b.duration);a.gain.value=g;s.connect(a).connect(bus||this.amb);s.start();return{a,v:g,set(v,t=.3){if(Math.abs(v-this.v)<.004)return;this.v=v;a.gain.setTargetAtTime(v,c.currentTime,t)},stop(){a.gain.setTargetAtTime(0,c.currentTime,.25);s.stop(c.currentTime+1.6)}}}
  shot(k='shotgun',inside){const g={pistol:1.05,shotgun:1.2,rifle:.95}[k],n=(k==='pistol'?'shot':k)+(inside?'in':'');this.play(n,g,{wet:inside?.35:.25});if(k!=='shotgun')this.play('shell',.28,{at:rnd(.42,.58),wet:.3});this.duck=1}
  music(n,g=1){return this.play(n,g,{bus:this.mus,wet:0,rate:1})}
  // spoken line; returns its length in seconds
  voice(t,radio,g=1){const b=this.V?.[t];if(!b)return 0;if(this.live){const s=this.c.createBufferSource(),a=this.c.createGain();s.buffer=b;a.gain.value=g;s.connect(a).connect(this.vo);if(!radio){const w=this.c.createGain();w.gain.value=.16;a.connect(w).connect(this.rin)}s.start();this.vs=s;this.vt=b.duration+.2}return b.duration}
  hush(){try{this.vs?.stop()}catch{}this.vt=0}
  // hurt 0..1, danger 0..1, zone kind
  // Positional details are heard only by the player. They never send AI events.
  route(chapter){
    this.cues=({
      1:[[5.8,8.4,-.7,2.9,'cloth',.20,.78],[.1,4.5,-.4,2,'drip',.29,.84]],
      2:[[-10,5.1,3.6,9,'close',.41,.76],[-20.5,1.48,12.84,1.45,'cloth',.24,1.07],[-84.5,2.1,100.3,7,'creak',.36,.88]],
      3:[[-150.3,1.1,123.2,8,'wood',.23,.7],[-159.8,3.3,128.5,6,'iron',.13,.75]],
      4:[[-193,.7,72,5,'click',.2,.66],[-139,1.8,74.2,3,'creak',.18,.78]]
    })[chapter];
    this.cueTime=0
  }
  update(dt,hurt,danger,zone,effort=0){if(!this.on)return;const t=this.c.currentTime;this.duck=Math.max(0,(this.duck||0)-dt*.7);this.vt=Math.max(0,(this.vt||0)-dt);const talk=this.vt>0?1:0;this.fight+=((danger>.5?1:0)-this.fight)*(1-Math.exp(-dt*(danger>.5?1.6:.35)));
    if(this.cues?.length&&!danger&&!talk&&(this.cueTime-=dt)<=0){
      this.cueTime=.24;
      for(let i=0;i<this.cues.length;i++){
        const [x,y,z,r,s,g,rate]=this.cues[i];
        if((x-this.ear.x)**2+(y-this.ear.y)**2+(z-this.ear.z)**2>r*r)continue;
        this.play(s,g,{pos:{x,y,z},rate,far:r*.85});
        this.cues.splice(i,1);this.cueTime=2;break
      }
    }
    if(zone!==this.z0){this.z0=zone;this.room(zone==='Y'?'Y':zone==='S'?'S':'A')}this.A.yard.set(zone==='Y'?.62:zone==='S'?.16:.10,.6);this.A.room.set(zone==='Y'?.05:.5,.6);
    if(danger>.5&&this.fight<.06&&t-(this.fe??-99)>14&&!this.calm)this.play('fightin',.42,{bus:this.mus,wet:0});if(danger>.5||this.fight>.3)this.fe=t;this.M.fight.set(this.fight>.04?this.fight*.75*(1-.35*talk):0,.4);this.M.dread.set((this.calm?0:.55)*(1-this.fight*.6)*(1-.4*talk),.8);this.heart.set(hurt>.25?hurt*.9:0,.2);this.breath.set(Math.max(hurt>.35?hurt*.8:0,effort*effort*.46*(1-.58*talk)),.3);
    const h=hurt>.4?hurt:0;if(Math.abs(h-(this.h0??-1))>.03){this.h0=h;this.lp.frequency.setTargetAtTime(18000-h*13500,t,.4)}
    if((this.nx=(this.nx??5)-dt)<0){this.nx=rnd(5,13);const a=rnd(0,6.28),d=rnd(14,30),p={x:this.ear.x+Math.cos(a)*d,y:this.ear.y+6,z:this.ear.z+Math.sin(a)*d};if(zone==='Y')this.play(Math.random()<.45?'crow':Math.random()<.6?'bird':'dog',.8,{pos:p,far:18});else{const k=Math.random();k<.45?this.play('drip',.7,{pos:{x:p.x*.3+this.ear.x*.7,y:this.ear.y,z:p.z*.3+this.ear.z*.7},far:6}):k<.75?this.play('creak',.22,{pos:p,far:16,rate:.7}):this.play('groan',.5,{pos:p,far:12,rate:.8})}}}
}
