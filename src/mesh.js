import * as T from 'three';
import {assetURL} from './assets.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
export {T};
const geo=new Map();
export function library(lamp){
  const loader=new T.TextureLoader(), textures={};
  for(const name of ['ashlar','schist','basalt','flagstone','rock','cloth','hide','iron','frieze','megalith','inscription']){
    const t=loader.load(assetURL(name+'.jpg'));t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;textures[name]=t;
  }
  const dict={};
  function material(name,color,tex,extra={}){dict[name]=new T.MeshStandardMaterial({color,map:textures[tex]||null,roughness:.89,metalness:0,flatShading:true,...extra});}
  material('wall0',0xc2b59b,'ashlar');material('wall1',0x91a7a5,'schist');material('wall2',0xa697ae,'basalt');material('wall3',0x698482,'basalt');
  material('floor0',0xab9e88,'flagstone');material('floor1',0x8e9d99,'flagstone');material('floor2',0x8f8294,'flagstone');material('floor3',0x7d8c8a,'flagstone');
  material('stone',0xb7b1a3,'rock');material('edge',0xd1c4ab,'rock');material('darkstone',0x666d6a,'rock');material('black',0x373d40,'basalt');material('jade',0x789688,'rock');material('amethyst',0x9a819b,'rock');
  for(const [i,tint] of [0xbaac94,0x899f9b,0x978698,0x708781].entries())material('quarry'+i,tint,'megalith');
  material('tablet',0xb3a38b,'inscription');
  material('bronze',0xc09758,'iron',{metalness:.25});material('gold',0xe8c786,'iron',{metalness:.24});material('trim',0xc5af85,'frieze',{metalness:.18});
  material('steel',0xc4ced0,'iron',{metalness:.25});material('armor',0x788589,'iron',{metalness:.25});material('blued',0x4c6069,'iron',{metalness:.18});material('edgeSteel',0xe4ddca,'iron',{metalness:.30});
  material('leather',0x80543c,'hide');material('boots',0x473b32,'hide');material('red',0x854641,'cloth');material('coat',0x566967,'cloth');material('cape',0x607a77,'cloth');material('hem',0xb89c68,'cloth');material('shroud',0x413b4c,'cloth');
  material('bone',0xc5bca3,'rock');material('skin',0x927c69,'hide');material('flesh',0x7b605e,'hide');material('abyss',0x4d635e,'hide');material('sinew',0x857794,'hide');material('void',0x171b1c,'cloth');
  function glow(name,color,intensity){material(name,color,null,{emissive:color,emissiveIntensity:intensity,roughness:.7});}
  glow('flame',0xffaf54,2.4);glow('ember',0xff5738,1.3);glow('aqua',0x83d6be,1.25);glow('eye',0xffcd79,1.2);glow('violet',0xcd95d1,.95);
  const low={};
  for(const [name,base] of Object.entries(dict)){
    low[name]=new T.MeshPhongMaterial({color:base.color,map:base.map,emissive:base.emissive,emissiveIntensity:base.emissiveIntensity,
      specular:base.metalness>0?0x33332d:0x11110f,shininess:base.metalness>0?19:5,flatShading:true});
  }
  // Local bounced light keeps the cloak and the unlit side of close stone legible.
  // Standard and Phong share the same world-space falloff. Emission stays separate.
  for(const mat of [...Object.values(dict),...Object.values(low)]){
    mat.onBeforeCompile=shader=>{
      shader.uniforms.uPilgrim=lamp.position;
      shader.uniforms.uWick=lamp.strength;
      shader.vertexShader='varying vec3 vStoneWorld;\n'+shader.vertexShader.replace(
        '#include <project_vertex>', '#include <project_vertex>\nvStoneWorld=(modelMatrix*vec4(transformed,1.0)).xyz;');
      shader.fragmentShader='varying vec3 vStoneWorld; uniform vec3 uPilgrim; uniform float uWick;\n'+shader.fragmentShader.replace(
        '#include <lights_fragment_end>', `#include <lights_fragment_end>
        float d=distance(vStoneWorld,uPilgrim);
        float envelope=1.0-smoothstep(3.0,5.0,d);
        float bounce=mix(0.3,0.66,smoothstep(0.8,2.4,d));
        reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(1.0,0.92,0.80)*bounce*envelope*uWick;`);
    };
  }
  return {standard:dict,low};
}
export function group(parent,x=0,y=0,z=0){const g=new T.Group();g.position.set(x,y,z);parent?.add(g);return g;}
export function shape(parent,geometry,mat,x=0,y=0,z=0){const m=new T.Mesh(geometry,mat);m.position.set(x,y,z);parent.add(m);return m;}
export function box(parent,mat,x,y,z,w,h,d){
  if(!geo.has('box'))geo.set('box',new T.BoxGeometry(1,1,1));
  const m=shape(parent,geo.get('box'),mat,x,y,z);m.scale.set(w,h,d);return m;
}
export function loftGeom(rings,sides=8,phase=0){
  const pos=[],uv=[];
  const point=(r,i)=>{const a=i/sides*Math.PI*2+phase;return [(r[4]||0)+Math.sin(a)*r[1],r[0],(r[3]||0)+Math.cos(a)*r[2]];};
  function tri(p,q,r,u,v,w){pos.push(...p,...q,...r);uv.push(...u,...v,...w);}
  const lo=rings[0][0],height=rings.at(-1)[0]-lo||1;
  for(let j=0;j<rings.length-1;j++){
    const a=rings[j],b=rings[j+1],va=(a[0]-lo)/height,vb=(b[0]-lo)/height;
    for(let i=0;i<sides;i++){const u=i/sides,u2=(i+1)/sides,A=point(a,i),B=point(a,i+1),C=point(b,i+1),D=point(b,i);
      tri(A,B,C,[u,va],[u2,va],[u2,vb]);tri(A,C,D,[u,va],[u2,vb],[u,vb]);}
  }
  for(const [j,top] of [[0,false],[rings.length-1,true]]){
    const r=rings[j],center=[r[4]||0,r[0],r[3]||0];
    for(let i=0;i<sides;i++){const a=point(r,i),b=point(r,i+1);tri(center,top?a:b,top?b:a,[.5,.5],[0,0],[1,1]);}
  }
  return geometry(pos,uv);
}
export function geometry(pos,uv){
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();return g;
}
export function loft(parent,mat,rings,sides=8,x=0,y=0,z=0){
  const key=sides+':'+JSON.stringify(rings);if(!geo.has(key))geo.set(key,loftGeom(rings,sides));
  return shape(parent,geo.get(key),mat,x,y,z);
}
export function rod(parent,mat,a,b,r1,r2=r1,sides=7){
  const d=new T.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]),h=d.length();
  const key=[r1,r2,sides].join('/');
  if(!geo.has(key))geo.set(key,new T.CylinderGeometry(r2,r1,1,sides,1));
  const obj=shape(parent,geo.get(key),mat,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2);
  obj.scale.y=h;obj.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());return obj;
}
export function plate(parent,mat,outline,depth,z=0){
  const p=[],uv=[];
  function tri(a,b,c){p.push(...a,...b,...c);for(const v of [a,b,c])uv.push(v[0]*.37,v[1]*.37);}
  const pts=outline.slice();
  let area=0;for(let i=0;i<pts.length;i++){const a=pts[i],b=pts[(i+1)%pts.length];area+=a[0]*b[1]-b[0]*a[1];}
  if(area<0)pts.reverse();
  const verts=pts.map(([x,y])=>new T.Vector2(x,y));
  for(const [a,b,c] of T.ShapeUtils.triangulateShape(verts,[])) {
    tri([...pts[a],z+depth/2],[...pts[b],z+depth/2],[...pts[c],z+depth/2]);tri([...pts[c],z-depth/2],[...pts[b],z-depth/2],[...pts[a],z-depth/2]);
  }
  for(let i=0;i<pts.length;i++){
    const a=pts[i],b=pts[(i+1)%pts.length];
    const A=[...a,z-depth/2],B=[...b,z-depth/2],C=[...b,z+depth/2],D=[...a,z+depth/2];
    const u=Math.hypot(b[0]-a[0],b[1]-a[1])*.37,v=depth*.37;
    p.push(...A,...B,...C,...A,...C,...D);uv.push(0,0,u,0,u,v,0,0,u,v,0,v);
  }
  return shape(parent,geometry(p,uv),mat);
}
export function ring(parent,mat,x,y,z,rad,width,sides=24){
  const key=['ring',rad,width,sides].join('/');if(!geo.has(key))geo.set(key,new T.TorusGeometry(rad,width,5,sides));
  return shape(parent,geo.get(key),mat,x,y,z);
}
// Bake stationary pieces into one draw per material. Animated joint subtrees stay independent.
export function bake(root,deep=true) {
  root.updateMatrixWorld(true);const inv=root.matrixWorld.clone().invert(),sets=new Map(),parts=[];
  const source=deep?[]:root.children.slice();if(deep)root.traverse(o=>source.push(o));
  for(const m of source){if(!m.isMesh)continue;
    const g=m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone();g.applyMatrix4(inv.clone().multiply(m.matrixWorld));
    for(const k of Object.keys(g.attributes))if(!['position','normal','uv'].includes(k))g.deleteAttribute(k);
    if(!sets.has(m.material))sets.set(m.material,[]);sets.get(m.material).push(g);parts.push(m);
  }
  for(const m of parts)m.removeFromParent();
  if(deep)root.clear();
  for(const [mat,geoms] of sets){
    const merged=mergeGeometries(geoms);for(const g of geoms)g.dispose();
    const m=shape(root,merged,mat);m.castShadow=true;m.receiveShadow=true;m.userData.baked=true;
  }
}
export function free(root){root.traverse(o=>{if(o.userData.baked)o.geometry.dispose();});root.removeFromParent();}

