// One atlas shared by the porch, clothesline and playground. The notices are
// fictional local drawings. Everything is built once, after the zones load.
function weatheredPaper(T){
  const c=document.createElement('canvas');c.width=512;c.height=256;
  const p=c.getContext('2d');
  let seed=71;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  function rect(fill,x,y,w,h){p.fillStyle=fill;p.fillRect(x,y,w,h)}
  function oval(fill,x,y,w,h){
    p.fillStyle=fill;p.beginPath();p.ellipse(x,y,w,h,0,0,Math.PI*2);p.fill();
  }
  function type(text,y,h,col='#34362e'){
    p.font='bold '+h+'px sans-serif';p.textAlign='center';p.fillStyle=col;p.fillText(text,96,y,165);
  }
  rect('#f3efde',0,0,512,256);
  for(let i=0;i<2;i++){
    p.save();p.translate(i*192,0);
    rect(i?'#dfc697':'#eae5cb',0,0,192,256);
    rect(i?'#2e4d49':'#84362e',9,11,174,29);
    type(i?'ПОМОГИТЕ НАЙТИ':'РАЗЫСКИВАЕТСЯ',32,18,'#ffffee');
    const photo=p.createLinearGradient(50,54,123,123);
    photo.addColorStop(0,'#696b62');photo.addColorStop(1,'#cabda0');
    rect('#b6a485',48,45,96,113);rect(photo,52,49,88,105);
    const ink=i?'#564b39':'#373d3a';
    oval(ink,96,142,40,17);rect('#bc9977',85,102,22,32);
    if(i)for(const x of [66,126])oval(ink,x,106,9,25);
    const light=p.createRadialGradient(105,85,8,99,93,31);
    light.addColorStop(0,'#f4dec1');light.addColorStop(.72,'#cdaa85');light.addColorStop(1,'#896850');
    oval(ink,96,91,30,i?38:33);oval(light,96,94,23,29);
    oval(ink,94,70,24,11);oval(ink,75,84,5,13);
    for(const x of [87,105]){oval(ink,x,92,3,1.75);rect(ink,x-5,86,9,1.5)}
    rect('#916852',90,110,13,2);rect('#b99978',94,93,3,11);
    if(!i){oval('#553e31a0',96,118,14,5);rect('#674633',87,105,19,3)}
    else for(const x of [68,122]){oval('#bc6264',x,94,6,3);oval('#c07772',x+5,94,4,4)}
    rect('#c7be9c50',54,51,2,99);rect('#c7be9c50',55,51,81,2);
    type(i?'АНЯ, 10 ЛЕТ':'ИЛЬЯ, 27 ЛЕТ',182,17);
    type(i?'ЖДЁМ У ШКОЛЫ':'СВЕДЕНИЯ ОСТАВЬТЕ',203,12);
    type(i?'МАМА':'В МЕДПУНКТЕ',220,13);
    for(let j=0;j<9;j++)rect('#5b503fa0',18+j*19,229,1,random()*17+8);
    for(const x of [15,146])rect('#ab966bb0',x,3,32,13);
    p.restore();
  }
  // The reply at the playground links the two notices to the baggage tags.
  rect('#f6dfaa',385,0,127,100);
  p.save();p.translate(448,50);p.rotate(-.067);
  for(let i=-36;i<45;i+=20)rect('#7493a675',-62,i+11,124,1);
  p.fillStyle='#244057';p.font='italic bold 17px serif';p.textAlign='center';
  p.fillText('Мам, я еду',1,-25);p.fillText('рейсом 22',1,-5);
  p.fillText('Аня',22,23);
  p.strokeStyle='#a54352';p.lineWidth=2;
  for(let i=0;i<5;i++){
    const a=i*Math.PI*.4;
    p.beginPath();p.arc(-30+10*Math.cos(a),16+10*Math.sin(a),6,0,2*Math.PI);p.stroke();
  }
  oval('#c18026',-30,16,4,4);p.restore();
  rect('#9777437c',416,0,60,9);
  for(let i=0;i<5600;i++){
    const x=random()*512,y=random()*256;
    rect(random()>.63?'#fffbe439':'#44322632',x,y,random()*2,1+random()*3);
  }
  for(let i=0;i<130;i++)oval('#5f3a2338',390+random()*118,107+random()*149,random()*6,random()*3);
  // Faded embroidery on the stroller hood, cut from the fabric strip.
  rect('#c4af8d',455,104,55,89);
  for(let i=0;i<8;i++){
    rect('#26586869',455,105+11*i,55,4);
    if(i<5)rect('#26586872',455+11*i,104,4,89);
  }
  for(let i=0;i<88;i++)rect('#ffeaac25',455,104+i,55,i%2);
  rect('#d6bb8f',455,181,55,3);
  rect('#92382e',457,199,52,51);
  for(let i=0;i<5;i++){
    const a=i*Math.PI*.4;
    oval('#f2d6ad',482+10*Math.cos(a),224+10*Math.sin(a),6.5,6.5);
  }
  oval('#dfa43b',482,224,5,5);
  for(let i=0;i<28;i++)rect('#efd9b650',458+random()*48,205+random()*40,1,2);
  // Creases and slowly darkening paper edges.
  for(let i=0;i<2;i++){
    const left=i*192;
    const fade=p.createLinearGradient(left,0,left+192,0);
    for(const [x,v] of [[0,.36],[.06,0],[.51,.04],[.524,.23],[.554,0],[.95,0],[1,.35]])fade.addColorStop(x,'rgba(74,45,19,'+v+')');
    rect(fade,left,0,192,256);
    for(let j=0;j<7;j++)rect('#58402c22',left+random()*184,190+random()*30,2+random()*3,57);
  }
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;return tex;
}

