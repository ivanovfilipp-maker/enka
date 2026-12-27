// Small stories on the route. Coordinates are local plan X / Y / height above floor.
// One paint atlas per chapter, one merged opaque cutout mesh per room.
export function dressRooms(E){
  const {CN,THREE:T,world:w}=E;
  if(CN!==1&&CN!==3)return;
  const school=CN===3,pi=Math.PI,cos=Math.cos,sin=Math.sin;
  let seed=107;
  function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
  const canvas=document.createElement('canvas');
  canvas.width=1024;canvas.height=512;
  const g=canvas.getContext('2d'),paper='#d9cca9',ink='#283549',rust='#984b3f';
  function rect(c,x,y,a,b){g.fillStyle=c;g.fillRect(x,y,a,b)}
  function line(c,width,...p){
    g.beginPath();g.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);
    g.lineWidth=width;g.strokeStyle=c;g.stroke()
  }
  function text(t,x,y,size,c=ink,font='italic bold',face='serif'){
    g.fillStyle=c;g.font=font+' '+size+'px '+face;g.fillText(t,x,y,236-x)
  }
  function oval(c,x,y,a,b){
    g.fillStyle=c;g.beginPath();g.ellipse(x,y,a,b,0,0,Math.PI*2);g.fill()
  }
  function worn(){
    const wash=g.createLinearGradient(0,0,190,229);
    wash.addColorStop(0,'#593a2048');wash.addColorStop(.4,'#fff8e600');wash.addColorStop(.92,'#48332219');wash.addColorStop(1,'#2e1e164a');
    rect(wash,0,0,256,256);
    line('#65492a43',2,3,124,248,129);line('#fff9ce70',1,3,126,248,131);
    for(let i=0;i<175;i++)rect('#51351d34',rand()*255,rand()*255,rand()*5,rand()*2);
    // Dog-eared bottom corner and a flake missing from the fold.
    line('#68451b80',4,225,255,250,228,255,229);
    g.save();g.globalCompositeOperation='destination-out';
    line('#000',42,232,283,284,227);oval('#000',255,129,5,3);g.restore()
  }
  function tile(i,draw){
    g.save();g.translate((i%4)*256+6,Math.floor(i/4)*256+6);g.scale(244/256,244/256);
    g.beginPath();g.rect(0,0,256,256);g.clip();draw();g.restore()
  }
  function flower(x,y,r){
    for(let i=0;i<7;i++)oval('#b3536c',x+cos(i*2*pi/7)*r,y+sin(i*2*pi/7)*r,r*.68,r*.73);
    oval('#ddae54',x,y,r*.64,r*.64)
  }
  // Repack the unused white tile. Flat colours sample a single white texel.
  // The rest holds four small prints with individual gutters for the mip chain.
  const paw=[32,2,56,56],ticket=[96,2,154,104],binding=[2,66,85,40],
        lid=[3,114,250,139],drawing=[3,68,250,184],ration=[95,2,157,57];
  function stamp([x,y,a,b],draw){
    g.save();g.translate(x,y);g.scale(a/256,b/256);
    g.beginPath();g.rect(0,0,256,256);g.clip();draw();g.restore()
  }
  function scratches(n){
    g.globalCompositeOperation='destination-out';
    for(let k=0;k<n;k++)rect('black',rand()*256,rand()*256,rand()*6,rand()*4)
  }
  // Preserve the seed used for the books, floor litter and plant.
  const oldSeed=seed;
  tile(0,()=>{
    rect('#fff',0,0,24,24);
    stamp(paw,()=>{
      const stain='#79593c';
      for(const [x,y,r] of [[42,101,22],[93,57,24],[158,47,25],[207,83,21]])
        oval(stain,x,y,r,33);
      oval(stain,128,145,48,45);oval(stain,128,177,76,39);
      scratches(126)
    });
    if(school){
      stamp(drawing,()=>{
        // The last school drawing. One more passenger than the register counts.
        const chalk='#cec9ae',blue='#80adb8',red='#ce8393',gold='#d8b86e';
        g.lineCap='round';
        for(const [x,y,s,c]of [[53,70,1,red],[120,104,.69,blue],[173,92,.79,gold]]){
          g.save();g.translate(x,y);g.scale(s,s);
          g.beginPath();g.arc(0,0,23,0,2*pi);g.lineWidth=4;g.strokeStyle=chalk;g.stroke();
          line(chalk,3,-8,9,-3,13,6,10);oval(chalk,-9,-2,2,3);oval(chalk,8,-2,2,3);
          line(c,5,-28,23,-16,-24,2,-29,19,-20,28,20);
          line(c,5,-3,26,-26,99,24,100,3,26,-3,26);
          line(chalk,4,-10,101,-13,129,-21,131);line(chalk,4,10,102,14,128,22,129);
          g.restore()
        }
        line(chalk,4,11,108,32,122,50,108,87,135,118,129,147,138,171,122,207,127);
        line(chalk,4,203,160,196,131,212,141,222,140,234,129,233,159,218,171,203,160);
        line(chalk,4,214,170,205,197,232,198,222,169);
        line(chalk,4,229,193,245,185,246,155);oval(chalk,209,151,2,3);oval(chalk,223,151,2,3);
        text('+ Барсик',100,243,32,gold);
        flower(202,46,17);
        scratches(470)
      });
      stamp(ration,()=>{
        rect('#c9ba92',0,0,256,256);
        text('3 «Б»',9,75,55);
        for(let j=0;j<5;j++){
          const x=10+j*48;
          for(let i=0;i<4;i++)line(ink,3,x+i*9,119+rand()*14,x+i*9-1,202);
          line(ink,3,x-4,210,x+36,104)
        }
        line(ink,3,224,25,222,81);worn()
      });
      return
    }
    stamp(ticket,()=>{
      // The one unchecked item on the evacuation list, by the cold tea.
      rect('#cec5a9',1,14,185,236);
      for(let j=56;j<252;j+=42)line('#9b9a85',2,0,j,185,j);
      text('Купить',8,56,46);text('хлеб',14,105,41);text('корм',14,149,41);text('свечи',14,190,41);
      line(rust,4,6,98,103,78);line(rust,4,6,147,104,123);
      g.save();g.beginPath();g.rect(0,14,185,236);g.clip();worn();g.restore();
      for(let pass=0;pass<2;pass++){
        g.save();g.translate(-2*pass,-4*pass);
        const metal=pass?'#b89a65':'#3a2e22';
        g.strokeStyle=metal;g.lineWidth=6;g.beginPath();g.ellipse(185,91,29,40,-.37,0,2*pi);g.stroke();
        for(const angle of [.51,-.27]){
          g.save();g.translate(189,125);g.rotate(angle);
          oval(metal,0,12,17,24);oval('#58492f',0,11,9,12);
          rect(metal,-5,32,9,91);rect(metal,-12,100,9,20);rect(metal,-11,83,7,10);
          line(pass?'#f6ddab':metal,2,0,32,0,116);g.restore()
        }
        oval(pass?'#31546a':metal,224,66,24,44);oval(pass?'#91a7b0':metal,224,66,17,31);
        oval(metal,216,91,6,7);g.restore()
      }
    });
    stamp(binding,()=>{
      for(const x of [16,23,221,236])rect('#deac69',x,20,3,215);
      for(let i=0;i<5;i++)rect('#baa072',56+i*26,89+rand()*21,13,67);
    });
    stamp(lid,()=>{
      const wash=g.createLinearGradient(0,0,26,250);
      wash.addColorStop(0,'#773e31');wash.addColorStop(.37,'#995e48');wash.addColorStop(1,'#693b2b');
      rect(wash,0,0,256,256);
      rect('#734132',78,78,94,108);
      for(let i=0;i<610;i++)rect(i%2?'#dbc7a733':'#39211840',rand()*256,rand()*256,rand()*3,rand()*2);
      for(let i=0;i<34;i++){
        const x=rand()*236,y=rand()*234;
        line('#dfb98266',1,x,y,x+rand()*12,y+rand()*13)
      }
      for(const x of [0,256])for(const y of [0,256]){
        oval('#4c261f',x,y,29,41);
        oval('#b18c52',x?244:12,y?238:18,3,5)
      }
      g.setLineDash([4,3]);g.strokeStyle='#e5bd83';g.lineWidth=1;g.strokeRect(7,9,242,238)
    })
  });
  seed=oldSeed;
  tile(1,()=>{
    // Right sole. The instep and heel are mirrored for alternate steps.
    const colour=g.createLinearGradient(20,60,204,177);
    colour.addColorStop(0,'#2c221d');colour.addColorStop(.64,'#654e36');colour.addColorStop(1,'#392e23');
    g.fillStyle=colour;g.beginPath();g.moveTo(80,121);
    g.bezierCurveTo(38,28,102,0,132,9);g.bezierCurveTo(204,23,193,89,187,139);
    g.lineTo(172,166);g.lineTo(138,158);g.lineTo(122,136);g.closePath();g.fill();
    oval(colour,140,205,46,39);rect(colour,95,169,87,34);
    g.globalCompositeOperation='destination-out';
    for(let i=0;i<9;i++)line('black',7,33,26*i,98,26*i+7,123,26*i+17,193,26*i+2);
    line('black',6,120,19,126,49,116,81,144,151);line('black',6,135,165,140,242);
    for(let i=0;i<1400;i++)rect('black',rand()*256,rand()*256,1+rand()*10,1+rand()*6)
  });
  tile(2,()=>{
    if(school){
      // Old initials scratched into the desk below the loose sheet.
      const cuts=[[15,174,26,73,72,68,68,169],[86,124,127,116],[110,93,106,143],[138,164,155,158,173,70,196,67,190,154],
        [184,227,144,196,143,175,156,168,177,182,199,156,222,159,226,181,184,227]];
      for(const p of cuts){
        g.save();g.translate(3,5);line('#ba9a6d',8,...p);g.restore();
        line('#362814',7,...p)
      }
      g.globalCompositeOperation='destination-out';
      for(let i=0;i<680;i++)rect('black',rand()*256,rand()*256,rand()*5,rand()*4);
      return
    }
    // Clusters of plaster flakes tapering off around the edges.
    for(let i=0;i<74;i++){
      const x=26+rand()*196,y=40+rand()*136,h=rand()*3+1;
      for(let j=0;j<4;j++){
        const a=x+rand()*30-15,b=y+rand()*26-13,r=h*rand();
        oval('#382712',a,b+1,r*1.9,r*.72);
        oval(['#836c51','#5b432d','#685133','#ad916f'][j],a,b,r*1.8,r*.7)
      }
    }
  });
  if(!school){
    tile(3,()=>{
      rect(paper,0,0,256,256);
      for(let j=25;j<255;j+=24)line('#a5ab9b',1,0,j,256,j);
      text('Взять с собой',18,45,34);
      for(const [i,t] of ['Паспорта','Воду','Бинты','Ключи'].entries()){
        let y=85+i*38;
        text(t,61,y,28);line(ink,2,23,y,23,y-18,42,y-18,42,y,23,y);
        if(i<3)line(rust,4,18,y-12,30,y-3,53,y-27)
      }
      worn()
    });
    tile(4,()=>{
      rect('#bea66c',0,0,256,256);
      text('Мам,',17,47,36);text('Барсик у меня.',17,97,31);
      text('Я в школе.',17,145,34);text('Аня',121,201,38,rust);flower(51,199,16);worn()
    });
    tile(5,()=>{
      [0,1,2,3].forEach((i)=>{
        let y=42+i*55;line(ink,5,3,y,47+rand()*26,y+1);
        text(['Аня  8 лет','7 лет','6 лет','5 лет'][i],72,y+4,32,i%2?ink:rust)
      })
    });
    tile(6,()=>{
      rect('#cfbf9d',0,0,256,256);rect('#864b34',0,0,256,57);rect('#864b34',0,195,256,13);
      text('КРАСНОДАР',12,46,40,paper,'bold','sans-serif');text('Сочи',26,147,82);
      text('042  0713  514',18,239,25,rust,'bold','monospace');worn()
    });
    tile(7,()=>{
      for(let i=0;i<260;i++){
        let a=rand()*pi*2,r=100+rand()*9;
        rect('#724125',128+cos(a)*r,128+sin(a)*r,rand()*9,rand()*6)
      }
      for(let i=0;i<64;i++)oval('#765438',rand()*202+20,rand()*213+16,rand()*5,rand()*4)
    });
  }else{
    tile(3,()=>{
      const chalk='#c1c4af';
      text('Классная',16,44,36,chalk);text('работа',57,82,33,chalk);
      text('6 · 4 = 24',15,139,37,chalk);text('7 · 3 = 21',22,183,37,chalk);text('8 · 4 =',16,231,37,chalk);
      g.globalCompositeOperation='destination-out';
      for(let i=0;i<1250;i++)rect('black',rand()*256,rand()*256,rand()*4,rand()*3)
    });
    tile(4,()=>{
      rect('#e1dabb',0,0,256,256);
      for(let j=0;j<256;j+=14){line('#afb9b9',1,j,0,j,256);line('#afb9b9',1,0,j,256,j)}
      line('#c77772',2,215,0,215,256);
      text('Классная работа',13,42,22);
      text('6 · 4 = 24',22,80,24);text('7 · 3 = 21',23,119,24);
      text('8 · 4 =',24,160,24);flower(182,196,18);
      worn()
    });
    tile(5,()=>{
      rect(paper,0,0,256,256);
      text('ВОДА',16,74,62,ink,'bold','sans-serif');line(ink,5,14,96,242,96);
      text('по кружке',12,151,39);text('на человека',23,208,39);worn()
    });
    tile(6,()=>{
      rect('#eadbb0',0,0,256,256);
      text('Барсик',38,224,46);flower(209,166,15);
      line(ink,5,57,84,57,25,96,47,137,46,173,19,174,83,149,109,83,110,57,84);
      for(const x of [91,136])oval(ink,x,71,6,9);
      line(rust,6,107,81,113,86,121,80);
      line(ink,4,81,86,32,80);line(ink,4,81,92,33,97);
      line(ink,4,138,86,187,82);line(ink,4,138,92,189,101);
      line(ink,5,93,110,75,150,74,171,149,172,148,146,138,111);
      line(ink,5,149,146,167,134,185,143,200,130,206,100);
      worn()
    });
    tile(7,()=>{
      rect('#d6c9a2',0,0,256,256);
      text('ТЕТРАДЬ',12,65,46,ink,'bold','serif');text('по математике',14,118,28);line(ink,2,19,131,232,131);text('Аня М.   3 «Б»',29,179,26);flower(179,209,15);worn()
    })
  }
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=2;
  let pos=[],uv=[],vc=[],idx=[];
  const col=new T.Color();
  function face(p,c,tile=0,shade=1,flip=false){
    const first=pos.length/3;
    col.set(c);
    const r=Math.sqrt(col.r*shade)*.5,g=Math.sqrt(col.g*shade)*.5,b=Math.sqrt(col.b*shade)*.5;
    let s=16,t=16,w=0,ht=0;
    if(Array.isArray(tile)){
      const [u,v,du,dv]=tile,k=244/256;
      s=6+u*k;t=6+v*k;w=du*k;ht=dv*k
    }else if(tile){
      s=(tile%4)*256+8;t=Math.floor(tile/4)*256+8;w=ht=240
    }
    if(flip){s+=w;w=-w}
    p.forEach(([x,y,h],i)=>{
      pos.push(x,h,-y);
      vc.push(r,g,b,1);
      uv.push((s+(i===1||i===2?w:0))/1024,1-(t+(i<2?ht:0))/512)
    });
    for(let j=2;j<p.length;j++)idx.push(first,first+j-1,first+j)
  }
  function box(x,y,z,a,b,h,c,rot=0,top=0){
    // z is the base. The bottom face lies against the supporting surface.
    let lo=[[-a,-b],[a,-b],[a,b],[-a,b]].map(([u,v])=>[x+(u*cos(rot)-v*sin(rot))/2,y+(v*cos(rot)+u*sin(rot))/2,z]);
    let hi=lo.map(([u,v])=>[u,v,z+h]);
    if(top!==null)face(hi,top?'#fff':c,top);
    for(let i=0;i<4;i++){let j=(i+1)%4;face([lo[i],lo[j],hi[j],hi[i]],c,0,[.69,.8,.74,.58][i])}
  }
  // Axes: plan floor, north-facing wall, east-facing wall, west-facing wall.
  function print(t,x,y,h,a,b,axis=0,angle=0,c='#fff',flip=false){
    face([[-a,-b],[a,-b],[a,b],[-a,b]].map(([u,v])=>{
      let j=(u*cos(angle)-v*sin(angle))/2,k=(v*cos(angle)+u*sin(angle))/2;
      return axis===0?[x+j,y+k,h]:axis===1?[x-j,y,h+k]:[x,y+(axis===2?j:-j),h+k]
    }),c,t,1,flip)
  }
  function fill(x,y,z,r,c){
    face(Array.from({length:12},(_,i)=>[x+r*cos(i*pi/6),y+r*sin(i*pi/6),z]),c)
  }
  function bake(zone,center){
    const geo=new T.BufferGeometry();
    for(const [key,data,n]of[['position',pos,3],['vc',vc,4],['uv',uv,2]])geo.setAttribute(key,new T.Float32BufferAttribute(data,n));
    geo.setIndex(idx);geo.computeVertexNormals();
    if(school)geo.rotateY(-2.55*pi/180).translate(-126.7,.45,138.4);
    else geo.translate(0,7,0);
    geo.computeBoundingSphere();
    const sh=E.newSH(),p=center||geo.boundingSphere.center;
    w.light(sh,p.x,p.y,p.z,1);
    const mat=w.mat('paperwork','dyn',{sh});
    mat.map=map;mat.roughness=1;mat.alphaTest=.36;
    const mesh=new T.Mesh(geo,mat);mesh.name='lived-in';mesh.receiveShadow=true;
    mesh.matrixAutoUpdate=false;
    w.zones[zone].add(mesh);
    pos=[];uv=[];vc=[];idx=[];
    return mesh
  }

  const brass='#b09562',leather='#673932',coal='#2c2725',cream='#d5c7aa';
  function pencil(x,y,h,angle,c){
    box(x,y,h,.012,.155,.011,c,angle);
    box(x-.068*sin(angle),y+.068*cos(angle),h,.013,.014,.012,brass,angle)
  }
  function notes(x,y,h,angle,tile){
    box(x,y,h,.166,.202,.013,cream,angle);
    print(tile,x,y,h+.014,.169,.206,0,angle)
  }
  function bootprints(x,y,angle,n){
    for(let j=0;j<n;j++){
      const off=j%2?.088:-.088;
      print(1,x+off*cos(angle)-j*.44*sin(angle),y+off*sin(angle)+j*.44*cos(angle),.005,.177,.29,0,angle-off*1.65,['#af9175','#bea48b','#d6cbbb','#f4e3c1'][j],j%2===0)
    }
  }
  if(!school){
    // Someone left the list by the boarded exit.
    print(3,5.466,5.959,1.33,.24,.308,1,.086);
    box(5.467,5.963,1.458,.09,.004,.036,'#af996a');
    // A pair of spines still on the shelf, several pulled volumes on the floor.
    for(const [x,z,n]of[[3.756,.79,5],[4.45,1.165,4],[4.097,.413,7]]){
      let off=x;
      for(let j=0;j<n;j++){
        const dx=.022+.021*rand(),h=.18+.1*rand(),y=6.15+.038*rand();
        box(off+dx*.5,y,z,dx,.18,h,['#6c3c2d','#765a46','#324044','#4e2423','#304b42'][j%5]);
        // Foil bands and lettering share a single quad on each spine.
        face([[off,y+.091,z],[off,y+.091,z+h],[off+dx,y+.091,z+h],[off+dx,y+.091,z]],j%2?'#7a6241':'#594534',binding);
        off+=dx+.003
      }
    }
    for(const [x,y,a,c]of[[4.5,6.57,.4,'#334345'],[4.34,6.74,-.37,'#633029'],[4.54,6.81,.2,'#594534']]){
      const z=x>4.51?.048:.007;
      box(x,y,z,.174,.24,.006,c,a);box(x,y,z+.006,.16,.23,.026,cream,a);box(x,y,z+.032,.174,.24,.006,c,a)
    }
    // A worn travelling case on the sofa with an old luggage tag.
    const stem='#4b3025',ox=6.907,oy=8.04;
    box(ox,oy,.417,.4,.595,.145,leather);
    box(ox,oy,.562,.403,.598,.009,coal);
    box(ox,oy,.571,.405,.6,.047,'#744033',0,lid);
    for(const d of [-1,1]){
      box(ox,oy+.209*d,.618,.412,.04,.006,stem);
      box(ox-.201,oy+.209*d,.421,.016,.04,.2,stem);
      box(ox-.21,oy+.209*d,.525,.016,.051,.062,brass);
      box(ox-.22,oy+.081*d,.527,.054,.017,.02,stem);
      box(ox-.248,oy+.081*d,.527,.013,.021,.024,brass)
    }
    box(ox-.25,oy,.526,.018,.16,.025,stem);
    print(6,ox-.02,oy,.626,.137,.082,0,-1.46);
    // The medic was here recently.
    fill(5.30,8,.432,.034,'#593626');
    print(7,5.152,8.13,.394,.111,.10,0,.47);
    box(5.23,8.29,.392,.102,.051,.004,'#b4af9b',.04);
    for(let i=0;i<4;i++)for(let j=0;j<2;j++){
      const x=5.194+i*.024,y=8.279+j*.022;
      if(i===0||j===1&&i===2)fill(x,y,.397,.008,'#44352e');
      else box(x,y,.396,.014,.012,.004,cream,.12)
    }
    bootprints(4.19,8.4,-2.59,4);
    // A little dust, fresh beside the opening, thick at the skirting.
    for(const [x,y,a] of [[5.13,6.45,.3],[6.66,6.76,-.21],[3.73,6.77,-.67],[2.34,8.22,1.27]])
      print(2,x,y,.006,.87,.46,0,a);
    bake('A',new T.Vector3(5.18,8.15,-7.96));

    // The drawings are already on the refrigerator. Keep them visible.
    print(4,7.245,3.30,1.582,.137,.149,3,.08);
    for(const [y,z,c] of [[3.3,1.65,'#36725f'],[3.49,1.48,'#944131'],[3.43,.988,'#bea75c'],[3.4,.67,'#487094']])
      box(7.24,y,z,.018,.036,.028,c);
    // Growth marks in the kitchen doorway, a child's last pair of shoes.
    print(5,3.077,4.824,1.18,.266,.405,2,-.037);
    for(const [x,y,a]of [[3.219,4.831,.31],[3.18,4.989,-.4]]){
      // Narrow the toe and slope it down to the sole.
      const rim=[[-.029,.08],[-.037,-.055],[-.022,-.083],[.019,-.083],[.036,-.055],[.029,.08]];
      const ring=(z,scale)=>rim.map(([u,v])=>[x+scale*(u*cos(a)-v*sin(a)),y+scale*(v*cos(a)+u*sin(a)),z]);
      const sole=ring(.005,1),edge=ring(.021,1),upper=ring(.063,.92);
      upper[2][2]=upper[3][2]=.046;
      for(let j=0;j<6;j++){
        const k=(j+1)%6;
        face([sole[j],sole[k],edge[k],edge[j]],'#60554a');
        face([edge[j],edge[k],upper[k],upper[j]],'#662b20')
      }
      face(upper,'#713323');
      print(0,x-.048*sin(a),y+.048*cos(a),.065,.042,.042,0,a,coal);
      for(let i=0;i<3;i++){
        const d=.036-i*.014;print(0,x+sin(a)*d,y-cos(a)*d,.066,.049,.006,0,a,'#a3957e')
      }
    }
    // Four different levels of cold tea and the spill next to the empty chair.
    for(const [x,y,h]of[[4.47,2.45,.036],[5.29,2.43,.057],[4.49,2.67,.025],[5.31,2.65,.044]])fill(x,y,.762+h,.033,'#653923');
    // The linen is 3 mm above the crockery's nominal base.
    print(7,5.51,2.57,.768,.156,.115,0,-.46,'#4e443c');
    print(ticket,5.181,2.84,.769,.179,.138,0,2.96,'#594d40');
    for(const [x,y,a] of [[5.63,2.5,.84],[5.5,2.54,1.33],[5.37,2.57,1.18],[5.22,2.528,1.57]])
      print(paw,x,y,.769,.046,.049,0,a,'#45392f');
    for(const [x,y,a] of [[5.79,.443,1.68],[5.67,.389,1.7],[5.484,.423,1.46],[5.36,.39,1.52]])
      print(paw,x,y,.854,.051,.054,0,a,'#65513e');
    print(7,5.83,2.29,.005,.28,.21,0,.2,'#5b422c');
    bootprints(6.525,4.93,2.55,3);
    // Nobody came back to water the seedling on the kitchen sill.
    box(5.93,.39,.852,.22,.129,.105,'#965239');
    box(5.93,.39,.95,.237,.148,.022,'#ad6647');
    box(5.93,.39,.972,.205,.119,.002,'#40291d');
    for(let i=0;i<17;i++){
      const x=5.93+(rand()-.5)*.17,y=.39+(rand()-.5)*.08,h=.075+rand()*.142;
      const dx=(rand()-.5)*.16,dy=(rand()-.5)*.12;
      const a=[x,y,.974],b=[x+.02,y-.004,.98],tip=[x+dx,y+dy,.974+h];
      face([a,b,tip],'#766a32');face([b,a,tip],'#655d32');
      const leaf=[[tip[0]-.014,tip[1],tip[2]-.006],tip,[tip[0]+dx*.57,tip[1]-.04,tip[2]-.06]];
      face(leaf,'#876637');face(leaf.reverse(),'#876637')
    }
    bake('B',new T.Vector3(5.35,8.18,-3.19));
    return
  }
  // The canteen also served as a distribution point.
  print(5,-8.69,10.058,.422,.55,.41,1,.026);
  // Five groups of five and one more serving, in the same hand as the notice.
  print(ration,-8.18,10.058,.493,.362,.147,1,-.059);
  for(let j=0;j<4;j++)print(paw,-8.52+j*.146,9.89+(j%2)*.056,.904,.051,.054,0,-1.44+j*.054);
  for(const [x,count] of [[-6.05,2],[-5.62,5],[-10.52,3]]){
    for(let j=0;j<count;j++)box(x,9.841,.902+j*.019,.309,.232,.019,j%2?'#745d43':'#928469',.08*rand(),j===count-1?0:null)
  }
  bootprints(-13.48,12.4,1.85,4);
  const canteen=bake('R');
  // Preserve the children's message in the middle and complete the lesson on the left.
  print(3,-47.923,-19.247,1.489,.673,.808,1,-.011);
  print(drawing,-50.51,-19.247,1.49,.689,.608,1,-.017);
  pencil(-47.98,-14.464,.741,-.19,'#cc9232');
  print(2,-48.15,-14.48,.742,.164,.123,0,2.98);
  notes(-47.4,-12.953,.741,3.23,7);
  fill(-47.38,-17.58,.792,.035,'#734021');
  print(6,-48.07,-17.55,.765,.197,.24,0,2.92);
  for(const [x,y] of [[-48.28,-17.59],[-48.13,-17.617],[-47.99,-17.634]])
    print(paw,x,y,.77,.043,.05,0,-1.3,'#aa8a6c');
  // A folded plane, made from a page of the exercise book.
  for(const [x,y,z] of [[-47.43,-15.98,.744],[-50.36,-12.93,.744],[-48.86,-15.22,.005]]){
    const tip=[x+.106,y-.076,z+.017],mid=[x-.039,y+.067,z],top=[x-.039,y+.067,z+.042];
    face([tip,mid,top],cream);face([tip,top,mid],cream);
    for(const sign of [-1,1]){
      const wing=[x-.041+sign*.084,y+.063+sign*.071,z+.043];
      face([tip,top,wing],paper);face([tip,wing,top],paper)
    }
  }
  const classroom=bake('R');

  // A draught catches a loose page from the desk beside the open window.
  // No physical collision, sound events or changes to enemy perception.
  print(4,-48.15,-14.48,.746,.189,.227,0,2.98);
  const page=bake('R'),start=page.geometry.boundingSphere.center.clone();
  page.geometry.translate(-start.x,-start.y,-start.z);
  page.position.copy(start);page.matrixAutoUpdate=true;
  page.material.side=T.DoubleSide;
  const {P,G}=E;
  const counter=canteen.geometry.boundingSphere.center;
  const near=(p,r)=>(P.x-p.x)**2+(P.z-p.z)**2<r*r;
  let elapsed=0,timer=0;
  return dt=>{
    if((timer-=dt)<=0){
      timer=.22;
      classroom.visible=page.visible=near(start,16);
      canteen.visible=near(counter,22)
    }
    if(elapsed>=1)return;
    if(elapsed===0){
      if(G.cp!==4&&G.cp!==5)return;
      if(!near(start,2.4)||P.lock)return;
      E.snd.play('paper',.28,{pos:start,far:4,rate:1.11})
    }
    const t=elapsed=Math.min(1,elapsed+dt/1.93),lift=sin(pi*t);
    page.position.set(start.x-1.14*t-.09*lift*sin(4*pi*t),
      start.y-.74*t+.61*lift+.083*lift*sin(5*pi*t),
      start.z+.54*t+.33*lift*cos(3*pi*t));
    page.rotation.set(.55*lift*sin(5*pi*t),-1.1*t,.76*lift*cos(4*pi*t))
  }
}
