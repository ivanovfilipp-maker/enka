import * as THREE from 'three';
export class Post{
  constructor(r){this.r=r;this.rt=null;this.u={t:{value:null},uRes:{value:new THREE.Vector2()},uAsp:{value:1},uTime:{value:0},uVel:{value:new THREE.Vector2()},uHurt:{value:0},uDead:{value:0},uExp:{value:1},uLid:{value:1},uBlur:{value:0},uFx:{value:1},uWhite:{value:0}};
    this.m=new THREE.ShaderMaterial({uniforms:this.u,depthTest:false,depthWrite:false,toneMapped:false,vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:`
      precision highp float;varying vec2 v;uniform sampler2D t;uniform vec2 uRes,uVel;uniform float uAsp,uTime,uHurt,uDead,uExp,uLid,uBlur,uFx,uWhite;
      float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
      vec3 film(vec3 x){x*=.7;return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
      void main(){vec2 d=v-.5;float r=dot(d*vec2(uAsp,1.),d*vec2(uAsp,1.))*4./(uAsp*uAsp+1.);vec3 c;
        float n=h(gl_FragCoord.xy+fract(uTime)*91.7);
        if(uFx>.5&&length(uVel)>.0008){c=vec3(0.);for(int i=0;i<4;i++)c+=texture2D(t,v+uVel*((float(i)+n)/4.-.5)).rgb;c*=.25;}else c=texture2D(t,v).rgb;
        if(uFx>.5){vec2 p=1./uRes;vec3 b=(texture2D(t,v+p).rgb+texture2D(t,v-p).rgb+texture2D(t,v+vec2(p.x,-p.y)).rgb+texture2D(t,v+vec2(-p.x,p.y)).rgb)*.25;c=max(c+(c-min(b,vec3(6.)))*.28,0.);}
        if(uBlur>.01){vec3 b=textureLod(t,v,1.+uBlur*4.5).rgb;c=mix(c,b,min(1.,uBlur*2.));}
        c*=uExp;c=min(c,vec3(60.));vec3 g=(textureLod(t,v,3.).rgb*.25+textureLod(t,v,4.5).rgb*.35+textureLod(t,v,6.).rgb*.4)*uExp;c+=max(g-.75,0.)*.30+g*.035;
        c*=1.-r*r*.30-r*.10;c=film(c);
        float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,.90);c=mix(c,c*vec3(.90,1.,1.05),smoothstep(.45,.0,l));c=mix(c,c*vec3(1.04,1.,.93),smoothstep(.35,1.,l));
        c=pow(c,vec3(1./2.2));c=mix(c,c*c*(3.-2.*c),.14);c+=(n-.5)*mix(.035,.012,l);
        c=mix(c,vec3(.25,.01,.005)*(.4+l),clamp(smoothstep(.2,1.2,r)*uHurt,0.,.85));c=mix(c,vec3(dot(c,vec3(.33)))*vec3(.8,.3,.27)*.5,uDead);c=mix(c,vec3(1.,.985,.94),uWhite);
        float e=abs(d.y)*2.+d.x*d.x*.55;c*=smoothstep(uLid*1.35+.02,uLid*1.35-.22,e);
        gl_FragColor=vec4(c,1.);}`});
    this.s=new THREE.Scene();this.c=new THREE.OrthographicCamera(-1,1,1,-1,0,1);const q=new THREE.Mesh(new THREE.PlaneGeometry(2,2),this.m);q.frustumCulled=false;this.s.add(q)}
  size(w,h,samples){this.rt?.dispose();this.rt=new THREE.WebGLRenderTarget(w,h,{type:THREE.HalfFloatType,samples,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter,magFilter:THREE.LinearFilter});this.u.t.value=this.rt.texture;this.u.uRes.value.set(w,h);this.u.uAsp.value=w/h}
  render(s,c){const r=this.r;r.setRenderTarget(this.rt);r.clear();r.render(s,c);r.setRenderTarget(null);r.render(this.s,this.c)}}
