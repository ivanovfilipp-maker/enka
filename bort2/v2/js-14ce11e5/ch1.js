import{floors}from'./guide.js';
import{Board}from'./board.js';import{Linen}from'./cloth.js';
// Глава 1. Квартира.
export default function(E){
  const{THREE,$,cl,rnd,P,G,cam,scene,snd,after,say,radioLine,goal,item,drop,has,solid,pos,check,grab,door,end,SD}=E;const F=7,FL=[-3.2,9.6,-3.0,10.6,[[4.5,8.9,7],[4.0,9.2,7],[2.2,5.0,7],[0,1,0]]],W=()=>E.world,H=()=>E.horde,V=()=>E.view,D=()=>E.dyn;
  const EXP={A:12,B:6,S:9,Y:1.0},S=(o,v=true)=>{o.visible=v;return o},BOX={p:[0,-.024,.004],S:[1,0,0],N:[0,1,.08]};
  const GR={tor:[[-.024,-.008,-.012],[0,.765,.644],[.995,.10,.05]],bar:[[-.024,.003,-.005],[0,1,0],[1,0,.05]],pis:[[-.026,-.052,-.066],[0,.945,.33],[1,0,.12]],water:[[.058,.085,.012],[0,1,0],[-1,0,.1]],radio:[[.016,.052,-.034],[.62,.78,0],[-.22,.06,.97]],box:[[0,.070,-.028],[1,0,0],[0,-1,0]],petal:[[-.032,.064,-.060],[1,0,0],[0,-1,0]],note:[[.063,-.066,-.030],[.62,.78,0],[-.28,.10,.97]]};
  let noteMesh=null,linen=null;
  // Both the close-up and the paper in the hand use the same decoded images.
  async function preparePhoto(){
    const prints=Array.from($('ph').querySelectorAll('img'));
    await Promise.all(prints.map(img=>img.decode()));
    const paper=new THREE.PlaneGeometry(.098,.124);
    noteMesh=new THREE.Group();
    for(const [i,img] of prints.entries()){
      const map=new THREE.Texture(img);map.colorSpace=THREE.SRGBColorSpace;map.needsUpdate=true;
      const mat=new THREE.MeshStandardMaterial({map,roughness:i?.8:.58});
      W().near(mat);
      const side=new THREE.Mesh(paper,mat);
      if(i)side.rotation.y=Math.PI;
      side.frustumCulled=false;
      noteMesh.add(side);
    }
  }
  function noteProp(){return noteMesh}
  function reset(cp){
    // doors: hinge edges
    const d=D();pos(S(d.doorB),1.40,F,4.555,0);pos(S(d.doorBath),1.855,F,2.50,-Math.PI/2);pos(S(d.doorExit),-.655,0,.17,-Math.PI/2);solid('dB',1);solid('dBath',1);solid('dExit',1);solid('hole',1);
    G.bath=false;G.box=0;G.scratch=null;[0,1,2].forEach(i=>board(i));
    pos(S(d.torch,cp<1),4.42,F+.022,9.0,.7,0,0);pos(S(d.radio,cp<2),5.33,F+.395,8.12,.5);pos(S(d.water),4.32,F,9.62,0);pos(S(d.crowbar,cp<3),5.42,F+.21,6.13,0,.18,.10);pos(S(d.ammo),2.62,F+.0,1.45,.4);pos(S(d.petal),.35,.014,-1.55,.6,.05,.1);d.petal.scale.setScalar(1.7);S(d.pistolW,cp<5);
    for(const[n,x,y,yb]of[['doorB',1.8,8.2,4.95],['doorBath',2.2,8.2,2.1],['doorExit',-.25,1.2,.6],['plank0',6.2,7.7,6.3],['plank1',6.2,7.7,6.3],['plank2',6.2,7.7,6.3],['torch',4.42,7.3,9.0],['radio',5.33,7.7,8.12],['water',4.5,7.4,9.3],['crowbar',5.42,7.5,6.3],['ammo',2.62,7.3,1.6],['petal',.35,.3,-1.55]])W().light(d[n].userData.sh,x,y,-yb,1);
    // the patrolman sits against the wall of the lower landing, his pistol by his hand
    H().corpse({kind:1,x:-1.10,z:-5.62,y:4.2,yaw:Math.PI/2+.10,pose:'sit',tint:[.34,.37,.42]});pos(d.pistolW,-.62,4.2+.016,5.12,.9,0,-Math.PI/2);W().light(d.pistolW.userData.sh,-.6,4.6,-5.2,1);E.fx.decal(1,-1.288,5.02,-5.62,new THREE.Vector3(1,0,0),.42);E.fx.decal(1,-.92,4.212,-5.45,new THREE.Vector3(0,1,0),.5,1.2);
    if(cp===0)wake();else{const at={1:[4.5,8.9,2.2,7],2:[5.0,7.6,2.6,7],3:[6.2,5.0,Math.PI,7],4:[2.2,5.0,1.57,7],5:[-.2,6.2,0,4.2],6:[-.65,4.9,0,1.4]}[cp];P.x=at[0];P.z=-at[1];P.yaw=at[2];P.gy=P.y=at[3];P.pitch=0;P.has={torch:1};G.lid=0;setup(cp)}}
  function wake(){
    P.x=3.62;P.z=-9.35;P.gy=P.y=F;P.lock=1;P.yaw=3.0;P.pitch=0;G.lid=0;G.blur=1;V().torch=false;goal('');
    // lying on the mattress: ceiling, then the window, then up
    G.cam={t:0,k:[[0,3.6,F+.34,9.75,2.9,1.25,.35],[3,3.6,F+.34,9.75,2.9,1.20,.30],[5.2,3.62,F+.40,9.7,1.9,.55,.18],[7,3.62,F+.42,9.7,4.4,.10,.12],[9,3.7,F+.85,9.45,3.6,-.10,.05],[11.2,3.95,F+1.62,9.2,3.75,-.12,0]],end(){P.x=3.95;P.z=-9.2;P.yaw=3.75;P.pitch=-.12;P.lock=0;G.cam=null;setup(0)}};
    G.open=0;after(1.2,()=>G.open=.35);after(2.1,()=>G.open=0);after(2.8,()=>G.open=.6);after(3.6,()=>G.open=.15);after(4.3,()=>G.open=1);
    after(.6,()=>snd.play('hurt',.35,{rate:.8,wet:.4}));for(const t of[1.4,2.5,3.4])after(t,()=>snd.play('drip',.8,{wet:.7}));after(7.2,()=>snd.play('cloth',.8));after(8.6,()=>snd.play('cloth',.8));after(5.2,()=>say('Павел','Голова… Кто-то её перевязал.'));after(8.6,()=>say('Павел','Кто меня сюда притащил?'))}
  function setup(cp){
    const d=D();
    if(cp<=0){goal('Осмотритесь: что-то блестит у матраса','torch');
      item('torch',4.42,F+.05,9.0,'Взять фонарик',()=>{drop('torch');grab({src:d.torch,n:'torch',left:1,pose:'tor',grip:GR.tor,hold:{p:[-.13,-.09,-.42],r:[-.35,Math.PI-.35,0]},to:'equip',look:.25,wear(){P.has.torch=1;V().torch=true;snd.play('click',.9)},done(){check(1);setup(1)}})},{r:1.9});
      item('water',4.32,F+.12,9.62,'Выпить воды',()=>{drop('water');grab({src:d.water,n:'water',regoal:1,pose:'jar',grip:GR.water,hold:{p:[.10,-.20,-.36],r:[.05,.4,.08]},to:'drink',snd:'bottle',up(){after(.45,()=>snd.play('drink',.9))},done(){P.hp=100;say('Павел','Тёплая. Но сойдёт.')}})},{r:1.7})}
    if(cp===1){goal('Проверьте карманы',null);say('Павел','Форма моя. А имя… Павел. Точно, Павел.');item('pocket',0,0,0,'Проверить карманы',()=>{drop('pocket');goal('');const s=new THREE.Object3D();s.position.set(.20,-.44,-.20);cam.add(s);snd.play('pocket',.8);P.lock=1;V().take({src:s,make:noteProp,pose:'photo',grip:GR.note,hold:{p:[.03,-.055,-.30],r:[-.12,-.04,-.05]},to:'hold',on(){snd.play('paper',.8)},up(){after(.55,()=>{note(()=>{V().release();check(2);setup(2)})})},done(){cam.remove(s)}})},{r:1e9})}
    if(cp===2){goal('Найдите источник звука','radio');item('radio',5.33,F+.45,8.12,'Взять рацию',()=>{drop('radio');radio()},{r:1.8});let k=0;G.rad=()=>{if(G.cp!==2||!has('radio'))return;snd.play('_static',.55,{pos:{x:5.33,y:F+.45,z:-8.12},far:2.5});if(k++%2)snd.play('beep',.6,{pos:{x:5.33,y:F+.45,z:-8.12}});after(5.4,()=>G.rad?.())};G.rad()}
    if(cp===3){goal('Осмотрите квартиру, найдите выход','front');if(P.item!=='bar'){P.has.bar=1;P.item='bar';V().equip('bar')}after(.6,()=>say('Павел','Стол накрыт. Как будто вышли на минуту.'));kitchen()}
    if(cp===4){P.has.bar=1;P.item='bar';V().equip('bar');landing()}
    if(cp===5){P.has.bar=1;P.has.pistol=1;P.item='pistol';P.ammo=8;P.res=16;V().equip('pistol');wave()}
    if(cp===6){P.has.bar=1;P.has.pistol=1;P.item='pistol';P.ammo=8;P.res=16;V().equip('pistol');exit()}}
  function note(done){P.lock=1;document.body.classList.add('ph');const e=$('photo');e.hidden=false;e.className='';requestAnimationFrame(()=>e.className='in');let k=0;goal('');snd.calm=1;const m=snd.music('m_photo',.9);say('Павел','Я тебя знаю. Откуда?');
    $('ph').onclick=$('phn').onclick=()=>{if(++k===1){e.classList.add('flip');snd.play('paper',.8);$('phn').textContent='Убрать';say('Павел','«Найдите…» Дальше размыто.')}else{e.className='';setTimeout(()=>{e.hidden=true;$('phn').textContent='Перевернуть'},350);P.lock=0;snd.calm=0;snd.play('pocket',.7);document.body.classList.remove('ph');$('ph').onclick=$('phn').onclick=null;done()}}}
  function radio(){G.rad=null;const d=D();
    grab({src:d.radio,n:'radio',pose:'box',grip:GR.radio,hold:{p:[.085,-.165,-.33],r:[-.10,-.22,-.10]},to:'hold',snd:'take',up(){P.lock=0;let st=snd.loop('_static',.28);
      const L=['Говорит Энка-один. Говорит Энка-один.','Последний борт на закате.','Кхе-кхе… Повторяю: последний борт на закате.'];
      after(.5,()=>{radioLine('Говорит Энка-один. Говорит Энка-один.',2.8,()=>st?.set(.10));radioLine('Последний борт на закате.',2.4);radioLine('Кхе-кхе… Повторяю: последний борт на закате.',4);say('Павел','Кто это? Ответьте!');E.queue({who:'',t:'Тишина',d:2.2,f(){snd.play('beep',.8);st?.set(.30)}});E.queue({who:'Павел',t:'Закат. Значит, надо успеть.',d:2.4,f(){st?.stop();st=null}});E.queue({who:'',t:' ',d:.05,f(){V().release();snd.play('pocket',.7);goal('Выберитесь из квартиры',()=>has('door')?'door':'bar');way()}})})}})}
  function way(){const d=D();
    item('door',2.9,F+1.1,7.7,'Осмотреть дверь',()=>{drop('door');{const o=new THREE.Vector3(1.95,F+1.34,-8.3),t=new THREE.Vector3(0,0,1),h=W().ray(o,t,1.4);if(h){const p=o.clone().addScaledVector(t,h.t),N=t.clone();E.approach(p,N.clone().negate(),{hold:.7});V().touch(()=>({p,F:new THREE.Vector3(0,.95,0).addScaledVector(N,.15).normalize(),N}),{hold:.55})}}after(.36,()=>{snd.play('wood',.7);E.jolt(-.35,-.05)});after(.62,()=>{snd.play('wood',.5);E.jolt(-.25)});say('Павел','Завалено изнутри. Меня прятали.');say('Павел','А ушли другим путём.')},{r:1.6});
    item('bar',5.42,F+.45,6.13,'Взять монтировку',()=>{drop('bar');grab({src:d.crowbar,n:'crowbar',pose:'bar',grip:GR.bar,at:[0,.06,0],hold:{p:[.10,-.17,-.42],r:[.35,Math.PI-.25,-.30]},to:'equip',look:.4,snd:'iron',wear(){P.has.bar=1;P.item='bar';V().equip('bar')},done(){drop('door');goal('Сорвите доски с пролома','plank');plank(2)}})},{r:1.8})}
  // boards over the breach: the crowbar goes behind the right-hand end
  const PH=[.30,.62,.98],BD=[];
  function board(i){const o=D()['plank'+i];S(o,G.cp<3);if(o.userData.g0)o.children.forEach((m,k)=>m.geometry=o.userData.g0[k]);else o.userData.g0=o.children.map(m=>m.geometry);pos(o,6.22,F+PH[i],5.97,Math.PI);BD[i]=null}
  function plank(i){item('plank',6.0,F+PH[i],5.97,'Сорвать доску',()=>{if(V().sw||V().tk||V().act)return;drop('plank');P.lock=1;const o=D()['plank'+i],n=2-i,B=BD[i]=new Board(o,F,n,k=>{const p={pos:o.position};if(k==='snap'){snd.play('creak',.55,{...p,rate:1.5})}else snd.play('wood',k==='hit'?1:.55,{...p,rate:k==='hit'?.78:.95})}),e=B.end(.70),t=e.clone();t.x+=.05;t.z+=.004;
      G.grab={at:[e.x-.02,-6.68],p:new THREE.Vector3(e.x+.10,e.y+.12,-6.0),eye:[1.06,1.22,1.46][i],t:0};const puff=(m,q=1)=>{for(let k=0;k<m;k++)E.fx.add({x:e.x+rnd(-.10,.25),y:e.y+rnd(-.05,.1),z:-6,vx:rnd(-.5,.3),vy:rnd(0,.7)*q,vz:rnd(-.9,-.1)*q,dr:2.5,g:.6,s:.05,gs:.4,a:.22,l:1.2,r:.06,gn:.052,b:.04})};
      V().pry({tip:t,r:new THREE.Vector3(-1,0,0),b:new THREE.Vector3(0,0,-1),v:n,lift:a=>B.lift(a),on(k){const p={pos:e};if(k==='stick'){snd.play('wood',.7,{...p,rate:1.25});snd.play('bar',.25,p);E.jolt(-.25,-.12);puff(3,.6)}if(k==='creak'){snd.play('creak',.75,{...p,rate:1.15});snd.play('cloth',.5)}if(k==='stick2'){snd.play('wood',.5,{...p,rate:1.35});E.jolt(-.2,-.1)}if(k==='creak2')snd.play('creak',.9,{...p,rate:1.35});
        if(k==='pop'){B.pop();snd.play('pry',.95);snd.play('wood',.8,{...p,rate:1.1});G.shake=.45;E.jolt(.95,.55,.35,.2);puff(12,1.3);E.fx.chips?.(e.x,e.y,-6.02)}},done(){P.lock=0;G.grab=null;if(i)plank(i-1);else{goal('Пролезьте к соседям','hole');item('hole',6.22,F+.6,5.9,'Пролезть',crawl,{r:1.8,hl:null})}}})},{r:1.9})}
  // head first through the hole: the neighbours' flat is to the south
  function crawl(){drop('hole');P.lock=1;goal('');snd.play('cloth',.9);after(.9,()=>snd.play('step_w',.6));after(1.7,()=>snd.play('cloth',.9));after(2.4,()=>snd.play('thud',.35));after(3.2,()=>snd.play('step_c',.8));solid('hole',0);const s=Math.PI,y0=s+(((P.yaw-s+Math.PI)%6.2832+6.2832)%6.2832-Math.PI);
    {const h=(a,b,x,yb)=>({a,b,p:new THREE.Vector3(x,F+.025,-yb),F:new THREE.Vector3(0,0,1),N:new THREE.Vector3(0,-1,0),pose:'palm'});V().plant({T:4.0,R:[h(.75,1.5,6.0,6.28),h(1.9,2.6,6.03,5.50),h(2.98,3.45,5.99,4.86)],L:[h(1.12,2.02,6.42,5.92),h(2.4,3.12,6.41,5.16)]})}
    G.cam={t:0,k:[[0,P.x,P.y+P.eye,-P.z,y0,P.pitch,0],[.9,6.2,F+.95,6.75,s,-.62,.03],[1.9,6.22,F+.64,6.15,s,-.46,-.06],[3,6.22,F+.62,5.35,s-.08,-.42,.05],[4.1,6.2,F+1.62,4.70,s-.18,-.06,0]],step:.45,end(){P.x=6.2;P.z=-4.70;P.yaw=s-.18;P.pitch=-.06;P.lock=0;G.cam=null;solid('hole',1);check(3);setup(3)}}}
  function kitchen(){const d=D();
    item('draw',7.2,F+1.4,3.42,'Рассмотреть рисунки',()=>{drop('draw');say('Павел','«Иди по цветам». Кто вас этому учил?')},{r:1.7});
    let kn=0;G.scratch=()=>{if(G.cp!==3||G.bath)return;const q=Math.hypot(P.x-2.2,P.z+1.6);snd.play('scratch',1,{pos:{x:2.2,y:F+1,z:-1.6}});if(q<3.4&&!kn++){say('Павел','В ванной кто-то есть.')}after(rnd(1.6,3.4),G.scratch)};G.bath=false;after(2,G.scratch);
    E.medkit('mk1',7.0,4.3,F+.8,.5);
    item('bath',2.2,F+1.1,2.55,'Открыть ванную',()=>{drop('bath');G.bath=true;G.scratch=null;solid('dBath',0);door('doorBath',E.away(d.doorBath,100),.5,1.5);const z=H().spawn(2.25,-1.35,{kind:3,y:F,yaw:Math.PI,spd:1.15,hp:85,state:'idle',idle:'idleB'});after(.62,()=>{if(z.state==='idle')z.state='walk'});z.cd=.9;after(.35,()=>snd.play('attack',1,{pos:{x:2.2,y:F+1.5,z:-1.75}}));
      item('ammo',2.62,F+.05,1.45,'Взять патроны',()=>{drop('ammo');grab({src:d.ammo,n:'ammo',pose:'box',grip:GR.box,hold:{h:[[.085,-.125,-.33],[-.45,.62,-.64],[-.35,.45,.82]]},to:'pocket',snd:'box',look:.55,done(){G.box=1;snd.play('pocket',.6);if(P.has.pistol)P.rsv.pistol+=8;say('Павел','Восемь штук. Осталось найти, из чего стрелять.')}})},{r:1.4})},{r:1.35,hl:'doorBath'});
    item('front',1.5,F+1.1,5.0,'Выйти в подъезд',()=>{drop('front');if(!has('ammo')&&!G.box)drop('bath');solid('dB',0);door('doorB',E.away(d.doorB,106),.9,1.6);check(4);landing()},{r:1.3,hl:'doorB'})}
  function landing(){solid('dB',0);const d=D();if(!d.doorB.userData.sw)d.doorB.rotation.y=E.away(pos(d.doorB,1.40,F,4.555,0),106,3,-5);goal('Тихо спуститесь вниз','cop');
    if(!H().list.some(z=>z.tag==='first')){const z=H().spawn(-.15,-6.65,{kind:0,y:F,yaw:Math.PI,state:'idle',spd:1.0,hp:90,on:(z,q)=>q<(P.cr?.75:1.35)||(q<2.8&&Math.hypot(P.vx,P.vz)>2.4)||z.hits>0});z.tag='first';after(1.2,()=>{if(!z.dead){say('Павел','Стоит спиной. Подойти тихо и бить в голову.');E.tip('Стрелка вниз: присесть и идти тихо','C: присесть и идти тихо',7)}})}
    item('cop',-.80,4.2+.3,5.45,'Обыскать патрульного',()=>{drop('cop');grab({src:d.pistolW,n:'pistol',pose:'pis',grip:GR.pis,hold:{p:[.06,-.11,-.36],r:[.12,Math.PI+.95,.12]},to:'equip',look:.65,snd:'iron',up(){snd.play('slide',.8,{at:.25})},wear(){P.has.pistol=1;P.item='pistol';P.ammo=8;P.res=G.box?16:8;V().equip('pistol')},done(){say('Павел','Прости, друг. Тебе уже не нужен.');check(5);after(2.2,wave)}})},{r:1.9})}
  function wave(){goal('Отбейтесь',{foe:1});snd.play('groan',1,{pos:{x:.5,y:2,z:-3}});after(.8,()=>snd.play('attack',1,{pos:{x:-.5,y:1,z:-2}}));say('Павел','Услышали. Поднимаются снизу.');
    const a=[[.65,1.4,4.6,4],[-.6,.6,2.6,3],[-.6,0,1.2,0]];a.forEach((s,i)=>after(.2+i*2.6,()=>{const z=H().spawn(s[0],-s[2],{kind:s[3],y:s[1],yaw:0,spd:[3.2,1.2,1.45][i],run:i===0,hp:i?100:68});z.tag='w'}));
    if(!G.bath&&!G.box)after(9,()=>{const z=H().spawn(1.0,-5.0,{kind:3,y:F,spd:1.2,hp:85});z.tag='w';say('Павел','И сверху. Это тот, из ванной.')});
    G.wait=()=>{const l=H().list;if(E.timers.length===0&&l.length&&!l.some(z=>!z.dead)){G.wait=null;after(1,()=>{say('Павел','Всё. Теперь вниз.');check(6);exit()})}}}
  function exit(){goal('Выйдите во двор','exit');const d=D();item('exit',0,1.1,.3,'Открыть дверь',()=>{drop('exit');solid('dExit',0);goal('');V().torch=false;door('doorExit',E.away(d.doorExit,109),1.2,1.5,1);after(1.2,heli);
    after(8.2,()=>{goal('Осмотрите ступени','petal');item('petal',.35,.1,-1.55,'Поднять лепесток',()=>{drop('petal');snd.calm=1;snd.music('m_petal',1);V().torch=false;grab({src:d.petal,n:'petal',pose:'pin',grip:GR.petal,hold:{h:[[.075,-.150,-.33],[-.42,.66,-.62],[-.62,.12,.78]]},to:'hold',snd:'cloth',keepLock:1,up(){say('Павел','Свежий. Сорван сегодня.');say('Павел','Ты где-то рядом.');after(8.2,end)}})},{r:1.9})})},{r:1.5,hl:'doorExit'})}
  function heli(){const d=D();if(!d.heli){const g=new THREE.Group(),m=new THREE.MeshStandardMaterial({color:0x20262a,roughness:.6}),b=(x,y,z,a,c,e)=>{const o=new THREE.Mesh(new THREE.CapsuleGeometry(.5,1,4,12),m);o.scale.set(a,c,e);o.position.set(x,y,z);g.add(o);return o};b(0,0,0,2.3,2.5,3.4).rotation.x=Math.PI/2;b(0,.4,5.2,.6,3.4,.7).rotation.x=Math.PI/2;b(0,1.35,.2,1.1,1.6,.9).rotation.x=Math.PI/2;b(0,1.4,8.2,.25,1.3,.8);const rt=new THREE.Group();for(let i=0;i<4;i++){const l=new THREE.Mesh(new THREE.BoxGeometry(16,.05,.35),m);l.rotation.y=i*Math.PI/4;rt.add(l)}rt.position.y=2.1;g.add(rt);g.userData.r=rt;scene.add(g);d.heli=g}
    const h=d.heli;h.visible=true;h.userData.t=0;G.rot=snd.loop('_heli',0);after(1.2,()=>say('Павел','Вертолёт! Стой! Эй!'));after(4.2,()=>say('Павел','Он ищет сигнал… и не видит его.'))}
  return{n:1,ways:()=>{H().way=floors(W(),...FL);return floors(W(),...FL)},zoneList:['A','B','S','Y'],kinds:[0,1,2,3,4],medkits:1,props:['doorB','doorBath','doorExit','plank0','plank1','plank2','crowbar','torch','radio','water','ammo','petal'],pistol:1,warm:[0,7,-5],
    solids:[[1.3,1.5,4.5,5.5,F,F+2.1,'','dB'],[1.8,2.65,2.4,2.6,F,F+2.1,'','dBath'],[-.7,.7,.1,.3,0,2.3,'','dExit'],[5.7,6.75,5.75,5.95,F,F+2.5,'','hole']],
    reset,quit(){G.rad=null;G.rot?.stop()},
    async boot(){await preparePhoto();linen=new Linen(W(),scene);H().line=[[0,0,-.9],[-.65,0,-1.6],[-.65,1.4,-4.5],[0,1.4,-5],[.65,1.4,-4.5],[.65,2.8,-1.6],[0,2.8,-1.1],[-.65,2.8,-1.6],[-.65,4.2,-4.5],[0,4.2,-5],[.65,4.2,-4.5],[.65,5.6,-1.6],[0,5.6,-1.1],[-.65,5.6,-1.6],[-.65,7,-4.5],[0,7,-5.2]]},
    step(dt){linen?.update(dt,P,H().list,snd,W().zones.Y.visible);if((G.nf=(G.nf||0)-dt)<0){G.nf=.35;if(H().list.some(z=>!z.dead&&z.state!=='idle')){H().way??=floors(W(),...FL);H().way.set(P.x,P.z,P.gy)}}for(const b of BD)b?.step(dt);const h=D().heli;if(h?.visible){const u=h.userData;u.t+=dt;h.position.set(-34+u.t*6.5,30+u.t*.7,48+u.t*3.2);h.rotation.set(.06,-Math.PI/2-.45,.10,'YXZ');u.r.rotation.y+=dt*32;G.rot?.set(Math.max(0,.85-Math.abs(u.t-3)*.06),.15)}},
    zoneAt(x,y,z){const b=-z;if(b<-.2)return'Y';if(x<1.4)return'S';return b>5.85?'A':'B'},
    groundY(x,z,y){const b=-z;if(b<.1){if(b>-2.35)return 0;return b<-3.1?-.42:-.42*(-2.35-b)/.75}if(x>1.4)return 7;if(b>=4.4)return y<2.6?1.4:y<5.5?4.2:7;if(b<=1.7)return y<1.4?0:y<4.2?2.8:5.6;const t=(b-1.7)/2.7,c=x<0?[1.4*t,2.8+1.4*t,5.6+1.4*t]:[1.4+1.4*(1-t),4.2+1.4*(1-t),7+1.4*(1-t),0];let r=c[0];for(const v of c)if(Math.abs(v-y)<Math.abs(r-y))r=v;return r},
    surface(x,y,z){const b=-z;return b<-4.6?'g':x>1.4&&b>5.85?'w':'c'},
    bounds(v){if(-v.z<-2.9)v.z=2.9;if(-v.z<-.4)v.x=cl(v.x,-3.1,2.0)},
    zones(){const w=W(),z=w.zoneAt(P.x,P.gy,P.z),b=-P.z,Z=w.zones,up=P.gy>5.4;Z.A.visible=up&&(z==='A'||z==='B');Z.B.visible=up&&z!=='Y';Z.S.visible=true;Z.Y.visible=z!=='A'||(P.x>5&&b<7.5);E.sun.intensity=Z.Y.visible?5.2:0;if(E.grass)E.grass.visible=Z.Y.visible},
    exposure(zn,z){
      // Adapt to daylight as the leaf opens, before the camera crosses the sill.
      if(zn==='S'&&P.gy<1&&z>-2.6){
        const open=cl(Math.abs(D().doorExit.rotation.y+Math.PI/2)*.8,0,1);
        const daylight=cl((z+2.6)/2.5,0,1)*cl(-Math.cos(P.yaw)*1.6-.6,0,1)*open;
        const base=EXP.S*(.75+.25*cl((-z-1.5)/1.1,0,1));
        return base/(1+daylight*(base-1));
      }
      const f=cl(-Math.cos(P.yaw)*2-1,0,1)*cl((3.6+z)/2.2,0,1);return zn==='B'?EXP.B*(1-.58*f):EXP[zn]*(zn==='S'&&-z<1.5?.75-.25*f*(P.gy>2?1:0):1)},
    menu(t){Object.assign(P,{x:0,z:1.6,gy:0,y:0});const w=cam.aspect>1;cam.position.set(-.4,1.5,1.9);cam.rotation.set((w?.10:.13)+Math.sin(t*.3)*.006,Math.PI+(w?.20:-.02)+Math.sin(t*.17)*.04,0);E.post.u.uExp.value=G.exp=EXP.Y}}
}
