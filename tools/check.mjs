import assert from 'node:assert/strict';
import {readdir,readFile,stat} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import path from 'node:path';
import {items} from '../src/content.js';
async function tree(dir){const files=[];for(const e of await readdir(dir,{withFileTypes:true})){const p=path.join(dir,e.name);if(e.isDirectory())files.push(...await tree(p));else files.push(p);}return files;}
const root='dist/game_c',built=await tree(root);
const offline=await readFile('dist/offline/Game-C.html','utf8');
assert.ok(offline.includes('Mapbox')&&offline.includes('Copyright © 2010-2025 three.js authors')&&!offline.includes('src="./game.js"'));
const tracked=execFileSync('git',['ls-files','-z'],{encoding:'utf8'}).split('\0').filter(Boolean);
const svgExt=new RegExp('\\.sv'+'gz?$','i'),svgCode=new RegExp('<sv'+'g(?:\\s|>)|data:image/sv'+'g','i');
for(const f of new Set([...tracked,...built,'dist/offline/Game-C.html'])){
 assert.ok(!svgExt.test(f),'Forbidden image '+f);
 if(/\.(?:html?|js|mjs|css|py|json)$/i.test(f))assert.ok(!svgCode.test(await readFile(f,'utf8')),'Embedded vector resource in '+f);
}
const lock=JSON.parse(await readFile('package-lock.json','utf8')),pkg=lock.packages;
for(const [id,p] of Object.entries(pkg)){
 if(!id)continue;
 assert.ok(['MIT','Apache-2.0'].includes(p.license),'Review dependency license for '+id+' ('+p.license+')');
 if(!p.dev)assert.equal(id,'node_modules/three');
}
assert.equal(await readFile(root+'/licenses/three.txt','utf8'),await readFile('node_modules/three/LICENSE','utf8'));
assert.match(await readFile(root+'/licenses/earcut.txt','utf8'),/ISC License[\s\S]*Mapbox/);
assert.match(await readFile(root+'/THIRD_PARTY_NOTICES.md','utf8'),/Earcut 3\.0\.1/);
for(const id of Object.keys(items))assert.ok((await stat(root+'/assets/icons/'+id+'.png')).size>100);
for(const src of ['ashlar','schist','basalt','flagstone','rock','cloth','hide','iron','frieze','megalith','inscription'])assert.ok((await stat(root+'/assets/'+src+'.jpg')).size>1000);
assert.ok(!/window\.__game\s*=/.test(await readFile(root+'/game.js','utf8')),'QA entry in production bundle');
console.log(built.length+' distributed files. Raster resources and concrete dependency notices verified.');

