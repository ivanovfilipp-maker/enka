// Soft shafts made from crossed, tapered ribbons. No depth texture, shadow
// sampling, extra scene render or per-frame raymarch. The opaque room clips them.
export function sunlight({THREE:T,world,uni,CN,q}){
  let pos=[],uv=[],rgb=[],live=[];
  const rays=[];
  const m=new T.ShaderMaterial({
    uniforms:{power:uni.uPow,time:uni.uTime},depthWrite:false,transparent:true,
    side:T.DoubleSide,blending:T.AdditiveBlending,
    vertexShader:`
      attribute vec3 tint;attribute float lamp;uniform float power,time;
      varying vec2 st;varying vec3 glow;
      void main(){
        st=uv;glow=tint;
        if(lamp>0.){
          float dip=smoothstep(.925,.999,sin(time*1.35+lamp))*smoothstep(.16,.86,cos(time*22.+lamp));
          glow*=power*(1.-.57*dip);
        }
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 st;varying vec3 glow;
      void main(){
        float w=max(0.,1.-st.x*st.x);
        float fade=smoothstep(0.,.095,st.y)*(1.-smoothstep(.1,1.,st.y));
        float eye=1.-smoothstep(.65,2.7,gl_FragCoord.w);
        gl_FragColor=vec4(glow*(eye*w*w*fade),1.);
      }`
  });
  m.forceSinglePass=true;
  const warm=[1,.85,.6],cool=[.79,.9,1],sunset=[1,.62,.32];
  function flush(zone){
    if(!pos.length)return;
    const g=new T.BufferGeometry();
    for(const [key,a,n] of [['position',pos,3],['uv',uv,2],['tint',rgb,3],['lamp',live,1]])g.setAttribute(key,new T.Float32BufferAttribute(a,n));
    const o=new T.Mesh(g,m);o.renderOrder=40;o.name='Scattered light '+zone;o.matrixAutoUpdate=false;
    world.zones[zone].add(o);pos=[];uv=[];rgb=[];live=[]
  }
  function ribbon(O,D,W,k,c,bulge=.16,lamp=0){
    for(const [u,v] of [[-1,0],[1,0],[1,1],[-1,0],[1,1],[-1,1]]){
      for(let i=0;i<3;i++)pos.push(O[i]+v*D[i]+u*(1.+bulge*v)*W[i]);
      uv.push(u,v);rgb.push(c[0]*k,c[1]*k,c[2]*k);live.push(lamp)
    }
  }
  const bands=q.fx?[[-.31,.66],[.04,1],[.33,.52]]:[[-.21,.98],[.18,.98]];
  const gaps=q.fx?[-.57,.16,.5]:[-.43,.32];
  function opening(O,D,W,height,k,c=warm){
    if(k<.03)rays.push({O,D,W,height});
    // Uneven gaps in the window frame or foliage.
    for(const [off,a] of bands){
      ribbon([O[0],O[1]+height*off,O[2]],D,W,k*a,c)
    }
    for(const off of gaps){
      ribbon([O[0]+W[0]*off,O[1],O[2]+W[2]*off],D,[0,height*.64,0],k*(q.fx?(off===.16?.72:.45):.70),c)
    }
  }
  if(CN===1){
    opening([5.38,8.52,-10.35],[-.86,-1.52,2.95],[.93,0,0],1.16,.0075,cool);flush('A');
    opening([5.36,8.48,-.37],[1.18,-1.51,-2.57],[1.12,0,0],1.18,.022);flush('B');
    for(const y of [4.22,7.03])opening([0,y,-.32],[.68,-1.28,-2.42],[.58,0,0],1.08,.012);
    flush('S')
  }
  if(CN===1||CN===2){
    for(const [x,z,w] of [[-10.7,17,1.3],[-12.6,16,.48],[-26,20,1.65],[-40,22,.96],[-50,35,1.76]]){
      opening([x,5.2,z],[3.65,-5.1,-5.5],[w,0,w*.34],1.65,.044)
    }
    flush('Y')
  }
  if(CN===2){
    for(const [x,z] of [[-61,69],[-84,102],[-86,101],[-99,97],[-102,104]])
      opening([x,5.55,z],[3.56,-5.8,-5.75],[1.12,0,.14],1.8,.046);
    flush('G');
    for(const z of [81.63,83.89,88.91])opening([-105.44,1.23,z],[-2.35,-1.46,-.7],[0,0,.74],1.25,.0028,cool);
    for(const x of [-110,-107])opening([x,1.2,80.48],[.82,-1.25,2.48],[.66,0,0],1,.0024);
    flush('P')
  }
  if(CN===3){
    const v=(x,y,z)=>[.99901*x+.04449*z,y,.04449*x-.99901*z];
    const point=(x,y,z)=>{const p=v(x,y,z);p[0]-=126.7;p[2]+=138.4;return p};
    function win(x,z,dx,dz,w=.83,y=2.08,k=.011,c=warm){
      const side=Math.abs(dx)>Math.abs(dz);
      opening(point(x,y,z),v(dx,.48-y,dz),v(side?0:w,0,side?w:0),1.33,k,c)
    }
    for(const x of [-14.2,-11,-8.2,-4.8,-1.55])win(x,21.21,-1.17,-3.1);
    for(const z of [14.3,16.55])win(-.38,z,-2.68,-1.3,.68,2.08,.006,cool);
    for(const x of [-27,-24,-21]){
      win(x,.56,1.27,3.05,.85,2.08,.013);win(x,16.42,.98,-3.28,.85,2.08,.008,cool)
    }
    for(const [u,phase] of [[-20.4,2],[-24,4],[-32,6],[-36,8]]){
      const o=point(u,3.34,8.4);
      ribbon(o,[0,-1.7,0],v(.7,0,0),.028,cool,1,phase);
      ribbon(o,[0,-1.7,0],v(0,0,.19),.027,cool,3,phase);
      for(const j of [-.045,.045])ribbon(point(u,3.34,8.4+j),v(0,0,.11),v(.6,0,0),1.25,cool,0,phase)
    }
    flush('R');
    for(const z of [-17.64,-14.14,-11.06])win(-46.5,z,-3.3,1.35);
    for(const z of [-18,-15.5,-12.6,-9.85])win(-63.33,z,3.55,1.52,.8,2.08,.009,cool);
    for(const z of [-7.9,-4.7,-1.4])win(-38.88,z,-3.5,1.3,1,2.05,.01);
    flush('R');
    for(const z of [18.6,24.5,30.2,36.1,41.6]){
      win(-43.83,z,-6.65,-3.4,.85,5.3,.015);
      win(-43.83,z,-3.15,-1.67,.84,2.08,.008);
      win(-61.99,z,5.8,-2.2,.88,5.31,.006,cool)
    }
    for(const x of [-60.7,-57.4,-54.4,-51.1,-48,-44.9])win(x,42.95,-1.64,-6.1,.87,5.25,.008,cool);
    flush('R');
    for(const [x,z] of [[-113,123],[-121,122],[-128,125]])opening([x,5.3,z],[3.8,-5.35,-5.5],[1.45,0,.5],1.8,.036);
    flush('E')
  }
  if(CN===4){
    for(const [x,z,w] of [[-185,91,.93],[-194,80,1.55],[-176,77.4,1.6],[-174.8,76.8,.55],[-145.7,79.7,1.15]]){
      opening([x,3.8,z],[-8.9,-4.1,-6.13],[.5,0,-w],1.4,.061,sunset)
    }
    // Confine light inside the trolleybus to the gap between sill and roof.
    for(const x of [-135.3,-137.8,-141.1])
      opening([x,1.82,75.32+(x+138.2)*.045],[-2.1,-1.12,-1.63],[.64,0,0],.62,.0068,sunset);
    flush('U')
  }
  return rays
}
