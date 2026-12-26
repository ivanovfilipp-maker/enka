// web/ground.py patches the street on a 1 m grid. Narrow gaps between the
// existing curb and road meshes can fall between its samples. These bounds
// cover those seams in zE and zU (Three coordinates, positive Z south).
export function addRoad({CN,world,THREE}) {
  if (CN!==3 && CN!==4) return;
  const id=CN===3?'E':'U', zone=world.zones[id];
  const pos=[],uv=[],vc=[],indices=[];
  // Match the shaded pavement by the school steps and the warmer street.
  const tint=CN===3?[24,43,55]:[78,82,87];
  function strip(x0,x1,z0,z1) {
    const i=pos.length/3;
    for (const x of [x0,x1]) for (const z of [z0,z1]) {
      // Below the lowest asphalt (-.50). The original curbs, lane surfaces,
      // baked shadows and walk heights stay intact. Match ground.py's UVs.
      pos.push(x,-.53,z);
      uv.push(x/3.2,-z/3.2);
      vc.push(...tint,255);
    }
    indices.push(i,i+1,i+2,i+2,i+1,i+3);
  }
  strip(-203,-175,68,90);  // checkpoint, junction and first parked cars
  strip(-203,-196,90,100);
  strip(-203,-199,113,115); // west of the school
  strip(-253,-219,71,74);
  if (CN===3) {
    strip(-203,-201,139,141);
    strip(-258,-255,59,61);
  } else {
    strip(-249,-240,81,90);
    strip(-245,-240,65,68);
    strip(-236,-225,18,33);
    strip(-198,-185,34,38);
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  geo.setAttribute('vc',new THREE.Uint8BufferAttribute(vc,4,true));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  const mat=world.mat('e_asphalt','dyn',{sh:world.zoneSH(id),env:world.env[id],occ:.18});
  mat.depthFunc=THREE.LessDepth;
  const mesh=new THREE.Mesh(geo,mat);
  mesh.name='roadSeams';
  mesh.receiveShadow=true;
  mesh.renderOrder=1; // depth-test against the baked street before shading
  zone.add(mesh);
  zone.userData.solid.push(mesh); // catch rays and thrown bottles in the gaps
}
