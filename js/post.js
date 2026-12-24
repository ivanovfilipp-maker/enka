// Body-camera image: barrel lens, colour fringing, motion smear, auto exposure, bloom, sensor noise.
import * as THREE from 'three';
export class Post{
  constructor(r){this.r=r;this.rt=null;
    this.u={t:{value:null},uRes:{value:new THREE.Vector2()},uAsp:{value:1},uTime:{value:0},uK:{value:.30},uVel:{value:new THREE.Vector2()},uHurt:{value:0},uFlash:{value:0},uDead:{value:0},uLod:{value:9},uExp:{value:1},uAim:{value:0}};
    this.m=new THREE.ShaderMaterial({uniforms:this.u,depthTest:false,depthWrite:false,toneMapped:false,vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:`
      precision highp float;varying vec2 v;uniform sampler2D t;uniform vec2 uRes,uVel;uniform float uAsp,uTime,uK,uHurt,uFlash,uDead,uLod,uExp,uAim;
      float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
      vec2 lens(vec2 u,float k){vec2 d=u-.5;d.x*=uAsp;float c=.25*(uAsp*uAsp+1.);float r=dot(d,d)/c;d*=(1.+k*r+k*.35*r*r)/(1.+k*1.35);d.x/=uAsp;return d+.5;}
      vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
      void main(){
        vec2 d=v-.5;float r=dot(d*vec2(uAsp,1.),d*vec2(uAsp,1.))*4./(uAsp*uAsp+1.);
        vec2 b=lens(v,uK);vec2 ca=d*r*.0065;
        vec3 c=vec3(0.);float n=h(gl_FragCoord.xy+fract(uTime)*91.7);
        for(int i=0;i<6;i++){vec2 o=uVel*((float(i)+n)/6.-.5);c+=vec3(texture2D(t,b+o+ca).r,texture2D(t,b+o).g,texture2D(t,b+o-ca).b);}c/=6.;
        // over-sharpened sensor look
        vec2 px=1.2/uRes;vec3 bl=(texture2D(t,b+vec2(px.x,px.y)).rgb+texture2D(t,b-vec2(px.x,px.y)).rgb+texture2D(t,b+vec2(px.x,-px.y)).rgb+texture2D(t,b-vec2(px.x,-px.y)).rgb)*.25;
        c=max(c+(c-min(bl,vec3(4.)))*.45*(1.-min(length(uVel)*30.,1.)),0.);
        vec3 g=textureLod(t,b,3.).rgb*.3+textureLod(t,b,4.5).rgb*.35+textureLod(t,b,6.).rgb*.35;
        c+=max(g-1.05,0.)*.34+g*.035;
        float L=0.;for(int i=0;i<5;i++){vec2 p=vec2(.5)+vec2(float(i-2)*.16,-.05);L+=dot(textureLod(t,p,uLod-2.).rgb,vec3(.3,.59,.11));}L/=5.;
        float e=clamp(.36/(L+.12),.62,1.9)*uExp;c*=e;
        c*=1.-r*r*.34-r*.16;
        c=aces(c*.90);c=mix(c,c*c*(3.-2.*c),.34);
        float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,.86);
        c=mix(c,c*vec3(.93,1.,1.03),smoothstep(.55,.0,l));c=mix(c,c*vec3(1.03,1.,.955),smoothstep(.45,1.,l));
        c=pow(c,vec3(1./2.2));c=mix(vec3(.018,.022,.024),vec3(.985,.985,.97),c);
        float gr=(h(floor(gl_FragCoord.xy*.8)+fract(uTime*7.13)*57.)-.5);c+=gr*mix(.060,.018,l);
        float ed=smoothstep(.25,1.2,r);c=mix(c,vec3(.32,.01,.005)*(.4+l),clamp(ed*uHurt,0.,.85));c+=uFlash*vec3(.05,.045,.03);
        c=mix(c,vec3(dot(c,vec3(.33)))*vec3(.9,.35,.32)*.55,uDead);
        gl_FragColor=vec4(c,1.);}`});
    this.s=new THREE.Scene();this.c=new THREE.OrthographicCamera(-1,1,1,-1,0,1);const q=new THREE.Mesh(new THREE.PlaneGeometry(2,2),this.m);q.frustumCulled=false;this.s.add(q)}
  size(w,h,samples){this.rt?.dispose();this.rt=new THREE.WebGLRenderTarget(w,h,{type:THREE.HalfFloatType,samples,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter,magFilter:THREE.LinearFilter,depthBuffer:true});
    this.u.t.value=this.rt.texture;this.u.uRes.value.set(w,h);this.u.uAsp.value=w/h;this.u.uLod.value=Math.log2(Math.max(w,h))}
  render(scene,cam){this.r.setRenderTarget(this.rt);this.r.clear();this.r.render(scene,cam);this.r.setRenderTarget(null);this.r.render(this.s,this.c)}
}
