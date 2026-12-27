import * as THREE from 'three';
export class Post{
  constructor(r,hi){this.r=r;this.hi=!!hi;this.rt=null;this.u={t:{value:null},uRes:{value:new THREE.Vector2()},uAsp:{value:1},uTime:{value:0},uVel:{value:new THREE.Vector2()},uHurt:{value:0},uDead:{value:0},uExp:{value:1},uLid:{value:1},uBlur:{value:0},uFx:{value:1},uWhite:{value:0},tA:{value:null},tG:{value:null},uHi:{value:hi?1:0},uGl:{value:0},uCin:{value:1},gLo:{value:new THREE.Vector3(1,1,1)},gHi:{value:new THREE.Vector3(1,1,1)},uSat:{value:1}};
    this.m=new THREE.ShaderMaterial({uniforms:this.u,depthTest:false,depthWrite:false,toneMapped:false,vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:`
      precision highp float;varying vec2 v;uniform sampler2D t;uniform vec2 uRes,uVel;uniform float uAsp,uTime,uHurt,uDead,uExp,uLid,uBlur,uFx,uWhite,uHi,uGl;uniform sampler2D tA,tG;uniform float uCin,uSat;uniform vec3 gLo,gHi;
      float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
      vec3 film(vec3 x){x*=.7;return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
      void main(){vec2 d=v-.5;float r=dot(d*vec2(uAsp,1.),d*vec2(uAsp,1.))*4./(uAsp*uAsp+1.);vec3 c;
        float n=h(gl_FragCoord.xy+fract(uTime)*91.7);
        if(uFx>.5&&length(uVel)>.0008){c=vec3(0.);for(int i=0;i<4;i++)c+=textureLod(t,v+uVel*((float(i)+n)/4.-.5),0.).rgb;c*=.25;}else{c=textureLod(t,v,0.).rgb;float k=max(0.,r-.30)*.0026*uCin;c.r=textureLod(t,v+d*k,0.).r;c.b=textureLod(t,v-d*k,0.).b;}
        if(uFx>.5){vec2 p=1./uRes;vec3 b=(textureLod(t,v+p,0.).rgb+textureLod(t,v-p,0.).rgb+textureLod(t,v+vec2(p.x,-p.y),0.).rgb+textureLod(t,v+vec2(-p.x,p.y),0.).rgb)*.25;vec3 delta=c-b;float edge=dot(abs(delta),vec3(.3,.59,.11))/(.025+dot(c+b,vec3(.3,.59,.11)));
          c=max(c+delta*(.32*(1.-smoothstep(.08,.62,edge))),0.);}
        if(uBlur>.01){vec3 b=textureLod(t,v,1.+uBlur*4.5).rgb;c=mix(c,b,min(1.,uBlur*2.));}
        if(uHi>.5){float ao=texture2D(tA,v).r;c*=mix(vec3(ao),vec3(1.),.12+.38*smoothstep(1.2,5.,dot(c,vec3(.33))*uExp))*mix(vec3(1.),vec3(1.02,1.,.98),1.-ao);}
        // Use the existing bloom levels for a local exposure shoulder at windows.
        vec3 g3=textureLod(t,v,3.).rgb,g4=textureLod(t,v,4.5).rgb,g=(g3*.25+g4*.35+textureLod(t,v,6.).rgb*.4)*uExp;
        float room=smoothstep(1.6,7.,uExp), lb=dot(g3+g4,vec3(.166))*uExp;
        float adapt=1./(1.+room*.34*max(0.,lb-.75));
        c*=uExp*adapt;lb*=adapt;
        c=min(c,vec3(60.));g/=1.+room*.77*max(0.,dot(g,vec3(.333))-.6);
        if(uCin>.5){float lc=dot(c,vec3(.33));c*=clamp(1.+.30*(lc-lb)/(lc+lb+.10),.80,1.22);c+=max(g-.9,0.)*vec3(.16,.055,.015);}c+=max(g-.75,0.)*.30+g*.035;if(uHi>.5)c+=vec3(1.,.86,.62)*texture2D(tG,v).r*uGl;
        // Give low indoor values a gentler curve without bleaching lamps and windows.
        float inside=room;
        float dark=1.-smoothstep(.035,.30,dot(c,vec3(.30,.59,.11)));
        c*=1.+inside*dark*.46;
        c*=1.-(r*r*.30+r*.10)*(1.-.35*inside);c=film(c);
        float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,.90);c=mix(c,c*vec3(.90,1.,1.05),1.-smoothstep(.0,.45,l));c=mix(c,c*vec3(1.04,1.,.93),smoothstep(.35,1.,l));
        if(uCin>.5){c*=mix(gLo,gHi,smoothstep(.02,.55,l));c=max(mix(vec3(l),c,uSat*(1.-.55*min(1.,uHurt))),0.);}
        c=pow(c,vec3(1./2.2));c=mix(c,c*c*(3.-2.*c),.14);c+=(n-.5)*mix(.027,.010,l);
        c=mix(c,vec3(.25,.01,.005)*(.4+l),clamp(smoothstep(.2,1.2,r)*uHurt,0.,.85));c=mix(c,vec3(dot(c,vec3(.33)))*vec3(.8,.3,.27)*.5,uDead);c=mix(c,vec3(1.,.985,.94),uWhite);
        float e=abs(d.y)*2.+d.x*d.x*.55;c*=1.-smoothstep(uLid*1.35-.22,uLid*1.35+.02,e);
        gl_FragColor=vec4(c,1.);}`});
    this.s=new THREE.Scene();this.c=new THREE.OrthographicCamera(-1,1,1,-1,0,1);const q=new THREE.Mesh(new THREE.PlaneGeometry(2,2),this.m);q.frustumCulled=false;this.s.add(q);this.q=q;this.sun=new THREE.Vector3(-.432,.638,.638);this.iq=new THREE.Quaternion();this.glow=.0;this.expose=!!window.BORT?.depth}
  size(w,h,samples){this.rt?.dispose();const o={type:THREE.HalfFloatType,samples,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter,magFilter:THREE.LinearFilter};if(this.hi){o.depthTexture=new THREE.DepthTexture(w,h,THREE.UnsignedIntType);o.depthTexture.minFilter=o.depthTexture.magFilter=THREE.NearestFilter}this.rt=new THREE.WebGLRenderTarget(w,h,o);this.u.t.value=this.rt.texture;this.u.uRes.value.set(w,h);this.u.uAsp.value=w/h;if(this.hi)this.hiSize(w,h)}
  // computer tier: ambient occlusion and light shafts from the depth of the frame
  hiSize(w,h){const R=(a,b)=>new THREE.WebGLRenderTarget(a,b,{format:THREE.RedFormat,type:THREE.UnsignedByteType,depthBuffer:false,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,generateMipmaps:false}),w2=w>>1,h2=h>>1;for(const k of['a0','a1','g0'])this[k]?.dispose();this.a0=R(w2,h2);this.a1=R(w2,h2);this.g0=R(w>>2,h>>2);
    if(!this.am){const vs='varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',H='precision highp float;varying vec2 v;uniform sampler2D tD;uniform vec2 px;uniform vec4 pr;float Z(float d){return 2.*pr.z*pr.w/(pr.w+pr.z-(d*2.-1.)*(pr.w-pr.z));}',U=x=>({tD:{value:null},px:{value:new THREE.Vector2()},pr:{value:new THREE.Vector4()},...x}),M=(f,x)=>new THREE.ShaderMaterial({uniforms:U(x),depthTest:false,depthWrite:false,toneMapped:false,vertexShader:vs,fragmentShader:H+f});
      this.am=M(`vec3 P(vec2 u,float z){return vec3((u*2.-1.)*pr.xy*z,z);}
        vec3 Q(vec2 u){return P(u,Z(texture2D(tD,u).r));}
        void main(){float d=texture2D(tD,v).r;if(d<.03||d>.99999){gl_FragColor=vec4(1.);return;}float z=Z(d);vec3 p=P(v,z),a=Q(v+vec2(px.x,0.))-p,b=p-Q(v-vec2(px.x,0.)),e=Q(v+vec2(0.,px.y))-p,f=p-Q(v-vec2(0.,px.y));vec3 n=normalize(cross(abs(e.z)<abs(f.z)?e:f,abs(a.z)<abs(b.z)?a:b));
          float R=.75,o=0.,ph=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2832;vec2 k=clamp(vec2(R/(pr.x*z*2.),R/(pr.y*z*2.)),px*3.,vec2(.12,.20));
          for(int i=0;i<16;i++){float t=(float(i)+.5)/16.,g=ph+float(i)*2.39996;vec2 u=v+vec2(cos(g),sin(g))*k*t;float dd=texture2D(tD,u).r;if(dd<.03)continue;vec3 w=P(u,Z(dd))-p;float l=dot(w,w);o+=max(0.,dot(w,n)-.012*z-.01)/(l+.012)*max(0.,1.-l/(R*R));}
          float ao=pow(max(0.,1.-o*.155),1.35);gl_FragColor=vec4(mix(ao,1.,smoothstep(45.,90.,z)));}`);
      this.bm=M(`uniform sampler2D tS;uniform vec2 dir;void main(){float z=Z(texture2D(tD,v).r),s=texture2D(tS,v).r,w=1.;for(int i=-4;i<=4;i++){if(i==0)continue;vec2 u=v+dir*float(i);float q=max(0.,1.-abs(Z(texture2D(tD,u).r)-z)/(.03*z+.03))*(1.-abs(float(i))*.16);s+=texture2D(tS,u).r*q;w+=q;}gl_FragColor=vec4(s/w);}`,{tS:{value:null},dir:{value:new THREE.Vector2()}});
      this.gm=M(`uniform vec2 sun;uniform float asp;void main(){vec2 d=sun-v;float o=0.,n=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));for(int i=0;i<40;i++){float t=(float(i)+n)/40.;vec2 u=v+d*t*.96;if(u.x<0.||u.y<0.||u.x>1.||u.y>1.)continue;vec2 q=(u-sun)*vec2(asp,1.);o+=step(.99999,texture2D(tD,u).r)*exp(-dot(q,q)*9.)*(1.-t*.55);}gl_FragColor=vec4(o/40.*1.7);}`,{sun:{value:new THREE.Vector2()},asp:{value:1}});
      this.dm=new THREE.ShaderMaterial({uniforms:{tD:{value:null}},depthTest:true,depthWrite:true,depthFunc:THREE.AlwaysDepth,colorWrite:false,vertexShader:vs,fragmentShader:'precision highp float;varying vec2 v;uniform sampler2D tD;void main(){gl_FragDepth=texture2D(tD,v).r;gl_FragColor=vec4(0.);}'})}
    this.px=new THREE.Vector2(1/w2,1/h2);this.asp=w/h;if(this.expose){this.d1?.dispose();this.d1=new THREE.WebGLRenderTarget(w,h,{depthTexture:new THREE.DepthTexture(w,h,THREE.UnsignedIntType)})}}
  pass(m,rt){this.q.material=m;this.r.setRenderTarget(rt);this.r.render(this.s,this.c)}
  hiRender(c){const D=this.rt.depthTexture,t=Math.tan(c.fov*Math.PI/360),pr=[t*c.aspect,t,c.near,c.far],set=(m)=>{m.uniforms.tD.value=D;m.uniforms.pr.value.set(...pr);m.uniforms.px.value.copy(this.px)};
    set(this.am);this.pass(this.am,this.a0);const b=this.bm;set(b);b.uniforms.tS.value=this.a0.texture;b.uniforms.dir.value.set(this.px.x,0);this.pass(b,this.a1);b.uniforms.tS.value=this.a1.texture;b.uniforms.dir.value.set(0,this.px.y);this.pass(b,this.a0);this.u.tA.value=this.a0.texture;
    const s=this.sv??=new THREE.Vector3();s.copy(this.sun).applyQuaternion(this.iq.copy(c.quaternion).invert());const f=Math.max(0,-s.z);this.u.uGl.value=0;if(f>.12&&this.glow>0){const g=this.gm;set(g);g.uniforms.sun.value.set(.5-s.x/s.z/pr[0]*.5,.5-s.y/s.z/pr[1]*.5);g.uniforms.asp.value=this.asp;this.pass(g,this.g0);this.u.uGl.value=this.glow*Math.min(1,(f-.12)*2.2)}this.u.tG.value=this.g0.texture;
    if(this.expose){this.dm.uniforms.tD.value=D;this.pass(this.dm,this.d1)}this.q.material=this.m}
  render(s,c){const r=this.r;r.setRenderTarget(this.rt);r.clear();r.render(s,c);if(this.hi)this.hiRender(c);r.setRenderTarget(null);r.render(this.s,this.c)}}
