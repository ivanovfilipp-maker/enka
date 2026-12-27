// Глава 4. Улица.
import{kit,GR,BOXH}from'./kit.js';
export default function(E){
  const{THREE,$,cl,rnd,LS,P,G,cam,scene,snd,after,say,radioLine,goal,item,drop,has,solid,pos,check,grab,end}=E,K=kit(E,'data/c4/'),W=()=>E.world,H=()=>E.horde,V=()=>E.view,D=()=>E.dyn,gz=-.30,R=-.42,BX=-138.2,BY=-74.3,BA=(180-2.6)*Math.PI/180,V3=THREE.Vector3;
  K.kinds=[0,1,2,3,4,5];const Yc=x=>-72-(x+196)*.0386,show=(o,v=true)=>{o.visible=v;return o},lena=t=>E.queue({who:'Лена',t,d:Math.max(2,t.length*.075),r:1});let S0={},beacon=null,al=null,bl=[],pit=null;
  const Z=(t,x,y,deg,o={})=>K.Z(t,[x,y],deg,o),CK=(t,x,y,h,yaw,pit,roll=0)=>[t,x,h,y,K.hy(yaw),K.rad(pit),-K.rad(roll)];
  // frame of the trolleybus: along, across
  const bus=(x,z)=>{const a=x-BX,b=-z-BY,c=Math.cos(BA),s=Math.sin(BA);return[c*a+s*b,-s*a+c*b]},unbus=(u,v)=>{const c=Math.cos(BA),s=Math.sin(BA);return[BX+c*u-s*v,-(BY+s*u+c*v)]};
  const inBus=(x,z,m=0)=>{const[u,v]=bus(x,z);return Math.abs(u)<5.6+m&&Math.abs(v)<1.18+m};
  function reset(cp){const d=D();K.clear();restoreStreet();S0={ak:cp>=2,mol:cp>=2,in:false,down:false,waves:false,wt:0,wn:0,bt:0};al?.stop();al=null;for(const b of bl)b.visible=false;const lit=(o,x,h,y)=>W().light(o.userData.sh,x,h+.3,-y,1);
    pos(show(d.gunA,cp<2),-196.22,gz+.84,-78,K.rad(-80),0,Math.PI/2);lit(d.gunA,-196.22,gz+.84,-78);[[-194.93,-80.45],[-194.82,-80.36],[-194.72,-80.46]].forEach((q,i)=>{pos(show(d['mol'+i],cp<2),q[0],gz+.785,q[1],i);lit(d['mol'+i],q[0],gz+.8,q[1])});
    pos(show(d.medkit,cp<2),-193.75,gz+.765,-80.45,K.rad(-175));lit(d.medkit,-193.75,gz+.8,-80.45);
    [[-187.4,-72,20],[-172.6,-74.6,200],[-159.6,-73.4,100],[-198.2,-85.6,60]].forEach((b,i)=>K.body(i%2?3:0,b,b[2],i%2?'front':'back'));
    const u4=LS.g('up4',''),u3=LS.g('up3',''),u2=LS.g('up2','');P.hpMax=u4==='hp'?140:100;P.runMul=u4==='run'?1.18:1;P.has={torch:1,bar:1,pistol:1,shotgun:1};Object.assign(P.mag,{pistol:8,shotgun:6});Object.assign(P.rsv,{pistol:36,shotgun:u3==='shells'?48:30});if(S0.ak){P.has.rifle=1;P.mag.rifle=30;P.rsv.rifle=135}P.item=S0.ak?'rifle':'shotgun';V().equip(P.item);V().fastRl=u2==='reload';P.bot=u2==='bottles'?4:2;P.mol=S0.mol?3:0;V().torch=false;
    const s=[[-177.8,-88.4,168],[-199,-85,82],[-197.6,-73.2,-4],[-177.6,-72.4,-4],[-172.4,-71.8,-6],[-147.2,-75.4,-4],[-139,-74.4,175]][cp];{const f=K.fit(s[0],s[1]);P.x=f[0];P.z=-f[1]}P.yaw=K.hy(s[2]);P.pitch=0;P.gy=P.y=groundY(P.x,P.z,0);G.lid=0;if(E.sun.shadow)E.sun.shadow.needsUpdate=true;
    if(cp===0){E.card('Глава 4','Улица');yard()}if(cp===1)post();if(cp===2)street();if(cp===3)voice();if(cp===4)through();if(cp===5)toBus();if(cp===6)fall()}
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
  // ---------- 5 the trolleybus
  function toBus(){goal('Заберитесь в троллейбус',[-139,-74.5,R+1.4]);after(1.2,()=>lena('Видишь троллейбус? Забирайся внутрь. Там стены.'));if(G.cp===5&&K.left('bs')===0)come('rn',-166,1,'bs');K.until(()=>S0.in||inBus(P.x,P.z,-.15)&&P.gy>R+.36,()=>{if(!S0.in||S0.in===1)hold()})}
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
        after(4.2,()=>{if(!P.dead){check(6);fall()}})
      })
    }}
  // ---------- 6 he comes out of the dust, sees the trolleybus and runs at it
  const dust=(x,y,z,n,s,v=1.2,l=2.4,g=1)=>{for(let i=0;i<n;i++)E.fx.add({x:x+rnd(-s,s),y:y+rnd(0,.5),z:z+rnd(-s,s),vx:rnd(-v,v),vy:rnd(.1,.6)*v,vz:rnd(-v,v),dr:1.4,s:rnd(.25,.5)*g,gs:rnd(.5,1.1)*g,a:.34,l:rnd(.6,1)*l,r:.36,gn:.29,b:.22})};
  function fall(){S0.in=3;S0.waves=false;S0.down=true;goal('');P.god=1;P.lock=1;P.fire=P.ads=false;document.body.dataset.fall='1';pit??=buildPit();
    if(P.item!=='rifle'){P.item='rifle';V().equip('rifle')}
    for(const z of[...H().list])if(!z.dead){z.onDie=z.onEnd=null;H().kill(z,{x:0,z:0},'chest',.3)}const bx=-167.5,p0=[bx,Yc(bx)+.5];
    for(let i=0;i<5;i++)after(.5+i*.95,()=>{snd.play('bigstep',.35+i*.18);G.shake=Math.max(G.shake,.25+i*.13);const q=unbus(rnd(-4,4),rnd(-.9,.9));for(let k=0;k<5;k++)E.fx.add({x:q[0]+rnd(-.3,.3),y:R+2.7,z:q[1]+rnd(-.3,.3),vy:-.3,g:1.2,s:.04,gs:.1,a:.4,l:1.5,r:.4,gn:.36,b:.3})});after(1.6,()=>say('Павел','Это не толпа. Это кто-то один.'));
    after(3.4,()=>{const b=S0.big=H().spawn(p0[0],-p0[1],{kind:1,type:'br',y:gy(...p0),yaw:K.zy(0),spd:3,hp:90000,hold:true});b.tag='big';b.state='path';b.pv=2.9;b.path=[[...p0,gy(...p0)],[-162.5,Yc(-162.5)+.5,gy(-162.5,Yc(-162.5))],[-157.6,-73.5,gy(-157.6,-73.5)],[-151.7,-73.45,1.0,.55]];b.onLand=()=>land(b);b.onEnd=()=>roar(b);for(let i=0;i<9;i++)after(i*.35,()=>dust(p0[0]+1,.2,-p0[1],5,2.4,1.4,3.6,1.7))});
    const x=cam.position,q=[P.x,-P.z,P.y+P.eye];G.cam={t:0,k:[[0,P.x,P.y+P.eye,-P.z,P.yaw,P.pitch,0],[1.4,P.x,P.y+P.eye,-P.z,P.yaw,P.pitch-.03,0],CK(3.2,-141.4,-74.28,R+2.02,182,-2,1),CK(6.5,-142.1,-74.26,R+2,181,-1,-1),CK(13,-142.3,-74.25,R+1.98,181,0),CK(60,-142.3,-74.25,R+1.98,181,1)],end(){}}}
  function land(b){const roof=b.y>.4,X={x:b.x,y:b.y,z:b.z};snd.play('crash',roof?1.3:.7,{pos:X,far:30,rate:roof?.8:1.1});snd.play('thud',1.4,{pos:X,far:25,rate:.6});G.shake=roof?1.5:1.1;if(roof){snd.play('bigglass',1.2,{pos:X,far:25,rate:.9});for(let i=0;i<50;i++){const a=rnd(0,6.28);E.fx.add({x:X.x+Math.cos(a)*.7,y:X.y-.45,z:X.z+Math.sin(a)*.7,vx:Math.cos(a)*rnd(1,3.6),vy:rnd(.4,2),vz:Math.sin(a)*rnd(1,3.6),g:8,dr:.5,s:rnd(.012,.05),a:.8,l:rnd(.5,1.2),k:1,r:.42,gn:.5,b:.48})}}dust(X.x,X.y-.2,X.z,14,.8,1.8,1.8,.8)}
  function roar(b){b.state='scream';b.st=0;b.scd=99;b.hold=true;snd.play('roar',2,{pos:{x:b.x,y:b.y+2,z:b.z},far:40,rate:.8});snd.play('roar',.7,{rate:.75});for(const[t,k]of[[0,1.2],[.5,1.5],[1.1,1.2]])after(t,()=>G.shake=k);after(1,()=>{E.quiet();lena('Паша… Беги. Беги оттуда!')});
    after(2.6,()=>{b.yell=0;b.state='path';b.pi=0;b.pk=undefined;b.pv=6.4;b.path=[[b.x,-b.z,b.y],[-149,-73.9,gy(-149,-73.9),.4],[-145.6,-74.2,gy(-145.6,-74.2)]];b.onEnd=()=>smash(b)})}
  function smash(b){if(S0.end)return;S0.end=1;b.hold=true;b.state='idle';H().strike(b);b.ov.a=0;after(.34,()=>{for(let i=0;i<70;i++)E.fx.add({x:cam.position.x-.9,y:cam.position.y+rnd(-.4,.5),z:cam.position.z+rnd(-.8,.8),vx:rnd(1,5),vy:rnd(-.6,1.4),vz:rnd(-1,1),g:7,dr:.3,s:rnd(.01,.045),a:.85,l:rnd(.4,.9),k:1,r:.42,gn:.5,b:.48});snd.play('crash',1.2);snd.play('bigglass',1);G.shake=2.2;E.jolt(2.4,-1,2.2,.8);E.quiet();$('sub').className='';
      after(.16,()=>{G.open=-.2;snd.calm=1});
      after(.64,collapse)
    })}
  // Just outside the open doors. The baked street has a continuous ground plane.
  // During this shot replace its ground layers with a fractured cap over the pipe shaft.
  function buildPit(){
    const root=new THREE.Group(),parts=[],hidden=[],T=W().T;
    root.position.set(-139.52,R,76.51);root.visible=false;scene.add(root);
    const pavement=new THREE.MeshBasicMaterial({map:T.e_asphalt.d,side:THREE.DoubleSide,vertexColors:true});
    const concrete=new THREE.MeshBasicMaterial({map:T.conc.d,side:THREE.DoubleSide,vertexColors:true});
    function mesh(material,draw){
      const xyz=[],uv=[],color=[],geo=new THREE.BufferGeometry();
      const vertex=([x,y,z],v,u)=>{
        xyz.push(x,y,z);color.push(v,v*.86,v*.73);
        if(u===undefined)uv.push(x*.57,z*.57);else uv.push(u,y*.55)
      };
      draw((a,b,c,d,l,h=l,i)=>{
        const u=i===undefined?undefined:i*3/32,v=i===undefined?undefined:(i+1)*3/32;
        vertex(a,l,u);vertex(b,l,v);vertex(c,h,v);if(d){vertex(c,h,v);vertex(d,h,u);vertex(a,l,u)}
      });
      for(const [name,arr,n] of [['position',xyz,3],['uv',uv,2],['color',color,3]])geo.setAttribute(name,new THREE.Float32BufferAttribute(arr,n));
      const m=new THREE.Mesh(geo,material);root.add(m);return m
    }
    const ring=Array.from({length:32},(_,i)=>{
      const a=i*Math.PI/16,r=.95+.09*Math.sin(i*7.9)+.045*Math.cos(i*2.5);
      return [1.12*r*Math.cos(a),0,.68*r*Math.sin(a)]
    });
    const at=([x,y,z],h,s=1)=>[x*s,h,z*s];
    mesh(pavement,quad=>{
      ring.forEach((a,i)=>{const b=ring[(i+1)%32];quad(a,b,at(b,0,18),at(a,0,18),1.65,1.05)})
    });
    mesh(concrete,quad=>{
      ring.forEach((a,i)=>{
        const b=ring[(i+1)%32],c=at(a,-.18+.05*Math.cos(i),1.04),d=at(b,-.18+.05*Math.cos((i+1)%32),1.04);
        quad(a,b,d,c,.65+.3*a[0],.17,i);
        quad(c,d,at(b,-.45,1.43),at(a,-.45,1.43),.08,.29,i);
        quad(at(a,-.45,1.43),at(b,-.45,1.43),at(b,-5.7,1.65),at(a,-5.7,1.65),.32+.19*a[0],.008,i);
        quad(at(a,-5.7,1.65),at(b,-5.7,1.65),[0,-5.7,0],null,.01)
      })
    });
    const steel=new THREE.InstancedMesh(new THREE.CylinderGeometry(1,1,1,7),new THREE.MeshBasicMaterial({map:T.rust.d,color:0x947966}),24);
    const rod=new THREE.Object3D(),up=new V3(0,1,0);
    function pipe(i,a,b,r){
      const axis=b.clone().sub(a);rod.position.copy(a).lerp(b,.5);rod.scale.set(r,axis.length(),r);
      rod.quaternion.setFromUnitVectors(up,axis.normalize());rod.updateMatrix();steel.setMatrixAt(i,rod.matrix)
    }
    for(let i=0;i<16;i++){const a=ring[2*i];pipe(i,new V3(...at(a,-.15,1.22)),new V3(...at(a,-.15-.16*Math.abs(Math.sin(i)),.76+.12*Math.sin(i))),.012)}
    for(const s of [-1,1]){
      const a=new V3(s*1.14,-5.7,-.38),b=new V3(s*1.02,-.36,-.38),id=s<0?16:20;
      pipe(id,a,b,.105);
      for(let j=1;j<=3;j++)pipe(id+j,a.clone().lerp(b,j*.28),a.clone().lerp(b,j*.28+.016),.137)
    }
    root.add(steel);
    // Neighbouring pieces share a fracture line until gravity pulls them apart.
    const cracks=Array.from({length:8},(_,i)=>[0,.2,.33,.57,.69,.84].map((u,j)=>{
      const [x,,z]=ring[i*4],k=j?.046*Math.sin(1.75*i+4*j):0;
      return [.06*(1-u)+x*u-k*z,0,.07*(1-u)+z*u+k*x]
    }));
    for(let i=0;i<8;i++)parts.push(mesh(pavement,quad=>{
      const lip=Array.from({length:5},(_,j)=>at(ring[(4*i+j)%32],0,.99));
      const poly=[...cracks[i],...lip,...cracks[(i+1)%8].slice().reverse()];
      for(let j=0;j<poly.length-1;j++){
        const a=poly[j],b=poly[j+1];
        quad(a,b,at(lip[2],0,.62),null,1.48,1.4);
        quad(a,b,at(b,-.14),at(a,-.14),.65,.14,j)
      }
    }));
    const shadow=new THREE.Mesh(H().blobG,H().blobM);root.add(shadow);
    return {root,parts,hidden,shadow}
  }
  function restoreStreet(){
    delete document.body.dataset.fall;P.god=0;
    if(!pit)return;
    pit.root.visible=false;
    for(const m of pit.hidden)m.visible=true;
    pit.hidden.length=0
  }
  function collapse(){
    const {root,parts,hidden,shadow}=pit,{x,z}=root.position,gun=D().gunA;
    for(const m of W().zones.U.children)if(m.visible&&/^(e_(asphalt|yard|grass2|road2|joints|litter|trims|leaves2)|decals2?|metalP)$/.test(m.material?.name)){
      hidden.push(m);m.visible=false
    }
    root.visible=true;P.has={};P.item=null;V().equip(null);V().torch=false;
    E.fx.reset();H().clear();
    gun.visible=true;W().light(gun.userData.sh,x,R+.35,z-.95,1);
    G.lid=0;G.open=1;G.blur=.055;G.shake=.85;
    // He lands at the step, loses the rifle on the lip, then falls backwards.
    const portrait=cl((.85-cam.aspect)/.42,0,1);
    const key=(t,h,d,p,r)=>CK(t,x,-z-d-(h>0?.26*portrait:0),R+h+(h>0?.30*portrait:0),90,p,r);
    G.cam={t:0,k:[key(0,1.1,.22,-48,-10),key(.58,.82,.09,-39,-4),key(1.14,.8,.13,-52,0),
      key(1.69,.49,.06,-55,5),key(2.27,-4.5,.23,73,13),key(2.48,-4.32,.22,82,16),key(6.8,-4.47,.21,84,13)],end(){}};
    K.tw(2.55,u=>{
      const t=u*2.55,a=cl(t/.72,0,1),bounce=Math.max(0,t-.38);
      const y=Math.max(.035,.74-4.9*t*t)+Math.max(0,1.12*bounce-4.9*bounce*bounce);
      pos(gun,x-.32+.22*a,R+y,-z+.52+.44*(2*a-a*a),.62+.81*a,.3*(1-a),Math.PI*.5-.64*(1-a));
      shadow.position.set(gun.position.x-x+.06,.006,gun.position.z-z-.02);
      shadow.rotation.y=gun.rotation.y;shadow.scale.set(.29+y,1,1.34);shadow.visible=y<.19;
      const gap=.024*E.ss(.58,1.14,t);
      for(let i=0;i<parts.length;i++){
        const m=parts[i],w=Math.max(0,t-1.06-.15*Math.sin(i*4.3)),b=i*Math.PI/4+.38;
        m.position.set((gap+.075*w)*Math.cos(b),-4.9*w*w,(gap+.075*w)*Math.sin(b));
        m.rotation.set(-w*Math.sin(b)*1.7,w*.33,w*Math.cos(b)*1.7);m.visible=w<1.06
      }
    });
    snd.play('collapse',.8);snd.play('iron',.95,{at:.38});snd.play('metal',.5,{at:.61});dust(x,R,z,10,.6,.65,1.15,.75);
    after(1.02,()=>{snd.play('conc',1.2,{rate:.64});G.shake=.96;dust(x,R-.25,z,22,.95,.8,1.5,.85)});
    after(1.52,()=>snd.play('whoosh',1,{rate:.65}));
    after(2.24,()=>{G.shake=1.28;snd.play('thud',1.15,{rate:.7,wet:.7});dust(x,R-4.7,z,20,.8,.7,2,.85)});
    for(let j=0;j<4;j++)after(2.28+.37*j,()=>{
      for(let i=0;i<8;i++)E.fx.add({x:x+rnd(-.84,.84),y:R-rnd(0,.4),z:z+rnd(-.52,.52),vy:-rnd(.5,1.6),g:7,s:rnd(.009,.034),l:.88,k:1,r:.14,gn:.1,b:.07})
    });
    after(2.8,()=>{snd.music('m_photo',.9);snd.play('_static',.48)});
    after(3.1,()=>E.queue({who:'Лена',t:'Помнишь, куда мы сбегали с уроков?',r:1,d:3.8,min:3.8}));
    after(6.35,()=>G.open=-.2);
    after(7.25,()=>{end();restoreStreet()})
  }
  function groundY(x,z,y){const g=K.grid?K.grid.at(x,-z):gz;if(!inBus(x,z,.8))return g;const[u,v]=bus(x,z);if(Math.abs(u)>5.72||v<-1.25)return g;return v<1.22?.08:g+(.08-g)*cl((1.86-v)/.6,0,1)}
  return{n:4,ways:()=>K.ways(),zoneList:['U'],kinds:K.kinds,lawn:'U',bvh:1,throws:1,sky:'tex/sky4.webp',sun:{d:[.77,.36,.54],c:[1,.56,.28]},fog:[1.18,.74,.46,.0062],props:['molotov','medkit'],groups:{gunA:['ak','akmag']},warm:[-179,-.3,88],solids:[],
    reset,quit(){al?.stop();al=null},sound:()=>'Y',
    bigStep(b){dust(b.x,b.y,b.z,4,.4,1,1.2,.6)},
    async boot(){await K.boot();const d=D(),mk=(n,p)=>{const o=E.put(p,0,-50,0);d[n]=o;return o};for(const i of[0,1,2])mk('mol'+i,'molotov');beacon=K.glow(4.5,255,150,70);beacon.position.set(-130.2,11.6,114.6);for(const q of[[-165.6,-74.4],[-161.3,-74.6]]){const s=K.glow(1.5,255,130,30);s.position.set(q[0],R+.7,-q[1]);s.visible=false;bl.push(s)}},
    step(dt){K.step(dt);if(beacon)beacon.material.opacity=G.t%2.4<.35?1:.05;if(S0.bt>0){S0.bt-=dt;const on=G.t%.8<.4;for(const b of bl)b.visible=on;if(al){const q=Math.hypot(P.x+163.6,P.z-74.7);al.set(.95/(1+(q/9)**1.3),.2)}if(S0.bt<=0){for(const b of bl)b.visible=false}}else if(al){al.stop();al=null;for(const b of bl)b.visible=false}
      if(S0.waves&&(S0.wt-=dt)<=0&&K.left('bs')<7){S0.wt=7.5;const n=++S0.wn,Q=[-147.8,-144.4,-131.6,-128.4],a=Q[n%4],b=Q[(n+2)%4];hop(n%2?'rn':'wk',a,'bs',{spd:n%2?4.2:1.7});hop(n%3?'wk':'rn',b,'bs',{spd:n%3?1.6:4.2});if(n%2===0)come('wm',-152.4,1.6,'bs',{spd:1.6})}},
    zoneAt:()=>'U',groundY,surface:(x,y,z)=>inBus(x,z)?'m':-z>-77.5&&-z<-64?'c':x<-190?'c':'g',
    // once inside, the walls of the trolleybus hold him
    bounds(v){if(S0.in>=2&&!S0.down){const[a,b]=bus(v.x,v.z),q=unbus(cl(a,-4.8,4.8),cl(b,-.84,.84));v.x=q[0];v.z=q[1]}},
    zones(){W().zones.U.visible=true;E.sun.intensity=4.4;if(E.grass)E.grass.visible=true},
    exposure(zn,z,x){return inBus(x,z)?5.5:1.15},
    menu(t){Object.assign(P,{x:-196.2,z:72.6,gy:gy(-196.2,-72.6),y:gy(-196.2,-72.6)});const w=cam.aspect>1;cam.position.set(-196.2,P.y+1.5,72.6);cam.rotation.set((w?.06:.10)+Math.sin(t*.3)*.006,K.hy(-4)+Math.sin(t*.17)*.05,0);E.post.u.uExp.value=G.exp=1.15}}
}