// Tint only the rest colours. The existing linen simulation updates positions
// and normals independently, so the pattern stays attached to every fold.
function markLinen(scene){
  let sheet=0;
  for(const group of scene.children){
    if(group.children[0]?.material?.name!=='linen')continue;
    for(const mesh of group.children){
      const {vc,uv}=mesh.geometry?.attributes||{};
      if(mesh.material?.name!=='linen'||!uv||!vc||vc.itemSize!==4||!vc.normalized)continue;
      const kind=sheet++%6,uMax=uv.getX(uv.count-1),vMax=uv.getY(uv.count-1);
      for(let i=0;i<vc.count;i++){
        const u=uv.getX(i)/uMax,v=uv.getY(i)/vMax,x=Math.round(u*30),y=Math.round(v*22);
        const plaid=kind===2?Number(x%6===2)+Number(y%6===1):0;
        const band=kind===1?y===2||y===20:kind===3?x===2||x===28:kind===4?y===18||y===20:false;
        const hem=(x===0||x===30||y===22)?.88:1;
        const stain=Math.max(0,v-.75)*(.29+.22*Math.sin(x*.61+sheet)+.21*Math.sin(x*1.89));
        const f=hem*(1-stain),offset=i*4;
        const ink=kind===1||kind===3;
        vc.array[offset]*=f*(band?(ink?.56:.91):1-.09*plaid);
        vc.array[offset+1]*=f*(band?(ink?.69:.54):1-.22*plaid);
        vc.array[offset+2]*=f*(band?(ink?.78:.56):1-.21*plaid);
      }
    }
  }
}

// Alpha in vc is free for these opaque meshes. 1 marks the intact swing,
// 0.5 the loose cable. Positions are in world space, like the zone shells.
const motion=`
  if(vc.a>.9){
    float angle=.078*sin(uTime*2.18+.4)+.017*sin(uTime*2.81);
    vec2 pivot=vec2(2.12,100.3);
    transformed.yz=mat2(cos(angle),sin(angle),-sin(angle),cos(angle))*(transformed.yz-pivot)+pivot;
  }else if(vc.a>.4){
    float sag=clamp((position.z-8.75)*(16.95-position.z)*.0595,0.,1.);
    float touch=1.-smoothstep(.1,1.45,distance(position.xz,cameraPosition.xz));
    transformed.x+=sag*(touch*.22+.028*sin(uTime*1.74+position.z));
    transformed.y+=sag*(touch*.12+.018*sin(uTime*2.42));
  }`;

