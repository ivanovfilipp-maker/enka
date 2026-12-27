// The baked streets contain a mix of vans and full-size buses. Reuse only the
// separate pole + switch box islands, leaving the two passenger roof hatches.
// Local axes: front to rear, driver to doors, up. Offsets refer to the baked
// zone meshes; verify them against the UV islands before touching an export.
const buses={
  Ybus: [[9562,8537,156, -57.2,-.42,50.6,Math.PI+.10,-.03]],
  Ebus: [[9562,11936,218, -120.5,-.3,113.2,Math.PI+.62,0]],
  Ubus: [[9542,11042,172, -138.2,-.42,74.3,Math.PI-2.6*Math.PI/180,0]],
  Ubusb:[[15314,19941,218, -169.3,-.42,62.6,Math.PI+.08,0],
         [28510,37146,222, -206,-.42,78.2,1.52,0]]
};
const oldFaces=148;
// Pixel bounds from the existing 2048 vehicle atlas, including weathering.
const steel=[1245,1783,1268,1804], dark=[1325,1786,1350,1805],
  rust=[1380,1788,1445,1850], grill=[145,1350,332,1407],
  sign=[131,1039,346,1079], number=[139,369,183,424];

export function cityBuses(geometry,zone,material){
  const list=buses[zone+material];
  if(!list)return;
  const {position:p,normal:n,uv,vc,lmuv}=geometry.attributes;
  const index=geometry.index,tri=index.array,burnt=material==='busb';
  let size=tri.length;
  // Back to front so the remaining ranges keep their original offsets.
  for(let k=list.length-1;k>=0;k--){
    const [face,base,count,X,Y,Z,angle,roll]=list[k];
    const start=3*face,end=start+oldFaces*3;
    if(end>size||base+count>p.count)continue;
    let valid=true;
    for(let j=start;j<end;j++){
      const i=tri[j],u=uv.getX(i)*2048;
      if(i<base||i>=base+count||p.getY(i)<Y+2.84||u<1378||u>1452){valid=false;break}
    }
    if(!valid)continue;
    const c=Math.cos(angle),s=Math.sin(angle),ca=Math.cos(roll),sa=Math.sin(roll);
    let next=base,w=start;
    function point(x,y,h,nx,ny,nz,u,v,shade,light){
      const i=next++,d=y*ca-h*sa,b=ny*ca-nz*sa;
      p.setXYZ(i,X+c*x-s*d,Y+h*ca+y*sa,Z-s*x-c*d);
      n.setXYZ(i,c*nx-s*b,nz*ca+ny*sa,-s*nx-c*b);
      uv.setXY(i,u/2048,1-v/2048);
      vc.setXYZW(i,shade*.5,shade*.5,shade*.5,.86);
      lmuv.setXY(i,light[0]/65535,light[1]/65535);
      return i;
    }
    function quad(a,b,c,d){tri[w++]=a;tri[w++]=b;tri[w++]=c;tri[w++]=a;tri[w++]=c;tri[w++]=d}
    // The street's intact bus is lightmapped. Sample the body panel beneath
    // each fitting instead of inheriting its former roof lighting.
    function panel(x,y,h,a,b,width,height,tex,light,slats){
      const at=(u,v,t,U,V,shade)=>a||b
        ?point(x-b*u+a*t,y+a*u+b*t,h+v,a,b,0,U,V,shade,light)
        :point(x+u,y+v,h+t,0,0,1,U,V,shade,light);
      const ring=(width,height,depth,image,shade)=>{
        const [l,t,r,d]=image,i=next;
        at(-width,-height,depth,l,d,shade);
        at( width,-height,depth,r,d,shade);
        at( width, height,depth,r,t,shade);
        at(-width, height,depth,l,t,shade);
        return i;
      };
      const i=ring(width/2+.016,height/2+.016,-.054,dark,.5);
      const j=ring(width/2,height/2,0,tex,slats ? .5 : .96);
      for(let r=0;r<4;r++)quad(i+r,i+(r+1)%4,j+(r+1)%4,j+r);
      quad(j,j+1,j+2,j+3);
      if(!slats)return;
      const [l,t,r,d]=burnt?rust:steel;
      for(let f=0;f<slats;f++){
        const v=height*((f+.5)/slats-.5),u=width*.485,h0=height*.23/slats,q=next;
        at(-u,v-h0,.022,l,d,.48);at(u,v-h0,.022,r,d,.48);
        at(u,v+h0,.002,r,t,.85);at(-u,v+h0,.002,l,t,.85);
        quad(q,q+1,q+2,q+3);
      }
    }
    // Rear engine cover, side air intakes and destination boards. Keep
    // glass, door openings and the firing line through the rear window clear.
    panel(5.728,0,.815,1,0,1.42,.39,grill,[14316,60552],6);
    for(const side of [-1,1]){
      panel(4.42,side*(burnt?1.287:1.269),.77,0,side,1.25,.33,grill,
        side>0?[51914,18426]:[52471,20342],5);
      if(!burnt)panel(-3.02,side*1.264,2.525,0,side,1.20,.215,sign,
        side>0?[51561,20030]:[52117,18740],0);
    }
    if(!burnt){
      panel(5.724,0,2.535,1,0,.25,.277,number,[14316,60198],0);
      // Flush ventilation hatch covers the old baked footprint on the roof.
      panel(-.60,0,2.899,0,0,1.25,1.065,grill,[8777,52011],2);
    }

    // Short sooty tailpipe, including a lip and a recessed dark opening.
    const light=[14316,60552],first=next;
    for(let j=0;j<3;j++){
      for(let i=0;i<8;i++){
        const u=Math.cos(i*Math.PI/4),v=Math.sin(i*Math.PI/4),r=j===2?.048:.063;
        point(j?5.88:5.14,.68+u*r,(j ? .262 : .332)+v*r,j===2?1:0,
          j===2?0:u,j===2?0:v,1390+i*6,j?1820:1788,j===2 ? .45 : .83,light);
      }
    }
    const centre=point(5.86,.68,.262,1,0,0,1334,1794,.25,light);
    for(let i=0;i<8;i++){
      const a=first+i,b=first+(i+1)%8;
      quad(a,b,b+8,a+8);quad(a+8,b+8,b+16,a+16);
      tri[w++]=a+16;tri[w++]=b+16;tri[w++]=centre;
    }
    // Discard unused roof indices before tiling and BVH generation.
    tri.copyWithin(w,end,size);
    size-=end-w;
  }
  if(size!==tri.length){index.array=tri.subarray(0,size);index.count=size}
}
