import {T,library,group,free,ring,loft,rod} from './mesh.js';
import {nodeMesh,passageMesh,rewardMesh,sealMesh,secretMesh} from './architecture.js';
import {actor,animate,ragdoll,stepRagdoll} from './actors.js';
import {dist,clamp,nearWalls,nearestOn,nearest,turn,bearing} from './world.js';
import {lampStrength,portal} from './game.js';
import {ENEMIES} from './content.js';
function haloTexture(){
  const size=64,a=new Uint8Array(size*size*4);
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const d=Math.hypot((x+.5)/size-.5,(y+.5)/size-.5)*2,i=(y*size+x)*4;
    a[i]=a[i+1]=a[i+2]=255;a[i+3]=Math.floor(230*Math.exp(-d*d*7)*Math.max(0,1-d));
  }
  const t=new T.DataTexture(a,size,size);t.needsUpdate=true;t.magFilter=T.LinearFilter;return t;
}
export class View{
  constructor(canvas,settings){
    this.r=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});
    this.r.outputColorSpace=T.SRGBColorSpace;this.r.toneMapping=T.ACESFilmicToneMapping;this.r.shadowMap.type=T.PCFShadowMap;
    this.scene=new T.Scene();this.scene.background=new T.Color(0);
    this.scene.fog=new T.Fog(0,30,52);this.camera=new T.PerspectiveCamera(58,1,.065,82);
    this.lamp={position:{value:new T.Vector3()},strength:{value:1}};
    this.texVersion=0;T.DefaultLoadingManager.onLoad=()=>this.texVersion++;
    this.palettes=library(this.lamp);this.m=this.palettes.standard;this.clusters=new Map();this.actors=new Map();this.freeProps=new Map();this.corpses=[];this.departures=[];this.effects=[];
    this.lantern=new T.PointLight(0xffcd94,17,5,2);this.scene.add(this.lantern);
    // One small shadow map for the light reflected from the pilgrim's shoulder.
    this.rim=new T.SpotLight(0xc8d7dc,8,3.8,1.27,.68,2);
    this.rim.castShadow=true;this.rim.shadow.mapSize.set(256,256);this.rim.shadow.camera.near=.15;
    this.rim.shadow.normalBias=.018;this.rim.shadow.bias=-.0002;this.scene.add(this.rim,this.rim.target);
    this.lights=[];this.haloTex=haloTexture();this.halos=[];
    for(let i=0;i<4;i++){const light=new T.PointLight(0xffa45b,0,4.7,2);this.scene.add(light);this.lights.push(light);
      const sprite=new T.Sprite(new T.SpriteMaterial({map:this.haloTex,color:0xff9f40,transparent:true,opacity:.46,blending:T.AdditiveBlending,depthWrite:false}));this.scene.add(sprite);this.halos.push(sprite);}
    this.bars=[];this.tells=new Map();this.shots=new Map();this.circleGeometry=new T.RingGeometry(.87,1,32);this.bitGeometry=new T.OctahedronGeometry(.075,0);
    this.orbGeometry=new T.IcosahedronGeometry(.18,0);this.fxMats={};
    for(const [k,col] of Object.entries({flame:0xffa85a,red:0xff6653,magic:0x9ce8d3,purple:0xd9a5dc,stone:0xc2b39a})){
      this.fxMats[k]=new T.MeshBasicMaterial({color:col,side:T.DoubleSide});
    }
    this.shadowMat=new T.MeshBasicMaterial({color:0x000000,map:this.haloTex,transparent:true,opacity:.74,depthWrite:false});
    this.shadowGeom=new T.CircleGeometry(1,16);this.camDistance=4.26;this.timer=0;this.flash=0;this.settings=settings;this.configure();
  }
  configure(){
    const s=this.settings,newPalette=s.quality==='low'?this.palettes.low:this.palettes.standard;
    if(this.m!==newPalette){this.clear();this.m=newPalette;}
    this.r.toneMappingExposure=1.14*s.brightness;this.r.shadowMap.enabled=!!s.shadows&&s.quality!=='low';this.resize();
  }
  resize(){const c=this.r.domElement,w=c.clientWidth||innerWidth,h=c.clientHeight||innerHeight;
    const scale=this.settings.scale*Math.min(devicePixelRatio,this.settings.quality==='high'?1.5:1);
    this.r.setPixelRatio(scale);this.r.setSize(w,h,false);this.camera.aspect=w/h;this.camera.updateProjectionMatrix();}
  clear(){
    for(const {root} of this.clusters.values())free(root);this.clusters.clear();
    for(const v of this.actors.values()){free(v.root);v.shadow.removeFromParent();}this.actors.clear();
    for(const o of this.freeProps.values())free(o);this.freeProps.clear();for(const b of this.bars)free(b);this.bars=[];
    for(const d of this.corpses){for(const b of d.parts)b.mesh.removeFromParent();free(d.source.root);}this.corpses=[];
    for(const v of this.tells.values())v.removeFromParent();this.tells.clear();for(const v of this.shots.values())v.removeFromParent();this.shots.clear();for(const e of this.effects)e.obj.removeFromParent();this.effects=[];
    for(const v of this.departures)free(v.r.root);this.departures=[];if(this.exit)free(this.exit);this.cameraReady=false;this.chunkAt=null;this.lastWorld=null;this.gateKey='';this.exit=null;
  }
  chunks(w,p){
    if(this.lastWorld!==w){this.clear();this.lastWorld=w;}
    if(this.chunkAt&&dist(this.chunkAt,p)<4.4)return;
    this.chunkAt={x:p.x,z:p.z};this.lamps=[];
    const cutoff=54;
    const use=(key,d,build)=>{
      let obj=this.clusters.get(key);
      if(d<cutoff&&!obj){obj=build();for(const lamp of obj.lamps)lamp.root=obj.root;this.scene.add(obj.root);this.clusters.set(key,obj);}
      if(obj){obj.root.visible=d<cutoff;if(d<cutoff)this.lamps.push(...obj.lamps);if(d>76){free(obj.root);this.clusters.delete(key);}}
    };
    for(const n of w.nodes)use('n'+n.id,dist(p,n)-n.radius,()=>nodeMesh(w,n,this.m));
    for(const [i,pass] of w.passages.entries()){
      const a=w.nodes[pass.a],b=w.nodes[pass.b];
      const q=nearestOn({a,b},p);use('c'+i,dist(p,q),()=>passageMesh(w,pass,this.m));
    }
  }
  figure(key,type,v,p){
    let r=this.actors.get(key);const eq=type==='hero'?[p.weapon,p.shield].join('/'):type;
    if(r&&r.eq!==eq){free(r.root);r.shadow.removeFromParent();this.actors.delete(key);r=null;}
    if(!r){
      r=actor(type,this.m,p);r.eq=eq;this.scene.add(r.root);
      r.shadow=new T.Mesh(this.shadowGeom,this.shadowMat);r.shadow.rotation.x=-Math.PI/2;r.shadow.scale.set(type==='boss'?2.7:type==='guardian'?1.07:.54,type==='boss'?2.3:.43,1);this.scene.add(r.shadow);
      this.actors.set(key,r);
    }
    return r;
  }
  particle(x,y,z,kind,vector,life=.35){
    if(!this.settings.effects&&this.effects.length>8||this.effects.length>90)return;
    const o=new T.Mesh(this.bitGeometry,this.fxMats[kind]);o.position.set(x,y,z);this.scene.add(o);this.effects.push({obj:o,v:vector,life,max:life});
  }
  wave(x,z,r,kind,life=.5){const o=new T.Mesh(this.circleGeometry,this.fxMats[kind]);o.position.set(x,.055,z);o.rotation.x=-Math.PI/2;this.scene.add(o);this.effects.push({obj:o,ring:r,life,max:life});}
  event(e,g){
    const p=g.s.p;
    if(e.type==='depart'||e.type==='death'&&['boss','spawn'].includes(e.kind)){
      const r=this.actors.get(e.enemy);if(r){this.actors.delete(e.enemy);r.shadow.removeFromParent();this.departures.push({r,left:1.55,kind:e.kind});}
    }
    if(e.type==='death'){
      const r=this.actors.get(e.enemy);if(r&&this.corpses.length<5&&!['boss','spawn'].includes(e.kind)){
        const d=ragdoll(r,e.dir);for(const b of d.parts)this.scene.add(b.mesh);r.root.removeFromParent();r.shadow.removeFromParent();this.actors.delete(e.enemy);this.corpses.push(d);
      }
    }
    if(['hit','block','blow','magic','use','depart','loot','death'].includes(e.type)){
      const n=e.type==='hit'?10:6;
      for(let i=0;i<n;i++)this.particle(e.x??p.x,.9,e.z??p.z,['magic','use','loot'].includes(e.type)?'magic':e.type==='death'?'stone':'flame',new T.Vector3(Math.sin(i*2.4)*2,1.4+(i%3)*.65,Math.cos(i*2.4)*2),.34+i%3*.09);
    }
    if(e.type==='pulse'||e.type==='magic'&&e.kind==='peal'||e.type==='use'&&['dust','oil','snare'].includes(e.kind))this.wave(e.x,e.z,e.r||5,e.type==='pulse'?'red':'magic');
    if(e.type==='hurt')this.flash=.23;
  }
  render(g,dt,menu=false){
    const {w,s}=g,p=s.p,clock=s.time;this.timer+=dt;this.chunks(w,p);
    const n=w.nodes[s.now];
    const strength=lampStrength(p);
    this.lamp.position.value.set(p.x,1.15,p.z);this.lamp.strength.value=strength;
    this.lantern.position.set(p.x,1.52,p.z);this.lantern.intensity=17*strength*(p.ward?1.15:1);
    const sx=Math.sin(p.face),sz=Math.cos(p.face);
    this.rim.position.set(p.x-.62*sz-.72*sx,2.38,p.z+.62*sx-.72*sz);
    this.rim.target.position.set(p.x,.95,p.z);this.rim.intensity=8*strength;
    this.positionCamera(g,dt,menu);this.cullInterior(w,p);
    const lamps=this.lamps.filter(v=>v.root.visible&&dist(v,p)<50).sort((a,b)=>dist(a,p)-dist(b,p));
    for(let i=0;i<this.lights.length;i++){
      const light=this.lights[i],halo=this.halos[i],v=lamps[i];
      halo.visible=!!v;light.intensity=0;
      if(!v)continue;
      light.position.set(v.x,v.y,v.z);light.color.setHex(v.color);light.distance=v.reach??4.7;
      light.intensity=v.power*(1+.035*Math.sin(clock*4.2+i));
      halo.position.copy(light.position);halo.material.color.copy(light.color);halo.scale.setScalar(.78);
    }
    for(const [key,r] of this.actors){r.root.visible=r.shadow.visible=false;}
    const actors=[['hero','hero',p],...s.enemies.filter(e=>e.hp>0&&dist(e,p)<(e.type==='boss'?51:34)).map(e=>[e.id,e.type,e])];
    for(const [key,type,v] of actors){
      const r=this.figure(key,type,v,p);r.root.visible=r.shadow.visible=true;animate(r,v,clock);r.shadow.position.set(v.x,.028,v.z);
    }
    for(const [key,r] of this.actors){if(!r.root.visible){free(r.root);r.shadow.removeFromParent();this.actors.delete(key);}}
    const gateKey=[s.seal,s.entered,...w.secrets.map(n=>!!s.rooms[n.id].revealed)].join('/');
    if(this.gateKey!==gateKey){for(const b of this.bars)free(b);this.bars=[];
      for(const b of g.bars){const site=w.nodes[b.owner],width=dist(b.a,b.b);const o=b.kind==='secret'?secretMesh(this.m,site.depth,w.layout===3?width:0):sealMesh(this.m,width,b.height);o.userData.bar=b;o.position.set((b.a.x+b.b.x)/2,0,(b.a.z+b.b.z)/2);o.rotation.y=-Math.atan2(b.b.z-b.a.z,b.b.x-b.a.x);this.scene.add(o);this.bars.push(o);}
      this.gateKey=gateKey;
    }
    for(const o of this.bars)o.visible=dist(o.position,p)<47;
    if(s.rooms[n.id].status==='clear'&&!s.rooms[n.id].claimed&&['battle','elite'].includes(n.type)&&!this.freeProps.has(n.id)){
      const obj=rewardMesh(n,this.m);this.scene.add(obj);this.freeProps.set(n.id,obj);
    }
    for(const [id,obj] of this.freeProps)obj.visible=!s.rooms[id].claimed&&dist(p,w.nodes[id])<40;
    if(s.bossDown&&!this.exit){
      this.exit=group(this.scene);const pt=portal(w);this.exit.position.set(pt.x,0,pt.z);ring(this.exit,this.m.aqua,0,1.65,0,1.56,.078,32);
      for(let i=0;i<3;i++){const r=ring(this.exit,this.m.gold,0,1.65,0,1.52+i*.1,.024,24);r.rotation.y=i*.32;}}
    if(this.exit)this.exit.rotation.y=clock*.3;
    const threats=new Set();
    for(const [,type,v] of actors){
      if(v.state!=='wind'||!(type==='boss'&&v.mode===1||type==='spawn'&&v.mode===2))continue;threats.add(v.id);
      let circle=this.tells.get(v.id);if(!circle){circle=new T.Mesh(this.circleGeometry,this.fxMats.red);circle.rotation.x=-Math.PI/2;this.scene.add(circle);this.tells.set(v.id,circle);}
      circle.position.set(v.x,.045,v.z);circle.scale.setScalar((ENEMIES[type].range+1.6)*(.9+.1*(1-v.timer/v.wind)));
    }
    for(const [id,o] of this.tells)if(!threats.has(id)){o.removeFromParent();this.tells.delete(id);}
    const ids=new Set();
    for(const q of s.shots){ids.add(q.id);let o=this.shots.get(q.id);if(!o){o=new T.Mesh(this.orbGeometry,q.who==='player'?this.m.flame:this.m.violet);this.scene.add(o);this.shots.set(q.id,o);}o.position.set(q.x,q.y??1.05,q.z);o.scale.set(1,1,1.8);o.rotation.y=q.dir;}
    for(const [id,o] of this.shots)if(!ids.has(id)){o.removeFromParent();this.shots.delete(id);}
    for(const e of this.effects){e.life-=dt;if(e.ring)e.obj.scale.setScalar(Math.max(.02,e.ring*(1-e.life/e.max)));else{e.v.y-=6*dt;e.obj.position.addScaledVector(e.v,dt);e.obj.scale.setScalar(Math.max(.05,e.life/e.max));}}
    this.effects=this.effects.filter(e=>{if(e.life<=0)e.obj.removeFromParent();return e.life>0;});
    this.departures=this.departures.filter(v=>{v.left-=dt;const f=clamp(1-v.left/1.55,0,1);v.r.root.position.y=-f*f*(v.kind==='boss'?4.2:3.3);v.r.chest.rotation.x+=dt*.32;if(v.kind==='boss')v.r.root.rotation.z=f*.65;if(v.left<=0)free(v.r.root);return v.left>0;});
    for(const d of this.corpses){if(dt>0){const count=Math.ceil(dt/(1/60));for(let i=0;i<count;i++)stepRagdoll(d,dt/count);}}
    this.corpses=this.corpses.filter(d=>{if(d.life>0)return true;for(const b of d.parts)b.mesh.removeFromParent();free(d.source.root);return false;});
    this.flash=Math.max(0,this.flash-dt);
    // A magical curtain in the camera boom must leave the character unobscured.
    for(const o of this.bars){
      const b=o.userData.bar,nx=b.b.z-b.a.z,nz=b.a.x-b.b.x;
      const side=v=>(v.x-b.a.x)*nx+(v.z-b.a.z)*nz;
      if(b.kind!=='secret'&&side(p)*side(this.camera.position)<0&&dist(nearestOn(b,p),p)<5.4)o.visible=false;
    }
    this.r.render(this.scene,this.camera);
  }
  cullInterior(w,p){
    const c=this.camera.position,angle=bearing(c,p),half=Math.atan(Math.tan(this.camera.fov*Math.PI/360)*this.camera.aspect)+.33;
    const visited=new Set(),starts=[];
    for(const point of [p,c]){
      const n=nearest(w,point);
      if(dist(point,n)<=n.radius+.9)starts.push('n'+n.id);
      for(const link of w.sightCells.get('n'+n.id)){
        const d=link.door,other=w.nodes[d.id],q=nearestOn({a:n,b:other},point);
        if(dist(point,q)<dist(d.left,d.right)/2+1&&dist(point,n)>n.radius-3.5)starts.push(link.key);
      }
    }
    if(!starts.length)starts.push('n'+nearest(w,p).id);
    function walk(key,lo,hi,from,depth){
      visited.add(key);if(depth>=5)return;
      for(const {key:next,door} of w.sightCells.get(key)){
        if(next===from||dist(c,door.mid)>58)continue;
        if(dist(c,door.mid)<dist(door.left,door.right)/2+1){walk(next,lo,hi,key,depth+1);continue;}
        const mid=turn(bearing(c,door.mid)-angle),a=mid+turn(bearing(c,door.left)-bearing(c,door.mid)),b=mid+turn(bearing(c,door.right)-bearing(c,door.mid));
        const l=Math.max(lo,Math.min(a,b)-.13),h=Math.min(hi,Math.max(a,b)+.13);
        if(l<h)walk(next,l,h,key,depth+1);
      }
    }
    for(const key of new Set(starts))walk(key,-half,half,null,0);
    for(const [key,item] of this.clusters)item.root.visible=visited.has(key);
  }
  positionCamera(g,dt,menu){
    const p=g.s.p,yaw=p.yaw+(menu?.15:0),sx=Math.sin(yaw),sz=Math.cos(yaw),cx=-Math.cos(yaw),cz=sx;
    const shoulder=menu?.85:.32,target={x:p.x+cx*shoulder,z:p.z+cz*shoulder};
    const arena=g.s.seal===g.w.boss;
    const goalFov=arena?68:58,delta=goalFov-this.camera.fov;
    if(Math.abs(delta)>.025){this.camera.fov+=delta*(this.cameraReady?1-Math.exp(-dt*5):1);this.camera.updateProjectionMatrix();}
    const length=menu?5.8:arena?5.65:4.16,max=length*Math.cos(p.pitch),raise=(menu?1.12:arena?1.29:.64)+length*Math.sin(p.pitch);
    const stones=[...nearWalls(g.w,p,length+1),...g.bars.filter(s=>s.kind==='secret')];let radius=max;
    for(let d=.12;d<=max+.01;d+=.12){
      const q={x:target.x-sx*d,z:target.z-sz*d};
      if(stones.some(s=>dist(q,nearestOn(s,q))<.25+(s.radius||.43))){radius=Math.max(.12,d-.19);break;}
    }
    if(!this.cameraReady)this.camDistance=radius;
    else this.camDistance=radius<this.camDistance?radius:this.camDistance+(radius-this.camDistance)*(1-Math.exp(-dt*9));
    const k=this.camDistance/max;
    this.camera.position.set(target.x-sx*this.camDistance,1.30+raise*k+2.35*(1-k)*(1-k),target.z-sz*this.camDistance);
    const y=menu?2.48:(arena?2.45:1.57)-p.pitch*1.65+(g.s.entered?0:.57);
    this.camera.lookAt(target.x+sx*(menu?6.6:2.55)+(menu?cx*1.55:0),y,target.z+sz*(menu?6.6:2.55)+(menu?cz*1.55:0));this.cameraReady=true;
  }
}