export function dressYards(E){
  const {THREE:T,world,CN}=E;
  if(CN>2||!world.zones.Y||world.zones.Y.getObjectByName('YardPorch'))return;
  const atlas=weatheredPaper(T),v=(...n)=>new T.Vector3(...n),up=v(0,1,0);
  markLinen(E.scene);
  const cube=new T.BoxGeometry(),ball=new T.SphereGeometry(1,8,5),small=new T.SphereGeometry(1,6,4);
  const tube=new T.CylinderGeometry(1,1,1,6,1,true),wire=new T.CylinderGeometry(1,1,1,4,1,true),paper=new T.PlaneGeometry();
  const wheel=new T.TorusGeometry(.118,.021,4,12);
  const frame=new T.Matrix4(),local=new T.Matrix4(),normal=new T.Matrix3();
  const quat=new T.Quaternion(),point=v(),axis=v(),col=new T.Color();
  const p=[],n=[],uv=[],vc=[],ix=[];
  function place(x,y,z,yaw=0){
    frame.makeRotationY(yaw);frame.setPosition(x,y,z);
  }
  function part(geo,pos,size,color,rotation=[0,0,0],flag=0,page=-1){
    if(geo===ball&&size[0]<.09)geo=small;
    const vert=geo.attributes.position,norm=geo.attributes.normal,st=geo.attributes.uv,base=p.length/3;
    const q=rotation.isQuaternion?rotation:quat.setFromEuler(new T.Euler(...rotation));
    local.compose(v(...pos),q,v(...size)).premultiply(frame);normal.getNormalMatrix(local);
    col.set(color);
    for(let i=0;i<vert.count;i++){
      point.fromBufferAttribute(vert,i).applyMatrix4(local);
      axis.fromBufferAttribute(norm,i).applyNormalMatrix(normal);
      p.push(point.x,point.y,point.z);n.push(axis.x,axis.y,axis.z,0);
      const u=st.getX(i),t=st.getY(i);
      if(page===2)uv.push((390+u*116)/512,.636+.34*t);
      else if(page===3)uv.push((460+u*44)/512,(10+44*t)/256);
      else if(page===4)uv.push((458+u*49)/512,(67+81*t)/256);
      else if(page<0)uv.push((390+u*59)/512,.02+.54*t);
      else uv.push((page*192+5+u*182)/512,.02+.96*t);
      const gain=(point.z<4?87:123)*(1+.08*axis.y);
      vc.push(Math.round(gain*Math.sqrt(col.r)),Math.round(gain*Math.sqrt(col.g)),Math.round(gain*Math.sqrt(col.b)),flag);
    }
    for(const i of geo.index.array)ix.push(base+i);
  }
  function rod(a,b,r,col,flag=0){
    const d=v(...b).sub(v(...a)),h=d.length();
    part(r<=.018?wire:tube,a.map((x,i)=>(x+b[i])*.5),[r,h,r],col,quat.setFromUnitVectors(up,d.normalize()),flag);
  }
  function flush(id,name){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(p,3));
    const packed=new T.InterleavedBuffer(Int8Array.from(n,x=>Math.round(x*127)),4);
    g.setAttribute('normal',new T.InterleavedBufferAttribute(packed,3,0,true));
    g.setAttribute('uv',new T.BufferAttribute(Uint16Array.from(uv,x=>Math.round(x*65535)),2,true));
    g.setAttribute('vc',new T.Uint8BufferAttribute(vc,4,true));g.setIndex(ix.slice());
    g.computeBoundingSphere();g.boundingSphere.radius+=.36;
    const m=world.mat('yardProps','dyn',{sh:world.zoneSH(id),env:world.env[id],occ:.15,key:'yard',vBody:motion});
    m.map=atlas;m.side=T.DoubleSide;
    const mesh=new T.Mesh(g,m);mesh.name=name;mesh.matrixAutoUpdate=false;
    world.zones[id].add(mesh);
    p.length=n.length=uv.length=vc.length=ix.length=0;
  }
  // Stroller tucked against the end of the mailboxes. Keep the door clear.
  const iron=0x574839,rim=0xc4b690,rubber=0x292726,cloth=0x9e433a;
  place(-1.45,.01,1.02,.26);
  for(const x of [-.28,.28]){
    for(const z of [-.35,.35]){
      part(wheel,[x,.14,z],[1,1,1],rubber,[0,Math.PI/2,0]);
      rod([x,.14,z],[x,.49,-z],.017,rim);
      for(let i=0;i<3;i++){
        const y1=.11*Math.cos(i*Math.PI/3),z1=.11*Math.sin(i*Math.PI/3);
        rod([x,.14-y1,z-z1],[x,.14+y1,z+z1],.006,iron);
      }
    }
    rod([x,.36,.12],[x,.96,.61],.015,rim);
    rod([x,.73,-.47],[x,.73,.46],.018,rim);
    rod([x,.74,-.04],[x,1.04,-.27],.012,rim);
  }
  rod([-.3,.96,.61],[.3,.96,.61],.026,rubber);
  for(const z of [-.35,.35])rod([-.31,.14,z],[.31,.14,z],.018,iron);
  part(cube,[0,.55,0],[.54,.21,.9],cloth);
  part(cube,[0,.66,0],[.52,.025,.87],0x43322b);
  for(const x of [-.256,.256])part(cube,[x,.685,0],[.03,.088,.92],cloth);
  for(const z of [-.44,.44])part(cube,[0,.685,z],[.54,.088,.03],cloth);
  // Faded folding hood, cream piping, rumpled lining.
  part(ball,[0,.76,-.35],[.284,.29,.23],0x76382f);
  part(cube,[0,.937,-.18],[.55,.04,.38],cloth,[.6,0,0]);
  part(paper,[0,.956,-.166],[.147,.147,1],0xffffff,[.6-Math.PI/2,0,.07],0,3);
  rod([-.28,.835,-.022],[.28,.835,-.022],.013,rim);
  part(ball,[.014,.654,.13],[.245,.095,.25],0xc4b491,[.12,.08,-.12]);
  // The checked blanket folds over the front rail. No additional cloth simulation.
  const plaid=new T.PlaneGeometry(1,1,5,4);
  for(let i=0;i<plaid.attributes.position.count;i++){
    const u=i%6/5,row=Math.floor(i/6),ripple=Math.sin(u*11+row*.4);
    const [y,z]=[[.711,.331],[.745,.421],[.744,.465],[.652,.475],[.512,.495]][row];
    plaid.attributes.position.setXYZ(i,-.222+.267*u,y+ripple*(row===4?.023:.006),z+ripple*.012);
  }
  plaid.computeVertexNormals();
  part(plaid,[0,0,0],[1,1,1],0xe9dbcb,undefined,0,4);
  // Stuffed bear on the edge of the step.
  place(-.66,.011,2.35,-.26);
  const fur=0xbe884e;
  part(ball,[0,.13,0],[.11,.137,.08],fur);
  part(ball,[0,.122,.052],[.073,.083,.034],0xe0be83);
  part(ball,[0,.29,0],[.123,.111,.094],fur);
  for(const s of [-1,1]){
    part(ball,[s*.095,.363+s*.011,-.016],[.05,s<0?.035:.05,.034],s<0?0x865439:fur);
    part(ball,[s*.13,.137,0],[.04,.093,.042],fur,[0,0,s*.56]);
    part(ball,[s*.083,.049,.08],[.061,.049,.09],fur);
    rod([-.065,.302+s*.012,.088],[-.039,.302-s*.012,.088],.0035,rubber);
  }
  part(ball,[.051,.302,.087],[.012,.012,.011],rubber);
  part(ball,[0,.26,.092],[.061,.04,.031],0xeed1a0);
  part(ball,[0,.275,.123],[.019,.014,.012],rubber);
  part(ball,[0,.205,0],[.103,.033,.082],cloth);
  // A folded paper plane made from ruled notebook paper. Its keel rests on the step.
  place(-.35,.012,2.206,.46);
  for(const s of [-1,1]){
    const base=p.length/3;
    for(const pos of [[0,.025,-.16],[s*.115,.039,.134],[s*.016,.034,.089],[0,0,.11]]){
      point.set(...pos).applyMatrix4(frame);p.push(point.x,point.y,point.z);
    }
    for(const k of [127,118,111,62]){
      n.push(s*.12,.99,0,0);vc.push(k,k-6,k-19,0);
    }
    uv.push(.824,.73,.896,.76,.854,.848,.915,.69);
    if(s>0)ix.push(base,base+2,base+1,base,base+3,base+2);
    else ix.push(base,base+1,base+2,base,base+2,base+3);
  }
  place(0,0,0);
  part(paper,[1.526,1.21,.215],[.36,.48,1],0xffffff,[0,0,-.053],0,0);
  part(paper,[-1.43,1.265,.135],[.35,.467,1],0xffffff,[0,0,.08],0,1);
  flush('Y','YardPorch');

  // Feathered contact under the wheels and toy. This tiny mesh only covers
  // the step. No dynamic shadow caster or extra shadow map.
  function shade(x,z,w,d,amount){
    const base=p.length/3;
    p.push(x,.013,z);vc.push(0,0,0,amount);
    for(let i=0;i<10;i++){
      const a=i*Math.PI/5;
      p.push(x+w*Math.cos(a),.013,z+d*Math.sin(a));vc.push(0,0,0,0);
      ix.push(base,base+1+(i+1)%10,base+i+1);
    }
  }
  shade(-1.45,1.02,.54,.8,.62);shade(-.66,2.35,.25,.181,.78);
  shade(-.35,2.23,.106,.126,.45);
  for(const x of [-.28,.28])for(const z of [-.35,.35]){
    shade(-1.45+x*Math.cos(.26)+z*Math.sin(.26),1.02+z*Math.cos(.26)-x*Math.sin(.26),.095,.13,.8);
  }
  const floor=new T.BufferGeometry();
  floor.setAttribute('position',new T.Float32BufferAttribute(p,3));
  floor.setAttribute('color',new T.BufferAttribute(Uint8Array.from(vc,x=>Math.round(x*255)),4,true));floor.setIndex(ix.slice());
  const shadow=new T.Mesh(floor,new T.MeshBasicMaterial({transparent:true,vertexColors:true,depthWrite:false}));
  shadow.name='YardShade';
  shadow.matrixAutoUpdate=false;world.zones.Y.add(shadow);
  p.length=vc.length=ix.length=0;
  if(CN!==2)return;

  function line(t){return[-19.74-1.7*t,1.76-1.24*t*(1-t),8.75+8.2*t]}
  for(let i=0;i<16;i++)rod(line(i/16),line((i+1)/16),.008,rubber,128);
  for(const t of [.19,.21,.29,.67,.76]){
    const [x,y,z]=line(t);
    part(cube,[x,y-.02,z],[.025,.098,.025],rim,[.21,0,.06],128);
  }
  flush('Y','YardLine');
  place(-80.36,1.29,97.097,Math.PI-.044);
  part(paper,[0,0,0],[.35,.467,1],0xffffff,[0,0,.077],0,1);
  part(paper,[.265,-.14,.008],[.31,.237,1],0xffffff,[0,0,-.116],0,2);
  // Playground at the back of the paved area. One swing lost to rust.
  place(-85.25,0,100.3);
  const green=0x547c76,ochre=0xc59a4e;
  for(const x of [-1.43,1.43]){
    for(const z of [-.87,.87]){
      rod([x,-.33,z],[x,2.12,0],.05,green);
      rod([x,-.33,z],[x,.03,z*.853],.055,iron);
    }
    rod([x,.47,-.62],[x,.47,.62],.033,ochre);
  }
  rod([-1.58,2.12,0],[1.58,2.12,0],.065,ochre);
  for(const x of [-1.01,-.38,.38,1.01]){
    rod([x-.05,2.12,0],[x+.05,2.12,0],.074,iron);
    const end=x>0?.2:x<-.6?1.83:1.17;
    rod([x,2.12,0],[x,end,0],.015,iron,x>0?255:0);
    if(x<0)for(const s of [-1,1])rod([x,end,0],[x+s*.025,end-.065+s*.02,s*.034],.006,iron);
  }
  for(const z of [-.121,0,.121])part(cube,[.695,.218,z],[.724,.043,.112],cloth,undefined,255);
  for(const x of [1.01,.38])part(cube,[x,.183,0],[.044,.035,.352],iron,undefined,255);
  // Weathered red ribbon tied to the broken chain.
  part(cube,[-.38,1.22,0],[.067,.048,.051],0xb65849,[.2,.1,-.31]);
  for(const s of [-1,1]){
    const ribbon=new T.PlaneGeometry(1,1,1,4);
    for(let i=0;i<10;i++){
      const t=(i>>1)/4,e=(i%2-.5)*.042;
      ribbon.attributes.position.setXYZ(i,-.38+s*(.014+.075*Math.sin(t*2.45))+e,1.221-t*(.32+.055*s)+e*s,.011+Math.sin(t*6)*.025+e*(s-t));
    }
    ribbon.computeVertexNormals();
    part(ribbon,[0,0,0],[1,1,1],s<0?0xb54938:0xc46445);
  }
  flush('G','YardSwing');
}
