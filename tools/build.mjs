import {build} from 'esbuild';
import {cp,mkdir,rm,readFile,writeFile,readdir} from 'node:fs/promises';
const qa=process.argv.includes('--qa'),dir=qa?(process.env.QA_BUILD_ROOT||'work/qa-build')+'/game_c':'dist/game_c';
const version=JSON.parse(await readFile('package.json','utf8')).version;
const opts={entryPoints:['src/main.js'],bundle:true,minify:true,format:'esm',target:['es2022'],legalComments:'none'};
const define={__GAME_QA__:String(qa),__GAME_VERSION__:JSON.stringify(version),__GAME_ASSETS__:'null'};
await rm(dir,{recursive:true,force:true});await mkdir(dir,{recursive:true});
await build({...opts,outfile:dir+'/game.js',define});
for(const f of ['index.html','style.css','assets','licenses','THIRD_PARTY_NOTICES.md'])await cp(f,dir+'/'+f,{recursive:true});
await writeFile(dir+'/.nojekyll','');
if(!qa){
 const images={};
 for(const f of (await readdir('assets',{recursive:true})).sort()){
   if(!/\.(jpg|png)$/.test(f))continue;
   const path=f.replaceAll('\\','/'),base64=(await readFile('assets/'+path)).toString('base64');
   images[path]='data:image/'+(path.endsWith('.jpg')?'jpeg':'png')+';base64,'+base64;
 }
 const result=await build({...opts,format:'iife',write:false,define:{...define,__GAME_ASSETS__:JSON.stringify(images)}});
 const script=result.outputFiles[0].text.replaceAll('</script','<\\/script');
 const notes=await Promise.all(['THIRD_PARTY_NOTICES.md','licenses/three.txt','licenses/earcut.txt'].map(f=>readFile(f,'utf8')));
 let html=await readFile('index.html','utf8');
 html=html.replace('./assets/seal.png',images['seal.png']).replace('<link rel="stylesheet" href="./style.css">','<style>'+await readFile('style.css','utf8')+'</style>')
   .replace('<script type="module" src="./game.js"></script>',()=>'<script>'+script+'</script><script type="text/plain" id="third-party-notices">'+notes.join('\n\n')+'</script>');
 await mkdir('dist/offline',{recursive:true});await writeFile('dist/offline/Game-C.html',html);
}
console.log('Built '+dir+(qa?'':' and dist/offline/Game-C.html'));

