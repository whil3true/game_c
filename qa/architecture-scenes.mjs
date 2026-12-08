import {generate, bearing, dist} from '../src/world.js';
import {newRun, metaNew, context, tick, strike} from '../src/game.js';

export const architectureScenes = ['gate', 'corridor', 'arch', 'hall', 'fight', 'emergence', 'eyes', 'lamp', 'heart'];
// The same seed, named sites, camera controls and combat poses run in both client versions.
export function architectureScene(name, layout) {
  const w = generate(81917, layout), meta = metaNew(), s = newRun(w, meta), g = context(w,s,meta);
  const p = s.p, gate = w.nodes[w.gate], hall = w.nodes[gate.links.find(id=>w.nodes[id].type==='battle')];
  const offset = (at, angle, forward, right=0) => ({
    x: at.x + Math.sin(angle)*forward + Math.cos(angle)*right,
    z: at.z + Math.cos(angle)*forward - Math.sin(angle)*right
  });
  const place = (node, at, yaw, pitch) => {
    Object.assign(p, at, {face:yaw, yaw, pitch});
    s.now=node.id;
    if (!s.seen.includes(node.id)) s.seen.push(node.id);
  };
  if (name==='gate') { p.pitch=-.19; return s; }
  s.entered=true; s.goal='heart'; s.time=92; s.hint='fork';
  if (name==='heart') {
    const n=w.nodes[w.boss], yaw=bearing(n.doors[0].mid,n);
    place(n,offset(n,yaw,-4.1),yaw-.18,-.21);
    tick(g,1/60);
    Object.assign(s.enemies.find(e=>e.type==='boss'),{state:'wind',mode:1,wind:1.16,timer:.47,face:yaw+Math.PI});
  } else if (name==='corridor') {
    const a=w.nodes[146], b=w.nodes[147], door=a.doors.find(d=>d.id===b.id);
    const yaw=bearing(a,b), mid={x:(door.mid.x+b.doors.find(d=>d.id===a.id).mid.x)/2,z:(door.mid.z+b.doors.find(d=>d.id===a.id).mid.z)/2};
    place(a,offset(mid,yaw,-3,dist(door.left,door.right)/2-1.6),yaw+.10,.12);
  } else if (name==='arch') {
    const d=hall.doors.find(d=>d.id===gate.id),yaw=bearing(d.mid,hall);
    place(gate,offset(d.mid,yaw,-3.0,dist(d.left,d.right)/2-1.5),yaw+.13,-.19);
  } else if (name==='lamp') {
    const n=w.nodes[gate.links.find(id=>w.nodes[id].type==='altar')],yaw=bearing(n.doors[0].mid,n);
    place(n,offset(n,yaw,-7.2),yaw-.16,.045);
  } else {
    const d=hall.doors.find(d=>d.id===gate.id),yaw=bearing(d.mid,hall);
    place(hall,offset(d.mid,yaw,2.7),yaw-.12,.06);
    tick(g,1/60);
    const foes=s.enemies.filter(e=>e.home===hall.id&&!e.roam);
    if (name==='hall') {
      p.yaw=yaw+.28;
    } else {
      const foe=foes[0],distance={fight:1.9,emergence:3.85,eyes:7.6}[name];
      Object.assign(foe,offset(p,yaw,distance),{type:'cult',state:'wind',mode:0,wind:.81,timer:.39,face:yaw+Math.PI,aim:yaw+Math.PI});
      if (name==='fight') { strike(g); p.act.t=p.act.wind*.9; }
    }
  }
  s.dirty=false;
  return s;
}
