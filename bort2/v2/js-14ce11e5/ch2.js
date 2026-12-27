// Глава 2. Дворы.
import{field}from'./guide.js';import{Linen}from'./cloth.js';import{Nav,ground}from'./nav.js';
export default function(E){
  const{THREE,$,cl,rnd,LS,P,G,cam,scene,snd,after,say,radioLine,goal,item,drop,has,solid,pos,check,grab,door,end}=E;const W=()=>E.world,H=()=>E.horde,V=()=>E.view,D=()=>E.dyn,gz=-.42,A=[-117,-105,80,90],F0=-.25,TOP=3.15,GX=-82.4;
  const EXP={Y:1.0,G:1.0,P:40},S=(o,v=true)=>{o.visible=v;return o},v0=new THREE.Vector3(),v1=new THREE.Vector3();
  const GR={bottle:[[.056,.10,.010],[0,1,0],[-1,0,.1]],box:[[0,.070,-.028],[1,0,0],[0,-1,0]],band:[[0,.062,-.030],[1,0,0],[0,-1,0]],radio:[[.016,.052,-.034],[.62,.78,0],[-.22,.06,.97]],kit:[[.0,.254,.0],[-1,0,0],[0,-1,.1]]};
  const inShop=(x,z,m=0)=>x>A[0]-m&&x<A[1]+m&&-z<-A[2]+m&&-z>-A[3]-m;
  let linen=null,grid=null,nav=null,petals=null,glow=null,trig=[],up=()=>LS.g('up2','');
  const maxB=()=>up()==='bottles'?4:2;
  const at=(x,yb,r,f)=>trig.push({x,z:-yb,r,f}),line_=(t,f)=>trig.push({t,f});
  const Z=(kind,x,yb,o={})=>H().spawn(x,-yb,{kind,y:o.y??groundY(x,-yb,0),...o});
  const see=(far0,near0=2.3)=>(z,q)=>{const far=far0*(P.cr?.6:1),near=near0*(P.cr?.55:1);if(z.hits>0||q<near)return true;const sp=Math.hypot(P.vx,P.vz);if(q<far*.75&&sp>2.8)return true;if(q>far)return false;const dx=(P.x-z.x)/q,dz=(P.z-z.z)/q;return Math.sin(z.yaw)*dx+Math.cos(z.yaw)*dz>.35&&W().clearLine(z.x,z.y,z.z,P.x,P.gy,P.z)};
  // ---------- scenes
  function reset(cp){
    const d=D();$('bot').classList.remove('hint');trig=[];G.play2=0;G.shop=-1;G.k7=0;G.thrown=0;G.looked=0;G.din=null;G.amb=0;G.g47=0;solid('dA',1);solid('dG',1);solid('win',0);
    pos(S(d.doorA),A[1]-.13,F0,-86.61,0);pos(S(d.gate47),GX-1.63,gz+.06,-69.17,Math.PI);d.gate47.userData.a=0;pos(S(d.pane),A[1]-.13,F0+.80,-84.55,0);pos(S(d.pane2),A[1]-.13,F0+.80,-82.29,0);pos(S(d.pane3),A[1]-.13,F0+.80,-89.58,0);for(const n of['pane','pane2','pane3'])d[n].scale.y=.70;
    [[-51.5,-36.8,.4],[-51.72,-36.92,2],[-51.36,-37.06,1]].forEach((q,i)=>pos(S(d['bottle'+i],cp<2),q[0],gz+.02,q[1],q[2],i===2?1.5:0,0));pos(S(d.ammo,cp<4),GX-1.38,gz+.90,-72.9,.5);pos(S(d.ammo2,cp<6),-109.95,F0+.99,-85.1,.8);pos(S(d.bandage,cp<6),-114.6,F0+.004,-83.3,.7);pos(S(d.medkit,cp<6),-113.4,F0+.90,-80.72,.2);
    for(const n of['bottle0','bottle1','bottle2','ammo','ammo2','bandage','medkit','doorA','gate47','pane','pane2','pane3']){const o=d[n];W().light(o.userData.sh,o.position.x+(n==='gate47'?.8:0),o.position.y+(n==='gate47'?1.2:.3),o.position.z-(n==='gate47'?1:0),1);if(n==='gate47')o.userData.sh.value.forEach(v=>v.multiplyScalar(2.2))}
    H().corpse({kind:2,x:-24.2,z:7.2,y:gy(-24.2,-7.2),yaw:1.1,pose:'front'});H().corpse({kind:0,x:-55.6,z:43.2,y:gy(-55.6,-43.2),yaw:2.6,pose:'back'});H().corpse({kind:3,x:-100.74,z:76.5,y:gy(-100.7,-76.5),yaw:Math.PI*.5+.12,pose:'sit',tint:[.6,.6,.62]});H().corpse({kind:5,x:-107.1,z:88.6,y:F0,yaw:.3,pose:'back'});
    P.has={torch:1,bar:1,pistol:1};P.item='pistol';P.ammo=8;P.res=cp>=5?33:cp>=3?30:24;P.bot=cp>=2?Math.min(maxB(),cp>=3?maxB():1):0;V().torch=false;V().fastRl=up()==='reload';V().equip('pistol');
    const at0={0:[-2.4,-5.2,1.22],1:[-49.8,-31.5,Math.PI-.05],2:[-57.5,-63.6,2.2],3:[-96.8,-74.5,Math.PI],4:[-79,-90.6,Math.PI],5:[-103.2,-88.4,.75],6:[-113.2,-84.6,2.4],7:[-115.6,-87.6,2.5,TOP]}[cp];P.x=at0[0];P.z=-at0[1];P.yaw=at0[2];P.gy=P.y=at0[3]??groundY(P.x,P.z,0);P.pitch=0;G.lid=0;scenes(cp);E.sun.shadow.needsUpdate=true}
  function scenes(cp){
    if(cp===0)yard();if(cp<=1)gate_(cp);if(cp<=2)garages(cp);if(cp===3)row2();if(cp<=4)play(cp);if(cp<=5)shop(cp);if(cp===6)ladder();if(cp===7)roof()}
  function yard(){goal('Идите по лепесткам',()=>G.cp<1?[-41.5,-15]:[-50.6,-32.5]);after(1.4,()=>say('Павел','Лепестки. Она шла здесь.'));
    const a=Z(3,-12.6,-6.6,{state:'idle',yaw:-1.9,spd:1.0,hp:95,on:see(6)}),b=Z(2,-28.9,-12.6,{state:'idle',yaw:1.5,spd:1.35,hp:90,on:(z,q)=>q<3.4||z.hits>0});
    at(-18,-11.8,3.2,()=>say('Павел','Бельё. Висит с того самого дня.'));at(-24.6,-12.8,2.4,()=>snd.play('groan',.9,{pos:{x:b.x,y:1.2,z:b.z}}));
    at(-41.5,-15,4,()=>{check(1)});Z(0,-46.2,-24.2,{state:'idle',yaw:2.4,spd:1.15,on:see(7)})}
  function gate_(cp){
    const g=[[2,-50.7,-48.4,.1],[0,-49.2,-49.4,-.3],[5,-52.0,-47.2,.35],[3,-53.7,-46.6,.8],[0,-50.8,-50.4,-.1]];g.forEach((q,i)=>{const z=Z(q[0],q[1],q[2],{state:'idle',yaw:q[3],spd:[1.2,1.05,1.3,1.,1.15][i],hp:100,on:(z,d)=>z.lure?d<1.5||z.hits>0:see(9.5)(z,d)});z.tag='five'});
    const seen=()=>{if(G.cp<1)check(1);say('Павел','Пятеро. Патронов на всех не хватит.');goal('Найдите, чем их отвлечь','bot')};cp?after(.6,seen):at(-50.6,-32.5,3.6,seen);
    item('bot',-51.5,gz+.15,-36.85,'Взять бутылки',()=>{drop('bot');const d=D();S(d.bottle1,false);grab({src:d.bottle0,n:'bottleG',pose:'jar',grip:GR.bottle,hold:{p:[.10,-.20,-.38],r:[.1,.4,.12]},to:'pocket',look:.35,snd:'bottle',done(){S(d.bottle2,false);P.bot=maxB();goal('Бросьте бутылку в сторону от прохода',{throwAt:[-58.2,-43.5]});E.tip(E.opt.nav?'Наведите центр экрана на круг и нажмите на бутылку':'Нажмите на бутылку для броска',E.opt.nav?'Наведите прицел на круг и нажмите G':'Нажмите G для броска',8);say('Павел','Они идут на звук.');$('bot').classList.add('hint')}})},{r:1.9,hl:['bottle0','bottle1','bottle2']});
    at(-55.5,-61,3.6,()=>{check(2);goal('Идите к гаражам',[-78.4,-67.4]);say('Павел','Дальше гаражи. Она любила короткие пути.');$('bot').classList.remove('hint')})}
  const roofRun=(p,o={})=>{const z=H().spawn(p[0][0],-p[0][1],{kind:4,y:p[0][2],run:true,spd:4.3,hp:70,yaw:0,...o});z.state='path';z.path=p;z.pi=0;return z};
  function garages(cp){const d=D(),R=1.97;if(cp===2)goal('Идите к гаражам',[-78.4,-67.4]);
    at(-67.5,-67.4,2.6,()=>{for(let i=0;i<9;i++)after(i*.22,()=>snd.play('step_m',1,{pos:{x:-66-i*1.4,y:2,z:62},far:7}));after(1.1,()=>say('Павел','Кто-то бегает по крышам.'))});
    at(-72.6,-67.4,2.4,()=>{const z=roofRun([[-73.6,-62.2,R],[-79.6,-64.7,R],[-81.8,-70.0,R,1],[-87,-71.8,R],[-91.5,-73.2,R]],{hp:900});z.end='gone';snd.play('scream',1,{pos:{x:-76,y:2.4,z:63},far:9});after(2.3,()=>say('Павел','Быстрый. Очень быстрый.'))});
    trig.push({x:GX-.7,z:70.9,r:.9,f(){if(!V().torch){V().torch=true;snd.play('click',.8)}}});at(-88,-67.4,2.4,()=>{if(V().torch){V().torch=false;snd.play('click',.8)}});
    at(-78.2,-67.4,2.3,()=>{if(G.cp<3&&!G.g47){say('Павел','Сорок седьмой не заперт.');goal('Осмотрите гараж 47',()=>has('gate')?'gate':has('bench')?'bench':[-94.5,-67.6])}});
    item('gate',GX-.8,gz+1.1,-69.15,'Открыть гараж 47',()=>{G.g47=1;drop('gate');solid('dG',0);door('gate47',E.away(d.gate47,109),.7,1.6,1);const z=Z(5,GX+.1,-73.4,{yaw:0,spd:1.2,hp:115});z.state='path';z.path=[[GX+.1,-73.4,gy(GX,-73.4)],[GX-.65,-71.4,gy(GX-.65,-71.4)],[GX-.75,-68.2,gy(GX-.75,-68.2)]];z.pv=1.35;after(.5,()=>snd.play('attack',1,{pos:{x:GX,y:1.2,z:73}}));
      item('ammo',GX-1.38,gz+.95,-72.9,'Взять патроны',()=>{drop('ammo');grab({src:d.ammo,n:'ammo',pose:'box',grip:GR.box,hold:{h:[[.085,-.125,-.33],[-.45,.62,-.64],[-.35,.45,.82]]},to:'pocket',regoal:1,snd:'box',look:.4,done(){P.rsv.pistol+=18;snd.play('pocket',.6)}})},{r:1.5});
      item('bench',GX-1.35,gz+.95,-71.7,'Осмотреть верстак',()=>{drop('bench');choose()},{r:1.5,hl:null})},{r:1.9,hl:'gate47'});
    at(-94.5,-67.6,2.6,()=>{goal('Не дайте ему зайти сбоку',{foe:1});const z=roofRun([[-88,-73.5,R],[-93.4,-73.0,R],[-96.8,-74.6,gy(-96.8,-74.6),1]]);z.end='walk';z.tag='run1';G.wait=()=>{if(z.dead){G.wait=null;after(.8,()=>{say('Павел','Такие бьют сбоку. Не стоять на месте.');check(3);row2()})}}})}
  function row2(){goal('Выйдите к детской площадке',[-79,-89.5]);Z(2,-86.5,-82.4,{state:'idle',yaw:-1.6,spd:1.3,on:see(8)});Z(0,-83.4,-81.6,{state:'lie',yaw:1.2,spd:1.1,on:(z,q)=>q<4.6||z.hits>0});G.play2=0;
    at(-79,-89.5,2.4,()=>{if(G.cp<4)check(4);if(!G.play2)play(4)})}
  function play(cp){if(cp<4||G.play2)return;G.play2=1;goal('Идите по лепесткам','chalk');snd.calm=1;after(.8,()=>snd.music('m_photo',.85));
    item('chalk',-79.3,-.2,-94.6,'Прочитать надпись',()=>{drop('chalk');say('Павел','«Потерялся? Иди по цветам».');say('Павел','Она учила их, как выжить.');after(5.2,()=>{goal('Идите по нарисованным цветам',[-102.6,-88.4]);snd.calm=0})},{r:2.6});
    at(-90,-97.5,3,()=>{drop('chalk');snd.calm=0;goal('Идите по нарисованным цветам',[-102.6,-88.4])});
    at(-102.6,-88.4,2.4,()=>{if(G.cp<5){check(5);shop(5)}})}
  function shop(cp){if(cp<5||G.shop===G.t)return;G.shop=G.t;const d=D();goal('Войдите в медпункт','dA');after(.7,()=>say('Павел','Медпункт. Развернули при эвакуации.'));
    item('dA',A[1],F0+1.1,-86.0,'Войти в медпункт',()=>{drop('dA');solid('dA',0);door('doorA',E.away(d.doorA,100),.3,1.3);goal('Найдите её след',()=>has('shelf')?'shelf':'band');after(1,()=>say('Павел','Лена?'));
      item('shelf',-109.5,F0+1.2,-85.2,'Осмотреть полки',()=>{drop('shelf');say('Павел','Лекарства на месте. Пропали только бинты.');look()},{r:2.7,hl:null});
      item('band',-114.6,F0+.1,-83.3,'Поднять бинт',()=>{drop('band');grab({src:d.bandage,n:'bandage',pose:'box',grip:GR.band,hold:{h:[[.085,-.125,-.33],[-.45,.62,-.64],[-.35,.45,.82]]},to:'pocket',regoal:1,snd:'paper',look:1.5,up(){say('Павел','Кровь свежая. Значит, ранена она.')},done(){look()}})},{r:1.8});
      trig.push({x:-112.6,z:82,r:1.1,f(){if(!V().torch){V().torch=true;snd.play('click',.8)}}});item('kit',-113.4,F0+1.0,-80.72,'Взять аптечку',()=>{if(P.kits>=3)return E.tip('Больше трёх не унести','Больше трёх не унести',3);drop('kit');grab({src:d.medkit,n:'medkit',pose:'bar',grip:GR.kit,at:[0,.2,0],hold:{p:[.10,-.30,-.42],r:[.1,.35,0]},to:'pocket',regoal:1,snd:'take',look:.35,done(){P.kits=Math.min(3,P.kits+1);snd.play('pocket',.6);E.tip('Аптечка: кнопка с крестом','H: перевязаться',5)}})},{r:1.9});
      item('am2',-109.95,F0+1.05,-85.1,'Взять патроны',()=>{drop('am2');grab({src:d.ammo2,n:'ammo',pose:'box',grip:GR.box,hold:{h:[[.085,-.125,-.33],[-.45,.62,-.64],[-.35,.45,.82]]},to:'pocket',regoal:1,snd:'box',look:.4,done(){P.rsv.pistol+=18;snd.play('pocket',.6)}})},{r:1.7})},{r:1.9,hl:'doorA'})}
  function look(){if(++G.looked<2||G.amb)return;G.amb=1;const go=()=>{if(G.amb===1){G.amb=2;ambush()}};after(3.0,()=>{goal('Вернитесь в зал',[-109.8,-84.6]);trig.push({x:-109.8,z:84.6,r:2.9,f(){after(.4,go)}});after(16,go)})}
  function smash(n,yb){const d=D(),x=A[1]-.1;d[n].visible=false;E.fx.shards(x-.4,F0,-yb);if(Math.hypot(P.x-x,P.z+yb)<3.7)P.brace=.52;snd.play('bigglass',1.1,{pos:{x,y:1.4,z:-yb},far:12});G.shake=.7;for(let i=0;i<46;i++)E.fx.add({x,y:F0+rnd(.85,2.05),z:-yb+rnd(-.6,.6),vx:rnd(-4.2,-.4),vy:rnd(-.6,1.6),vz:rnd(-1.2,1.2),g:8,dr:.5,s:rnd(.012,.05),a:.75,l:rnd(.5,1.1),k:1,r:.45,gn:.52,b:.5})}
  function ambush(){goal('Отбейтесь',{foe:1});const j=(yb,n,sd)=>{const z=roofRun([[-99.5,yb-sd,gy(-99.5,yb-sd)],[-101.7,-86.5,gy(-101.7,-86.5)],[-103.7,yb,gy(-103.7,yb)],[-106.6,yb,F0,1.1]],{hp:72});z.end='walk';z.tag='amb';z.onHop=()=>smash(n,yb)};
    snd.play('scream',1,{pos:{x:-100,y:1,z:84},far:12});after(.9,()=>j(-83.9,'pane',2.6));after(1.6,()=>say('Павел','В окно!'));after(5.4,()=>j(-88.9,'pane3',-1));after(10.4,()=>j(-81.65,'pane2',4.8));
    after(10.6,()=>{G.wait=()=>{if(!H().list.some(z=>z.tag==='amb'&&!z.dead)&&!E.timers.length){G.wait=null;after(1,()=>{say('Павел','Ранена. И всё равно оставила мне дорогу.');check(6);ladder()})}}})}
  function ladder(){goal('Поднимитесь на крышу','lad');D().pane.visible=D().pane2.visible=D().pane3.visible=false;
    item('lad',-116.15,F0+1.2,-89.3,'Подняться на крышу',()=>{drop('lad');P.lock=1;goal('');V().torch=false;{const v=(x,y,b)=>new THREE.Vector3(x,y,-b),r=(a,b,i,x)=>({a,b,p:v(x,F0+.28+i*.30,-89.45),F:new THREE.Vector3(0,1,0),N:new THREE.Vector3(0,-.25,1).normalize(),pose:'bar',off:.030}),e=(a,b,x)=>({a,b,p:v(x,TOP+.225,-89.58),F:new THREE.Vector3(0,0,1),N:new THREE.Vector3(0,-1,0),pose:'palm'});const K=[[0,P.y+P.eye],[.8,F0+1.62],[2.2,F0+2.7],[3.4,F0+3.9],[4.4,TOP+1.35]],eye=t=>{let i=0;while(i<K.length-2&&t>K[i+1][0])i++;const q=cl((t-K[i][0])/(K[i+1][0]-K[i][0]),0,1);return K[i][1]+(K[i+1][1]-K[i][1])*q*q*(3-2*q)},wh=h=>{for(let t=.3;t<4.4;t+=.02)if(eye(t)>=h&&t>.8)return t;return 4.4},H=[[],[]];for(let i=4;i<=10;i++){const h=F0+.28+i*.30,a=i<6?.42+(i-4)*.34:wh(h-.40),b=wh(h+.06);if(b>a+.12&&h<TOP+.1)H[i%2].push(r(a,b,i,i%2?-115.98:-116.36))}for(const l of H)for(let i=0;i+1<l.length;i++)l[i].b=Math.min(l[i].b,l[i+1].a-.16);H[0].push(e(Math.max(3.55,H[0].at(-1).b+.2),4.3,-116.38));H[1].push(e(Math.max(3.4,H[1].at(-1).b+.2),4.2,-115.96));V().plant({T:4.8,R:H[0],L:H[1]})}for(let i=0;i<8;i++)after(.5+i*.42,()=>snd.play(i%2?'iron':'cloth',.4));const y=TOP,s=Math.PI;
      G.cam={t:0,k:[[0,P.x,P.y+P.eye,-P.z,P.yaw,P.pitch,0],[.8,-116.17,F0+1.62,-88.95,s,.35,0],[2.2,-116.17,F0+2.7,-89.05,s,.55,.02],[3.4,-116.17,F0+3.9,-89.05,s,.1,-.02],[4.4,-116.17,y+1.35,-88.75,s-.15,-.1,.02],[5.4,-115.9,y+1.62,-87.9,s-.35,-.02,0]],end(){P.x=-115.9;P.z=87.9;P.gy=P.y=y;P.yaw=s-.35;P.pitch=-.02;P.lock=0;G.cam=null;check(7);roof()}}},{r:2.5})}
  function roof(){goal('Осмотритесь',[-130.2,-114.6,7.4,'Школа']);G.k7=0;after(1.6,()=>{snd.play('beep',.8);say('Павел','Рация. Сигнал чище.');after(1.4,()=>{const s=new THREE.Object3D();s.position.set(.20,-.44,-.20);cam.add(s);snd.play('pocket',.7);
      V().take({src:s,n:'radio',pose:'box',grip:GR.radio,hold:{p:[.10,-.165,-.33],r:[-.10,-.22,-.10]},to:'hold',up(){const st=snd.loop('_static',.2);after(.4,()=>{radioLine('Говорит Энка-один. Говорит Энка-один.',2.8,()=>st?.set(.08));radioLine('Последний борт на закате.',2.4);say('Павел','Школа. Сигнал идёт из школы.');say('Павел','Держись. Иду к тебе.');E.queue({who:'',t:' ',d:.1,f(){snd.calm=1;snd.music('m_petal',1);st?.stop();after(5.5,()=>{V().release();end()})}})})},done(){cam.remove(s)}})})})}
  // the workbench: one of two improvements
  function choose(){E.choose('Верстак','up2',['reload','Быстрая перезарядка','Павел меняет магазин и вставляет патроны почти в полтора раза быстрее.'],['bottles','Подсумок для бутылок','С собой помещается четыре бутылки вместо двух.'],u=>{V().fastRl=u==='reload';if(u==='bottles')P.bot=4;snd.play(u==='reload'?'slide':'bottle',.9);say('Павел','Пригодится.');goal('Идите дальше между гаражами',[-94.5,-67.6])})}
  // visible ground from the walk map, smooth between the cells
  const hgt=(x,b)=>grid?grid.at(x,b):gz;
  const gy=(x,b)=>groundY(x,-b,0);
  function groundY(x,z,y){const b=-z;if(inShop(x,z))return y>1.6?TOP:F0;if(x>-105.1&&x<-103.4&&b>-87.4&&b<-84.6){const h=hgt(x,b);return h+(F0-h)*cl((-103.4-x)/1.2,0,1)};if(x>-3.3&&x<2.3){if(b>-2.35)return 0;if(b>-3.1)return hgt(x,b)*(-2.35-b)/.75}return hgt(x,b)}
  return{n:2,ways:()=>field(grid,(x,z)=>groundY(x,z,0)),zoneList:['Y','G','P'],kinds:[0,2,3,4,5],props:['doorA','gate47','ammo','bandage','medkit','bottleG','pane'],warm:[-3,-.4,10],bvh:1,throws:1,onCrash(){G.noise=1;if(G.cp===1&&!G.thrown&&P.bot<maxB()){
      const five=H().list.filter(z=>z.tag==='five'&&!z.dead),fooled=five.some(z=>z.lure);
      if(five.length&&!fooled&&P.bot){goal('Бросьте бутылку ближе к толпе',{throwAt:[-58.2,-43.5]});return}
      G.thrown=1;$('bot').classList.remove('hint');E.tip('','');
      goal(fooled?'Пройдите, пока они отвлеклись':'Пройдите к гаражам',[-55.5,-61])
    }},
    solids:[[-105.3,-104.9,-86.65,-85.35,F0-1,F0+2.2,'','dA'],[GX-1.7,GX,-69.35,-69.1,gz,gz+2.2,'','dG']],
    reset,quit(){},sound:z=>z==='P'?'A':'Y',
    async boot(){const w=W();grid=await ground('data/c2/');w.grid=grid;nav=new Nav(grid);H().nav=nav;const d=D(),mk=(n,p)=>{const o=E.put(p,0,-50,0);d[n]=o;return o};for(const i of[0,1,2])mk('bottle'+i,'bottleG');mk('ammo2','ammo');mk('pane2','pane');mk('pane3','pane');E.fixDyn(['ammo','pane']);
      // One pass per flat pane, with the reflection probe from this yard.
      for(const pane of [d.pane,d.pane2,d.pane3])for(const {material:m} of pane.children){
        if(m.name!=='glass')continue;
        m.forceSinglePass=true;
        m.envMap=w.env.G||m.envMap;
        m.opacity=.26;m.roughness=.18;m.color.setRGB(.17,.23,.25);
      }
      // petals on the ground
      linen=new Linen(w,scene);const T=[[-3.2,-5.8],[-6.5,-8.0],[-11,-10.2],[-16,-11.5],[-21.4,-12.3],[-29.6,-13.6],[-36,-14.5],[-42,-15.4],[-46.4,-20],[-50.2,-25.6],[-50.7,-31.6],[-54.2,-59.5],[-58.4,-64.6],[-63.4,-67.2],[-79.2,-86.6],[-78.8,-91.2]],g=w.prop('petal',w.zoneSH('Y')).children[0],I=new THREE.InstancedMesh(g.geometry,g.material,T.length*4),M=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler();let k=0;for(const[x,y]of T)for(let i=0;i<4;i++){const s=rnd(1.3,2.1);M.compose(v0.set(x+rnd(-.35,.35),groundY(x,-y,0)+.035+(y<-60?.02:0),-y+rnd(-.3,.3)),q.setFromEuler(e.set(rnd(-.25,.25),rnd(0,6.28),rnd(-.25,.25))),v1.set(s,s,s));I.setMatrixAt(k++,M)}I.frustumCulled=false;scene.add(petals=I);
      // someone keeps a lamp lit in the school
      const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),r=x.createRadialGradient(32,32,2,32,32,32);r.addColorStop(0,'rgba(255,214,150,1)');r.addColorStop(.25,'rgba(255,180,90,.45)');r.addColorStop(1,'rgba(255,160,70,0)');x.fillStyle=r;x.fillRect(0,0,64,64);glow=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),blending:THREE.AdditiveBlending,depthWrite:false,fog:false}));glow.position.set(-130.2,6.2,114.6);glow.scale.set(5,5,1);scene.add(glow)},
    step(dt){linen?.update(dt,P,H().list,snd,W().zones.Y.visible);{const i=W().zoneAt(P.x,P.gy,P.z)==='P';if(i!==G.din){G.din=i;for(const n of['doorA','pane','pane2','pane3']){const o=D()[n];W().light(o.userData.sh,A[1]+(i?-1.1:.7),F0+1.1,o.position.z-.6,1)}}}H().mode2=1;if((G.nf=(G.nf||0)-dt)<0){G.nf=.3;if(H().list.some(z=>!z.dead&&z.state!=='idle'))nav.flood('p',P.x,P.z)}
      for(let i=trig.length-1;i>=0;i--){const q=trig[i];if(q&&Math.abs(P.gy-groundY(q.x,q.z,0))<2.3&&Math.hypot(P.x-q.x,P.z-q.z)<q.r){trig.splice(i,1);q.f()}}
      if(E.sun.castShadow&&Math.hypot(P.x-(G.sx??1e9),P.z-(G.sz??1e9))>2.5){G.sx=P.x;G.sz=P.z;const s=E.sun;s.target.position.set(P.x,0,P.z);s.position.copy(E.SD).multiplyScalar(60).add(s.target.position);s.target.updateMatrixWorld();s.shadow.needsUpdate=true}
      if(glow)glow.material.opacity=.75+.2*Math.sin(G.t*7)*Math.sin(G.t*2.3)},
    zoneAt(x,y,z){return inShop(x,z)&&y<2.95?'P':x>-58?'Y':'G'},groundY,surface(x,y,z){return inShop(x,z)?'c':y>1?'m':x<-58&&(-z>-84&&-z<-65)||Math.abs(x+53.5)<3.4||x<-99&&-z<-79?'c':W().zoneAt(x,y,z)==='Y'&&-z>-13&&-z<-8.5?'c':'g'},
    bounds(v){if(P.gy>2){v.x=cl(v.x,A[0]+.55,A[1]-.55);v.z=cl(v.z,A[2]+.55,A[3]-.55);if(v.x<-115.3&&v.z>88.25)v.z=88.25}},
    zones(){const Q=W().zones,z=W().zoneAt(P.x,P.gy,P.z),b=-P.z;Q.Y.visible=P.x>-104||P.gy>2;Q.G.visible=b<-34||P.x<-44;Q.P.visible=P.x<-90&&b<-74;E.sun.intensity=z==='P'?0:5.2;if(glow)glow.visible=P.gy>2;if(petals)petals.visible=true},
    exposure(zn,z,x){return zn==='G'&&Math.abs(x-GX)<1.8&&z>69.6&&z<75?4.2:zn==='G'&&x>-97&&x<-62&&(z>65.4&&z<69.6||z>80.3&&z<84.2)?2.2:EXP[zn]},
    menu(t){Object.assign(P,{x:-14,z:10.5,gy:gy(-14,-10.5),y:gy(-14,-10.5)});const w=cam.aspect>1;cam.position.set(-14.2,1.15,10.6);cam.rotation.set((w?.07:.10)+Math.sin(t*.3)*.006,1.62+Math.sin(t*.17)*.05,0);E.post.u.uExp.value=G.exp=EXP.Y}}
}
