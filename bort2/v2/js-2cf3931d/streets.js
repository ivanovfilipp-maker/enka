// The same evacuation number survives on the manifest, the family's bags and a bus ticket.
// One unlit batch. No changes to the collision mesh, chapter state or AI.
export function dressStreets(E){
  const zone=E.world.zones.U;
  if(!zone||zone.getObjectByName('evacuation'))return;
  const T=E.THREE,canvas=document.createElement('canvas');
  canvas.width=canvas.height=256;
  const c=canvas.getContext('2d'),rect=(color,...a)=>{c.fillStyle=color;c.fillRect(...a)};
  // Upper half is fabric, lower half is the registration book and its tear-off tags.
  const grain=c.createImageData(256,256);
  let seed=41;
  for(let i=0;i<grain.data.length;i+=4){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const k=180+(seed>>>26)+(i&1024?9:0);
    grain.data[i]=grain.data[i+1]=grain.data[i+2]=k;grain.data[i+3]=255;
  }
  c.putImageData(grain,0,0);
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  for(let i=0;i<850;i++){
    const x=random()*256,y=random()*125;
    rect(i%3?'#40201054':'#fffce74c',x,y,random()*4,.5+random()*1.9);
    if(i%9===0)rect('#483d313d',x,y,1,Math.min(126-y,random()*23));
  }
  for(const edge of [1,125]){
    const fade=c.createLinearGradient(0,edge,0,edge===1?22:103);
    fade.addColorStop(0,'#432a15a0');fade.addColorStop(1,'#40261500');rect(fade,0,edge===1?0:103,256,23);
  }
  rect('#ddd1ac',0,128,132,128);
  rect('#763b29',6,135,121,19);c.font='bold 13px sans-serif';c.fillStyle='#fff2c9';c.fillText('ЭВАКУАЦИЯ',13,149);
  for(let i=0;i<11;i++)rect('#84725a',6,161+8*i,119,1);
  for(const x of [14,84,107])rect('#84725a',x,160,1,81);
  c.font='italic 9px serif';c.fillStyle='#35444a';
  for(const [i,name] of ['Сидоровы','Архипова А.','Иваненковы','Романова','Семёновы','Долины'].entries()){
    c.fillText(name,17,168+i*8);c.fillText(18+i,89,168+i*8);c.fillText(i===4?'—':'✓',112,168+i*8);
  }
  c.font='italic bold 10px serif';c.fillStyle='#943322';c.fillText('+ Аня',57,200);
  c.beginPath();c.ellipse(94,197,9,5,-.12,0,2*Math.PI);c.strokeStyle='#932a23';c.stroke();
  c.save();c.translate(78,223);c.rotate(-.16);c.strokeRect(-31,-8,62,16);
  c.font='bold 9px sans-serif';c.fillText('УБЫЛИ',-17,3);c.restore();
  rect('#c0a37a',136,130,120,88);rect('#903b26',136,130,120,16);
  c.font='bold 36px sans-serif';c.fillText('22',182,183);
  c.fillStyle='#44392c';c.font='bold 12px sans-serif';c.fillText('РЕЙС',144,177);c.fillText('СЕМЁНОВЫ',160,201);
  for(let i=0;i<14;i++)rect('#544939',138+i*9,208,4,1);
  for(let i=0;i<250;i++)rect('#49271245',random()*256,129+random()*126,random()*2,random()*4);
  // A drawing taped behind the satchel. Its pink flower echoes the route through the yard.
  rect('#f4dec0',136,222,65,34);
  const crayon=(color,...points)=>{
    c.strokeStyle=color;c.lineWidth=1.55;c.beginPath();
    for(const [x,y] of points)c.lineTo(136+x,222+y);
    c.stroke();
  };
  crayon('#788348',[2,28],[15,26],[32,28],[49,26],[61,28]);
  crayon('#6d8a44',[12,28],[12,16],[12,22],[7,20],[11,24],[16,21]);
  crayon('#35559b',[27,27],[28,13],[45,13],[45,26],[41,26],[40,20],[36,20],[36,27]);
  crayon('#a3513b',[24,14],[35,5],[47,14],[24,14]);
  crayon('#547cb0',[29,17],[33,17],[33,21],[29,21],[29,16]);
  for(let i=0;i<5;i++){
    const a=i*Math.PI*.4;
    c.fillStyle='#c24c78';c.beginPath();c.arc(148+4*Math.sin(a),236+4*Math.cos(a),2.75,0,Math.PI*2);c.fill();
  }
  c.fillStyle='#ecac36';c.fillRect(146,234,4,4);c.fillRect(188,228,5,5);
  for(let i=0;i<8;i++){
    const a=i*Math.PI*.25;
    crayon('#e59837',[54+4*Math.sin(a),9+4*Math.cos(a)],[54+7*Math.sin(a),9+7*Math.cos(a)]);
  }
  // The last strip of the fabric atlas fits one backlit room and a child's name tag.
  const amber=c.createRadialGradient(215,41,2,215,41,50);
  amber.addColorStop(0,'#ffdd9a');amber.addColorStop(.57,'#ca874f');amber.addColorStop(1,'#39252b');
  rect(amber,174,0,82,76);
  for(let i=0;i<17;i++)rect('#44243143',175+4.9*i,0,2,76);
  c.fillStyle='#352829';
  c.beginPath();c.ellipse(203,40,5.2,7,-.24,0,Math.PI*2);c.fill();
  c.beginPath();c.moveTo(200,42);c.lineTo(207,44);c.lineTo(208,48);
  c.quadraticCurveTo(215,51,213,58);c.lineTo(212,70);c.lineTo(189,70);
  c.lineTo(191,54);c.quadraticCurveTo(192,48,199,48);c.fill();
  for(let i=0;i<12;i++)rect('#241d2296',i<6?174+i*2.2:254-(i-6)*2.2,0,1.65,76);
  for(let i=0;i<200;i++)rect('#f9deb329',175+random()*80,random()*70,1,random()*3);
  rect('#30242ac9',174,66,82,10);
  rect('#e4cea1',175,79,81,46);rect('#863737',175,79,81,6);
  c.fillStyle='#463f39';c.font='bold 15px sans-serif';c.fillText('АНЯ',184,103);
  c.font='italic bold 13px serif';c.fillText('22',232,104);
  c.font='bold 9px sans-serif';c.fillText('ШКОЛА',185,118);
  // Sun-bleached pencil marks on the admission slip.
  for(let i=0;i<96;i++)rect('#fef8db41',176+random()*77,80+random()*43,random()*4,1);
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
  const P=[],C=[],U=[],I=[],M=new T.Matrix4(),v=new T.Vector3(),n=new T.Vector3(),col=new T.Color();
  const at=(x,y,z,yaw,build,rx=0,rz=0)=>{
    const prev=M.clone();
    M.multiply(new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,yaw,rz,'YXZ')).setPosition(x,y,z));
    build();M.copy(prev);
  };
  const fabric=[.01,.52,.648,.99],tag=[.54,.16,.99,.48],form=[.01,.02,.5,.49],child=[.692,.519,.987,.686];
  // Bake the sun-facing edges, contact shade and cool side light into vertex colours.
  let exposure=1;
  function face(color,a,b,d,e,uv=fabric){
    const i=P.length/3;
    n.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]).cross(v.set(e[0]-a[0],e[1]-a[1],e[2]-a[2])).transformDirection(M);
    const sun=Math.max(0,n.x*.77+n.y*.36+n.z*.54),sky=.54+.27*n.y;
    col.setHex(color).multiplyScalar(exposure);
    for(const [j,p] of [a,b,d,e].entries()){
      v.fromArray(p).applyMatrix4(M);P.push(v.x,v.y,v.z);
      U.push(uv[j===1||j===2?2:0],uv[j<2?1:3]);
      if(color===null)C.push(2.6,.68,.045);
      else C.push(col.r*(sky+sun*1.6),col.g*(sky+sun*.84),col.b*(sky*1.08+sun*.38));
    }
    I.push(i,i+1,i+2,i,i+2,i+3);
  }
  // Bevel the corners of luggage and folded metal in plan view.
  function box(color,x,y,z,w,h,d,r=0){
    const l=x-w/2,b=z-d/2,u=x+w/2,f=z+d/2,t=y+h/2,k=y-h/2;
    const ring=r?[[l+r,f],[u-r,f],[u,f-r],[u,b+r],[u-r,b],[l+r,b],[l,b+r],[l,f-r]]:[[l,f],[u,f],[u,b],[l,b]];
    const top=ring.map(([x,z])=>[x,t,z]),base=ring.map(([x,z])=>[x,k,z]);
    for(let i=0;i<ring.length;i++){
      const j=(i+1)%ring.length;
      face(color,base[i],base[j],top[j],top[i]);
    }
    for(const [a,q,g,h0] of r?[[0,1,4,5],[1,2,3,4],[5,6,7,0]]:[[0,1,2,3]]){
      const uv=q===1?fabric:[.14,.52,.19,.99];
      face(color,top[a],top[q],top[g],top[h0],uv);
      face(color,base[h0],base[g],base[q],base[a],uv);
    }
  }
  const sheet=(uv,x,y,z,w,d,color=0xb2a197)=>face(color,[x-w,y,z+d],[x+w,y,z+d],[x+w,y,z-d],[x-w,y,z-d],uv);
  const panel=(color,x,y,z,w,h,uv)=>face(color,[x-w,y-h,z],[x+w,y-h,z],[x+w,y+h,z],[x-w,y+h,z],uv);
  const label=(x,y,z,w,uv=tag)=>panel(0xd7c9b9,x,y,z,w,w*.69,uv);
  const leather=0x382822,brass=0xc19c68,trim=0x231d1b;
  function suitcase(color,w,h,d,ticket=tag){
    box(color,0,h/2,0,w,h,d,.03);
    box(trim,0,h/2,d*.16,w+.004,h+.004,.012);
    for(const s of [-1,1]){
      box(leather,s*w*.315,h/2,0,.041,h+.009,d+.009);
      panel(brass,s*w*.315,h*.66,d/2+.009,.022,.0175);
      panel(leather,s*w*.315,h*.66,d/2+.011,.0135,.0095);
      for(const side of [-1,1]){
        // Flat leather corner patches and studs. Only the outward faces are visible.
        panel(0x453527,s*(w*.5-.025),h*(.5+.44*side),d*.5+.002,.022,.019);
        panel(brass,s*(w*.5-.025),h*(.5+.44*side),d*.5+.005,.0045,.0045);
      }
      box(trim,s*.076,h+.026,0,.019,.052,.025);
      box(brass,s*.076,h+.008,0,.04,.015,.044);
      box(trim,s*(w/2-.047),-.012,0,.052,.033,d*.72);
    }
    box(leather,0,h+.048,0,.163,.022,.028);
    at(-.036,h*.52,d/2+.003,0,()=>label(0,0,0,.066,ticket),0,-.14);
  }
  // Raised boot of the first sedan. The hinge and latch follow the existing shell.
  at(-191.016,.497,70.687,-Math.PI/2-.01,()=>{
    at(0,.016,.32,0,()=>{
      box(0x412f25,0,0,0,1.30,.024,.63,.027);
      box(0x151113,0,.014,0,1.224,.018,.566,.024);
    },.067);
    at(0,0,0,0,()=>{
      box(0xc3b39a,0,.302,0,1.28,.608,.041,.014);
      box(0x53473a,0,.298,.022,1.235,.565,.016);
      panel(0x2c2723,0,.285,.034,.581,.2395);
      box(0x9c8c75,0,.582,.069,1.258,.052,.116);
      box(0x241f1d,0,.551,.104,.102,.053,.068);
      for(const s of [-1,1]){
        box(0x796a54,s*.566,.28,.04,.029,.47,.021);
        box(0x635848,s*.398,.286,.046,.027,.477,.024);
        at(s*.21,.289,.047,0,()=>box(0x645344,0,0,0,.028,.584,.022),0,-s*.71);
      }
    },-.115);
    for(const s of [-1,1]){
      at(s*.59,.22,.119,0,()=>box(0x2b2824,0,0,0,.027,.478,.027),-.62);
      box(0x302a22,s*.605,.045,.175,.04,.058,.20);
    }
    at(.2,.036,.264,-.057,()=>suitcase(0x764132,.55,.31,.197));
    at(-.317,.025,.42,.23,()=>suitcase(0x405558,.393,.225,.169,child));
    // A striped scarf has caught on the lip. Shape its folds once.
    const path=[[.31,.049],[.515,.039],[.643,.026],[.69,-.055],[.701,-.144],[.73,-.218],[.721,-.278]];
    const fold=(i,j)=>{
      const [z,y]=path[j],p=Math.sin(i*2.5+j*.25)*.014;
      return [-.335+i*.027-j*.008,y+p*(j<3?1:0)-(j===6?.016*Math.cos(i):0),z+(j>1?p:0)];
    };
    for(let j=0;j<path.length-1;j++)for(let i=0;i<7;i++){
      const color=i===1||i===5?0xbd966a:j===4?0x542326:0x903931;
      face(color,fold(i,j+1),fold(i+1,j+1),fold(i+1,j),fold(i,j));
    }
    // Only the damaged lens on this car blinks. The story car's alarm is separate.
    panel(null,.649,-.268,.6985,.0515,.054);
    for(let i=0;i<3;i++)panel(0x362423,.65,-.303+i*.036,.703,.0515,.0035);
  });
  at(-192.095,-.409,70.23,-1.25,()=>{
    box(0x211f20,0,-.003,0,.765,.012,.499,.05);
    at(0,.122,.23,0,()=>suitcase(0x836345,.732,.462,.231),-Math.PI/2);
    box(0x60452c,.013,.247,0,.708,.018,.42,.028);
    for(const s of [-1,1])box(leather,s*.231,.255,0,.042,.014,.424);
    sheet(tag,.033,.267,.06,.091,.065);
  });

  // A punctured spare was pulled out at the kerb. Flatten its contact patch.
  at(-165.932,-.411,76.057,-2.91,()=>sheet(fabric,0,0,0,.21,.095,0x242021));
  at(-165.932,-.419,76.057,-2.91,()=>{
    const point=(i,r,z)=>{
      const a=Math.PI*i/10;
      return [Math.cos(a)*r,Math.max(0,.224+Math.sin(a)*r),z];
    };
    const rings=[[0,-.081],[.175,-.084],[.27,-.094],[.306,-.068],[.306,.066],[.273,.104],[.17,.092],[.152,.071],[.128,.032],[.07,.063],[0,.063]];
    const paint=[0x221f1e,0x332d2b,0x211d1a,0x23201e,0x322d28,0x211f20,0x827361,0x3b302b,0x685543,0x554638];
    for(let i=0;i<20;i++){
      for(let j=0;j<rings.length-1;j++){
        const a=rings[j],b=rings[j+1];
        face(j===3&&i%2?0x151311:paint[j],point(i,...a),point(i+1,...a),point(i+1,...b),point(i,...b));
      }
      if(i%4===0){
        const [x,y]=point(i,.106,0);
        panel(0x16151a,x,y,.062,.0155,.0175);
      }
    }
  },-.51);

  // A clipboard and pen on the bare end of the checkpoint table, clear of the rifle.
  exposure=.45;
  at(-196.218,.461,78.852,1.32,()=>{
    box(0x47332a,0,.007,0,.305,.014,.434);
    sheet(form,0,.016,0,.133,.198);
    box(0x8b7a65,0,.02,-.203,.12,.014,.021);
    at(.093,.022,.113,-.26,()=>{
      box(0x302c27,0,0,0,.01,.01,.144);
      box(0xcdb784,0,0,.033,.011,.011,.008);
    });
  });
  at(-196.039,.465,78.53,.9,()=>sheet(tag,0,0,0,.085,.055));

  // A child's satchel on the left-hand seat. Keep the aisle and sightlines open.
  exposure=.082;
  at(-137.391,.552,73.739,1.09,()=>{
    box(0x231b18,0,.02,0,.298,.045,.158,.031);
    box(0xa36932,0,.179,0,.299,.326,.169,.038);
    box(0x573221,0,.319,0,.308,.046,.178,.035);
    box(0x784127,0,.13,.093,.242,.16,.078,.028);
    box(0xaa7348,0,.223,.104,.238,.045,.069,.025);
    for(const s of [-1,1]){
      box(0x402923,s*.082,.2,-.087,.038,.265,.052);
      box(0x442c22,s*.068,.35,0,.019,.069,.019);
      box(0x321e19,s*.08,.144,.134,.014,.093,.011);
    }
    box(0x5a3929,0,.382,0,.151,.016,.02);
    label(0,.129,.135,.068,child);
  });
  at(-137.58,.096,74.357,-.37,()=>sheet(tag,0,0,0,.092,.057));
  // A few crayons have rolled out onto the seat below the taped picture.
  at(-137.394,.555,73.405,-.35,()=>{
    for(const [x,z,a,paint] of [[.008,-.066,.14,0xc7536c],[-.036,-.022,.65,0xe4ad41],[.055,.058,-.91,0x5895b7]]){
      at(x,0,z,a,()=>{
        box(paint,0,0,0,.098,.012,.012);
        box(0xcbb78a,-.008,0,0,.047,.013,.013);
      });
    }
  });

  exposure=.12;
  at(-137.631,.844,73.717,-Math.PI/2-.045,()=>{
    face(0xc8bfa9,[-.153,-.087,0],[.153,-.087,.006],[.153,.087,0],[-.153,.087,0],[.534,.005,.782,.129]);
    for(const s of [-1,1])at(s*.126,.079,.003,0,()=>box(0xb59371,0,0,0,.025,.067,.003),0,-s*.49);
  },0,.07);

  // Fit two panes into the existing bounding sphere without extending the draw range.
  const geo=new T.BufferGeometry(),center=new T.Box3().setFromArray(P).getCenter(new T.Vector3());
  exposure=.86;
  at(-145.697,8.746,60.403,-.041,()=>{
    panel(0xece7e5,-.51,0,0,.482,.712,[.688,.718,.836,.99]);
    panel(0xece7e5,.51,0,0,.482,.712,[.841,.718,.992,.99]);
  });
  let radius2=0;
  for(let i=0;i<P.length;i+=3)radius2=Math.max(radius2,v.fromArray(P,i).distanceToSquared(center));
  geo.boundingSphere=new T.Sphere(center,Math.sqrt(radius2)+.001);
  geo.setAttribute('position',new T.Float32BufferAttribute(P,3));
  geo.setAttribute('uv',new T.BufferAttribute(Uint16Array.from(U,x=>Math.round(x*65535)),2,true));
  // Keep HDR values for the indicator via the material's existing RGB multiplier.
  const rgb=new Uint16Array(C.length/3*4);
  for(let i=0,j=0;i<C.length;i+=3,j+=4){
    for(let k=0;k<3;k++)rgb[j+k]=Math.round(C[i+k]*65535/3);
  }
  geo.setAttribute('color',new T.InterleavedBufferAttribute(new T.InterleavedBuffer(rgb,4),3,0,true));
  geo.setIndex(I);
  const material=new T.MeshBasicMaterial({vertexColors:true,map});
  material.color.setRGB(3,3,3);
  material.onBeforeCompile=s=>{
    s.uniforms.uTime=E.uni.uTime;
    s.vertexShader='uniform float uTime;\n'+s.vertexShader.replace('#include <color_vertex>',`#include <color_vertex>
      if(color.r>.667){
        float t=fract(uTime*.91);
        vColor*=.035+.965*smoothstep(.02,.09,t)*(1.-smoothstep(.30,.49,t));
      }`);
  };
  const mesh=new T.Mesh(geo,material);mesh.name='evacuation';mesh.matrixAutoUpdate=false;
  zone.add(mesh);
}

