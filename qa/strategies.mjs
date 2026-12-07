import {writeFile} from 'node:fs/promises';
import {generate,dist,bearing,visible} from '../src/world.js';
import {newRun,metaNew,context,tick,grant,equip,attackSpec} from '../src/game.js';
import {pilot,command} from './pilot.js';

// Matched seeds and starting stats isolate the weapon family. The pilot may keep every other reward.
const weapons=['vigil','twins','slab','hammer','lance','cleaver'];
const seeds=process.argv.length>2?process.argv.slice(2).map(Number):[7,29,74];
const results=[];
for(const seed of seeds){
  const world=generate(seed);
  for(const weapon of weapons){
    const meta=metaNew(),s=newRun(world,meta),g=context(world,s,meta);
    grant(s,weapon);equip(g,weapon);const player=pilot(g);
    let intent={},lastDamage=0,lastHealth=null,committedUntil=0,exchanges=0;
    for(let frame=0;frame<60*1200&&!s.outcome;frame++){
      if(frame%3===0){
        let decision=player.step();
        const foes=s.seal===null?[]:s.enemies.filter(e=>e.hp>0&&e.home===s.seal&&!e.roam);
        const health=foes.reduce((sum,e)=>sum+e.hp,0);
        if(health!==lastHealth){lastDamage=frame;lastHealth=health;}
        if(foes.length&&frame-lastDamage>=720){
          // The defensive controller sometimes rolls forever without landing another blow.
          // Commit briefly to a flanking attack using the same inputs available to a player.
          committedUntil=frame+150;lastDamage=frame;exchanges++;
        }
        if(frame<committedUntil&&foes.length){
          const target=foes.filter(e=>visible(world,s.p,e,g.bars)).sort((a,b)=>dist(s.p,a)-dist(s.p,b))[0];
          if(target){
            const close=dist(s.p,target)<=attackSpec(s.p,false).range+.35;
            decision={aim:bearing(s.p,target),input:{z:close?0:1,x:close?1:0},act:s.p.act?'':!s.p.spellCD?'cast':close?'light':''};
          }
        }
        command(g,decision);
        if(s.p.weapon!==weapon)equip(g,weapon);
        intent=decision.input;
      }
      tick(g,1/60,intent);g.events.length=0;
    }
    const row={seed,weapon,exchanges,outcome:s.outcome||'time-limit',seconds:Math.round(s.time),kills:s.stats.kills,cleared:s.stats.clears,endingHP:Math.round(s.p.hp)};
    results.push(row);console.log(JSON.stringify(row));
  }
}
await writeFile('qa/results/strategies.json',JSON.stringify({method:'Known route and identical controller for each seed and family. Starts with the chosen base weapon. After 12 seconds without inflicting damage in a sealed encounter the pilot briefly commits to attacks. All movement, damage, loot and stamina obey the normal game rules. Limit 20 minutes.',results},null,2)+'\n');
