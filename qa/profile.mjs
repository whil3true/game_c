import {spawn} from 'node:child_process';
import {once} from 'node:events';
const server=spawn(process.execPath,['tools/serve.mjs',process.env.QA_BUILD_ROOT||'work/qa-build','3186'],{stdio:['ignore','pipe','inherit']});
try{
 await once(server.stdout,'data');
 const job=spawn(process.execPath,['qa/benchmark.mjs',...process.argv.slice(2)],{stdio:'inherit',env:{...process.env,GAME_URL:'http://127.0.0.1:3186/game_c/'}});
 const [code]=await once(job,'exit');process.exitCode=code??1;
}finally{server.kill();}

