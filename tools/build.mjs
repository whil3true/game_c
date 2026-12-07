import {build} from 'esbuild';
import {cp,mkdir,rm,readFile,writeFile} from 'node:fs/promises';
const qa=process.argv.includes('--qa'),dir=qa?(process.env.QA_BUILD_ROOT||'work/qa-build')+'/game_c':'dist/game_c';
await rm(dir,{recursive:true,force:true});await mkdir(dir,{recursive:true});
await build({entryPoints:['src/main.js'],bundle:true,minify:true,format:'esm',target:['es2022'],outfile:dir+'/game.js',legalComments:'none',define:{__GAME_QA__:String(qa)}});
for(const f of ['index.html','style.css','assets','licenses','THIRD_PARTY_NOTICES.md'])await cp(f,dir+'/'+f,{recursive:true});
await writeFile(dir+'/.nojekyll','');
console.log('Built '+dir);

