// Runs an npm command in every sport application folder from the registry, in order,
// and stops at the first failure. Usage: node tools/each-sport.mjs ci | test | run build
import {spawnSync} from 'node:child_process';
import {sportApplications} from './sports.mjs';

const args=process.argv.slice(2);
if(!args.length){console.error('usage: node tools/each-sport.mjs <npm args>');process.exit(2);}
for(const app of sportApplications()){
  console.log(`\n=== ${app.folder}: npm ${args.join(' ')} ===`);
  const r=spawnSync(process.platform==='win32'?'npm.cmd':'npm',args,{cwd:app.dir,stdio:'inherit',shell:process.platform==='win32'});
  if(r.status!==0){console.error(`\n${app.folder}: npm ${args.join(' ')} failed`);process.exit(r.status||1);}
}
