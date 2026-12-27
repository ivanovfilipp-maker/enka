// Глава 4. Улица.
import{kit,GR}from'./kit.js';
export default function(E){
  const{cl,rnd,LS,P,G,cam,snd,after,say,goal,item,drop,pos,check,grab,end}=E,K=kit(E,'data/c4/'),W=()=>E.world,H=()=>E.horde,V=()=>E.view,D=()=>E.dyn,gz=-.30,R=-.42,BX=-138.2,BY=-74.3,BA=(180-2.6)*Math.PI/180;
  K.kinds=[0,1,2,3,4,5];const Yc=x=>-72-(x+196)*.0386,show=(o,v=true)=>{o.visible=v;return o},lena=t=>E.queue({who:'Лена',t,d:Math.max(2,t.length*.075),r:1});let S0={},beacon=null,al=null,bl=[];
  const Z=(t,x,y,deg,o={})=>K.Z(t,[x,y],deg,o),CK=(t,x,y,h,yaw,pit,roll=0)=>[t,x,h,y,K.hy(yaw),K.rad(pit),-K.rad(roll)];
  // frame of the bus: along, across
  const bus=(x,z)=>{const a=x-BX,b=-z-BY,c=Math.cos(BA),s=Math.sin(BA);return[c*a+s*b,-s*a+c*b]},unbus=(u,v)=>{const c=Math.cos(BA),s=Math.sin(BA);return[BX+c*u-s*v,-(BY+s*u+c*v)]};
  const inBus=(x,z,m=0)=>{const[u,v]=bus(x,z);return Math.abs(u)<5.6+m&&Math.abs(v)<1.18+m};
  function reset(cp){
    // The horde pools its rigs. Restore the two scaled joints before reusing one.
    if(S0.charger){
      S0.charger.b.chest.scale.setScalar(1);
      S0.charger.b.neck.scale.setScalar(1);
    }
    const d=D();K.clear();delete document.body.dataset.finale;P.god=0;S0={ak:cp>=2,mol:cp>=2,in:false,waves:false,wt:0,wn:0,bt:0};al?.stop();al=null;for(const b of bl)b.visible=false;const lit=(o,x,h,y)=>W().light(o.userData.sh,x,h+.3,-y,1);
    pos(show(d.gunA,cp<2),-196.22,gz+.84,-78,K.rad(-80),0,Math.PI/2);lit(d.gunA,-196.22,gz+.84,-78);[[-194.93,-80.45],[-194.82,-80.36],[-194.72,-80.46]].forEach((q,i)=>{pos(show(d['mol'+i],cp<2),q[0],gz+.785,q[1],i);lit(d['mol'+i],q[0],gz+.8,q[1])});
    pos(show(d.medkit,cp<2),-193.75,gz+.765,-80.45,K.rad(-175));lit(d.medkit,-193.75,gz+.8,-80.45);
    [[-187.4,-72,20],[-172.6,-74.6,200],[-159.6,-73.4,100],[-198.2,-85.6,60]].forEach((b,i)=>K.body(i%2?3:0,b,b[2],i%2?'front':'back'));
    const u4=LS.g('up4',''),u3=LS.g('up3',''),u2=LS.g('up2','');P.hpMax=u4==='hp'?140:100;P.runMul=u4==='run'?1.18:1;P.has={torch:1,bar:1,pistol:1,shotgun:1};Object.assign(P.mag,{pistol:8,shotgun:6});Object.assign(P.rsv,{pistol:36,shotgun:u3==='shells'?48:30});if(S0.ak){P.has.rifle=1;P.mag.rifle=30;P.rsv.rifle=135}P.item=S0.ak?'rifle':'shotgun';V().equip(P.item);V().fastRl=u2==='reload';P.bot=u2==='bottles'?4:2;P.mol=S0.mol?3:0;V().torch=false;
    const s=[[-177.8,-88.4,168],[-199,-85,82],[-197.6,-73.2,-4],[-177.6,-72.4,-4],[-172.4,-71.8,-6],[-147.2,-75.4,-4],[-139,-74.4,175]][cp];{const f=K.fit(s[0],s[1]);P.x=f[0];P.z=-f[1]}P.yaw=K.hy(s[2]);P.pitch=0;P.gy=P.y=groundY(P.x,P.z,0);G.lid=0;if(E.sun.shadow)E.sun.shadow.needsUpdate=true;
    if(cp===0){E.card('Глава 4','Улица');yard()}if(cp===1)post();if(cp===2)street();if(cp===3)voice();if(cp===4)through();if(cp===5)toBus();if(cp===6)finale()}
  // ---------- 0 out of the school
  function yard(){goal('Выйдите на улицу',[-199.4,-83.4]);after(1.4,()=>{snd.play('beep',.7);say('Павел','Маяк на крыше ещё мигает. А солнце уже садится.')});after(6,()=>say('Павел','Тихо. Слишком тихо.'));Z('wk',-189.6,-86.4,0,{spd:1.2,hp:95,see:9});Z('wm',-196.8,-90.6,60,{spd:1.3,see:8});K.at([-199,-84.6],3.2,()=>{check(1);post()})}
  // ---------- 1 the roadblock
  function post(){goal('Осмотрите блокпост','ak');after(.6,()=>say('Павел','Блокпост. Стояли до последнего.'));Z('wk',-191.6,-79,180,{state:'lie',spd:1.2,hp:110,on:(z,q)=>q<3.4||z.hits>0});
    const next=()=>{if(!S0.ak)return goal('Возьмите автомат','ak');if(!S0.mol)return goal('Возьмите бутылки с зажигательной смесью','mol');goal('Выходите на улицу, к машинам',[-196.4,-72.6]);K.at([-196.4,-72.6],3.4,()=>{check(2);street()})};
    item('ak',-196.2,gz+.9,-78,'Взять автомат',()=>{drop('ak');grab({src:D().gunA,n:'gunA',pose:'pis',grip:GR.gunA,hold:{p:[.09,-.12,-.44],r:[.18,Math.PI+.95,.20]},to:'equip',look:.7,snd:'iron',up(){after(.3,()=>snd.play('slide',.9,{rate:.85}))},wear(){S0.ak=1;P.has.rifle=1;P.mag.rifle=30;P.rsv.rifle=135;P.item='rifle';V().equip('rifle')},done(){E.tip('Автомат: бейте короткими очередями','4: автомат. Бейте короткими очередями',8);next()}})},{r:1.9,hl:'gunA'});
    item('mol',-194.8,gz+.95,-80.4,'Взять бутылки с горючим',()=>{drop('mol');grab({src:D().mol0,n:'molotov',pose:'jar',grip:GR.bottle,hold:{p:[.10,-.20,-.38],r:[.1,.4,.12]},to:'pocket',look:.45,snd:'bottle',done(){D().mol1.visible=D().mol2.visible=false;S0.mol=1;P.mol=3;say('Павел','Молотов. Огонь они обходят.');E.tip('Кнопка с бутылкой: бросить Молотов','G: бросить Молотов',8);next()}})},{r:1.9,hl:['mol0','mol1','mol2']});
    item('lst',-197.32,gz+1.5,-79.95,'Прочитать список',()=>{drop('lst');say('Павел','Третий «Б». Двадцать шесть. Борт три.');say('Павел','Улетели все. Значит, она их вывела.')},{r:2,hl:null});
    item('kit',-193.75,gz+.9,-80.45,'Осмотреть аптечку',()=>E.takeKit('kit',D().medkit,()=>E.choose('Аптечка','up4',['hp','Крепкое здоровье','Павел выдерживает почти в полтора раза больше ударов.'],['run','Быстрый бег','Павел бегает заметно быстрее. От орды это спасает.'],u=>{if(u==='run')P.runMul=1.18;else P.hpMax=140;P.hp=P.hpMax;snd.play('cloth',.9)})),{r:1.9,hl:'medkit'})}
  // over the cars that close the side: up on them and down
  const gy=(x,y)=>groundY(x,-y,0);
  function hop(t,x,tag,o={}){const y=Yc(x),y0=x>-149&&x<-143?4.1:3,f=K.fit(x,y+11.5,.27,1.6),z=H().spawn(f[0],-f[1],{kind:t==='rn'?4:t==='wm'?3:Math.random()<.5?0:2,y:gy(x,y+11.5),run:t==='rn',spd:o.spd??(t==='rn'?4.2:1.5),hp:o.hp??(t==='rn'?72:t==='wm'?85:100)});z.state='path';z.pv=t==='rn'?4.6:3;z.path=[[...f,gy(...f)],[x,y+8,gy(x,y+8)],[x+.3,y+5.6,gz+1.55,.55],[x-.2,y+y0,gy(x-.2,y+y0),.35]];z.tag=tag;return z}
  const come=(t,x,dy,tag,o={})=>{const z=Z(t,x,Yc(x)+dy,180,{tag,...o});K.wake(z);return z};
  // ---------- 2 the jam and the one who calls
  function street(){E.medkit('c4',-171.7,-73.9,R+.1,K.rad(-70));goal('Идите вдоль пробки',[-176.4,-72.6]);after(.8,()=>say('Павел','Все ехали к вертолётам. Не доехал никто.'));Z('wk',-186.8,-73.2,0,{spd:1.2,see:7});Z('wm',-181.6,-72.8,200,{spd:1.3,see:7});
    const s=S0.scr=Z('sc',-167.6,-69.6,200,{spd:1.6,hp:170,tag:'scr',on:(z,q)=>q<15||z.hits>0});s.onEnd=()=>{if(S0.wn===0)horde(true)};s.onDie=()=>{if(S0.wn===0)after(1.5,()=>{if(S0.wn===0){say('Павел','Не успел позвать. Но они и так слышали выстрелы.');horde(false)}})};
    K.at([-181.5,-72.8],4,()=>say('Павел','Кто это стоит? Она смотрит на меня.'));K.at([-174,-73],4.5,()=>K.wake(s))}
  function horde(full){S0.wn=1;goal('Отбейтесь от орды',{foe:1});if(full){say('Павел','Она их зовёт!');G.shake=.5;snd.play('siren',.25)}const T='h1';after(1.5,()=>{hop('rn',-188.9,T);hop('wk',-176.6,T)});after(3.4,()=>{come('wk',-160.6,1.2,T,{spd:1.6});come('wm',-160.8,-.4,T,{spd:1.5});hop('rn',-192.4,T)});
    after(8,()=>{hop('wk',-185,T,{spd:1.6});come('wk',-159.8,.4,T,{spd:1.7});if(full){hop('rn',-176.8,T);come('rn',-155.4,.6,T)}});if(full)after(14,()=>{hop('wm',-188.6,T,{spd:1.6});come('wk',-158.4,-.2,T,{spd:1.7});come('wk',-156.8,.8,T,{spd:1.5});hop('rn',-192,T)});
    after(full?14.5:8.5,()=>K.until(()=>K.left('h1','scr')===0,()=>after(1.4,()=>{check(3);voice()})))}
  // ---------- 3 the living voice
  function voice(){goal('');snd.play('_static',.5);after(.9,()=>K.radio(()=>after(.4,()=>{lena('Паша, это Лена. Очнулся всё-таки.');E.queue({who:'',t:' ',d:.05,f(){snd.calm=1;snd.music('m_petal',.9)}});say('Павел','Ты настоящая?');lena('Кашлять больше не буду, честно.');say('Павел','В школе была запись. Я думал, тебя уже нет.');lena('Я рядом. Вижу тебя с крыши. Впереди толпа, но они глупые: идут на шум.');lena('Белая машина справа. У неё ещё живая сигнализация.');E.queue({who:'',t:' ',d:.05,f(){snd.calm=0;V().release();P.lock=0;check(4);through()}})})))}
  // ---------- 4 breaking through
  function through(){const T='sl';[[-155.8,1],[-154.6,-.6],[-153.6,1.6],[-156.4,-.2],[-153.9,-1.7],[-150.4,.2],[-149.4,-.8],[-154,2.6],[-148.6,1]].forEach((p,i)=>Z(i%3===2?'wm':'wk',p[0],Yc(p[0])+p[1],rnd(0,360),{spd:1.35,hp:95,tag:T,see:6.5}));
    goal('Включите сигнализацию в белой машине','al');item('al',-164,R+1.05,-74.35,'Разбить стекло',()=>{drop('al');const X={x:-163.6,y:R+1.1,z:74.7};E.jolt(-.5,.2);P.brace=.52;E.fx.shards(-164,R,74.35);snd.play('bigglass',.8,{pos:X,rate:1.1});for(let i=0;i<30;i++)E.fx.add({...X,vx:rnd(-1.6,1.6),vy:rnd(.2,2),vz:rnd(-2.4,.4),g:8,dr:.5,s:rnd(.01,.035),a:.8,l:rnd(.4,1),k:1,r:.42,gn:.5,b:.48});goal('');
      after(.6,()=>{al=snd.loop('_alarm',.9);S0.bt=34;for(const z of H().list)if(z.tag==='sl'&&!z.dead)z.on=K.see(3.2,1.6);H().noise(X.x,X.z,60,1);K.nav.flood('lure',X.x,X.z,300);for(const z of H().list)if(z.lure)z.lure.t=rnd(30,36);lena('Пошли на звук. Обходи слева, пригнись.');goal('Обойдите толпу слева',[-155,Yc(-155)+3.4])});
      K.at([-154.6,Yc(-154.6)+1.2],3.4,fire)},{r:2,hl:null})}
  function fire(){P.mol=Math.max(P.mol,1);lena('Теперь огонь. Кинь бутылку назад, перекрой им ряд.');goal('Подожгите проход за собой',[-159.6,Yc(-159.6)]);E.tip('Кнопка с бутылкой: бросить Молотов','G: бросить Молотов',8);const lit=()=>E.fires.some(f=>Math.hypot(f.x+158.6,-f.z-Yc(-158.6))<7.8);K.until(()=>lit()||P.x>-146.5||P.mol<=0&&!E.fires.length&&(S0.nm=(S0.nm||0)+1)>120,()=>{if(lit())say('Павел','Горит. Не пройдут.');check(5);toBus()})}
  // ---------- 5 the bus
  function toBus(){goal('Заберитесь в автобус',[-139,-74.5,R+1.4]);after(1.2,()=>!S0.in&&lena('Видишь автобус? Забирайся внутрь. Там стены.'));if(G.cp===5&&K.left('bs')===0)come('rn',-166,1,'bs');K.until(()=>S0.in||inBus(P.x,P.z,-.15)&&P.gy>R+.36,()=>{if(!S0.in||S0.in===1)hold()})}
  function hold(){
    S0.in=2;S0.waves=true;S0.wt=1.2;S0.bt=0;
    const s=S0.scr2=Z('sc',-125.8,-74.2,180,{spd:1.2,hp:420,tag:'scr2',hold:true,on:()=>false});
    goal('Держитесь и убейте крикунью',{pt:s});
    after(1,()=>{if(!s.dead){s.hold=false;K.wake(s)}});
    after(2.2,()=>{if(S0.waves)lena('Впереди крикунья! Пока она жива, они будут идти. Сними её!')});
    after(26,()=>{if(S0.waves)lena('Держись, Паша. Не подходи к окнам.')});
    s.onDie=()=>{
      S0.waves=false;
      const limit=G.t+10,remaining=()=>H().list.some(z=>!z.dead&&z.tag==='bs');
      if(remaining())goal('Отбейтесь от оставшихся',{foe:1});else goal('');
      // The last straggler may be behind the wrecks, out of reach of the windows.
      K.until(()=>!P.dead&&(!remaining()||G.t>=limit),()=>{
        G.way=null;goal('');lena('Есть! Уходят… Стой. Что это?');
        // A fast kill can leave another radio line ahead of the warning.
        after(4.2,()=>K.until(()=>!P.dead&&!E.talking(),()=>{check(6);finale()}))
      })
    }}
  // ---------- 6 one last runner
  function finale(){
    S0.in=3;S0.waves=false;goal('');P.god=1;P.lock=1;P.mode='';P.cr=0;
    P.fire=P.tapFire=P.ads=false;document.body.dataset.finale='1';
    for(const z of [...H().list])if(!z.dead)H().free(z);
    // The player may be at either end. Turn into the aisle, then look out
    // through the rear window, standing on the bus floor throughout.
    const [u,v]=bus(P.x,P.z),along=cl(u,-4.8,4.8),[ax,az]=unbus(along,0);
    const [x,z]=unbus(along,cl(v,-.84,.84)),eye=cl(P.y+P.eye,1.04,1.88);
    P.ofs=P.cl=null;P.y=P.gy=P.base=.08;P.vy=0;
    G.cam={t:0,k:[
      [0,x,eye,-z,P.yaw,P.pitch,0],
      CK(.95,ax,-az,1.66,179,-3),
      CK(3.25,-142.18,-74.25,1.57,181,-3),
      CK(7.2,-143.06,-74.18,1.55,180,-9),
      CK(9,-143.06,-74.18,1.55,180,-9)
    ],end(){}};
    const steps=Math.round(Math.hypot(ax+142.18,az-74.25)/1.05);
    for(let i=0;i<steps;i++)after(1+(i+.5)*2.2/steps,()=>snd.play('step_m',.46));
    after(.18,()=>say('Павел','Это не толпа. Это кто-то один.'));
    after(2.95,charge);
    after(3.32,()=>lena('Паша… Беги. Беги оттуда!'))
  }
  function charge(){
    const road=(x,y)=>[x,y,gy(x,y)],start=road(-161,-73.45);
    const b=H().spawn(start[0],-start[1],{kind:1,y:start[2],yaw:K.zy(0),spd:3.3,hp:700,run:true,hold:true,state:'path'});
    b.tag='charger';b.grow=1.14;b.m.scale.setScalar(b.grow);b.pv=b.spd;
    S0.charger=b;b.b.chest.scale.set(1.11,1,1.08);b.b.neck.scale.set(1/1.11,1,1/1.08);
    b.arms='arms';b.ra=1;b.gp=[0,.16,1];b.gl=6;
    b.mat.userData.tint.value.set(1,.94,.87);
    // Vault the car, sprint towards the player and cut mid-lunge at the window.
    b.path=[start,road(-155.1,-73.56),[-152.38,-73.86,1,.46],[-151.5,-73.95,1],
      [...road(-149.35,-74.36),.30],road(-146.25,-74.22),[-144.13,-74.16,-.08,.12]];
    b.onLand=()=>{if(b.pi===2)snd.play('metal',.75,{pos:b,rate:.75})};
    K.until(()=>b.x>=-146.9,()=>{b.voice=.8;snd.play('attack',1,{pos:{x:b.x,y:b.y+1.8,z:b.z},rate:.81})});
    K.until(()=>b.x>=-144.72,()=>{end();P.god=0})
  }
  function groundY(x,z,y){const g=K.grid?K.grid.at(x,-z):gz;if(!inBus(x,z,.8))return g;const[u,v]=bus(x,z);if(Math.abs(u)>5.72||v<-1.25)return g;return v<1.22?.08:g+(.08-g)*cl((1.86-v)/.6,0,1)}
  return{n:4,ways:()=>K.ways(),zoneList:['U'],kinds:K.kinds,lawn:'U',bvh:1,throws:1,sky:'tex/sky4.webp',sun:{d:[.77,.36,.54],c:[1,.56,.28]},fog:[1.18,.74,.46,.0062],props:['molotov','medkit'],groups:{gunA:['ak','akmag']},warm:[-179,-.3,88],solids:[],
    reset,quit(){al?.stop();al=null},sound:()=>'Y',
    async boot(){await K.boot();const d=D(),mk=(n,p)=>{const o=E.put(p,0,-50,0);d[n]=o;return o};for(const i of[0,1,2])mk('mol'+i,'molotov');beacon=K.glow(4.5,255,150,70);beacon.position.set(-130.2,11.6,114.6);for(const q of[[-165.6,-74.4],[-161.3,-74.6]]){const s=K.glow(1.5,255,130,30);s.position.set(q[0],R+.7,-q[1]);s.visible=false;bl.push(s)}},
    step(dt){K.step(dt);if(beacon)beacon.material.opacity=G.t%2.4<.35?1:.05;if(S0.bt>0){S0.bt-=dt;const on=G.t%.8<.4;for(const b of bl)b.visible=on;if(al){const q=Math.hypot(P.x+163.6,P.z-74.7);al.set(.95/(1+(q/9)**1.3),.2)}if(S0.bt<=0){for(const b of bl)b.visible=false}}else if(al){al.stop();al=null;for(const b of bl)b.visible=false}
      if(S0.waves&&(S0.wt-=dt)<=0&&K.left('bs')<7){S0.wt=7.5;const n=++S0.wn,Q=[-147.8,-144.4,-131.6,-128.4],a=Q[n%4],b=Q[(n+2)%4];hop(n%2?'rn':'wk',a,'bs',{spd:n%2?4.2:1.7});hop(n%3?'wk':'rn',b,'bs',{spd:n%3?1.6:4.2});if(n%2===0)come('wm',-152.4,1.6,'bs',{spd:1.6})}},
    zoneAt:()=>'U',groundY,surface:(x,y,z)=>inBus(x,z)?'m':-z>-77.5&&-z<-64?'c':x<-190?'c':'g',
    // once inside, the walls of the bus hold him
    bounds(v){if(S0.in===2){const[a,b]=bus(v.x,v.z),q=unbus(cl(a,-4.8,4.8),cl(b,-.84,.84));v.x=q[0];v.z=q[1]}},
    zones(){W().zones.U.visible=true;E.sun.intensity=4.4;if(E.grass)E.grass.visible=true},
    exposure(zn,z,x){
      // Expose for the runner outside as the camera reaches the rear window.
      if(S0.in===3&&G.cam)return 5.5-3.4*cl((G.cam.t-1.8)/1.65,0,1);
      return inBus(x,z)?5.5:1.15
    },
    menu(t){Object.assign(P,{x:-196.2,z:72.6,gy:gy(-196.2,-72.6),y:gy(-196.2,-72.6)});const w=cam.aspect>1;cam.position.set(-196.2,P.y+1.5,72.6);cam.rotation.set((w?.06:.10)+Math.sin(t*.3)*.006,K.hy(-4)+Math.sin(t*.17)*.05,0);E.post.u.uExp.value=G.exp=1.15}}
}
