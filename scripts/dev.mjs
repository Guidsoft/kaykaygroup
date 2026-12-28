/** Keep Next.js dev compatible with the preview runner's portable host flags. */
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const args=process.argv.slice(2).flatMap(arg=>{
  if(arg==='--strictPort')return [];
  if(arg==='--host')return ['--hostname'];
  if(arg.startsWith('--host='))return ['--hostname='+arg.slice(7)];
  return [arg];
});
const child=spawn(process.execPath,[require.resolve('next/dist/bin/next'),'dev',...args],{stdio:'inherit'});
for(const sig of ['SIGTERM','SIGINT'])process.on(sig,()=>child.kill(sig));
child.on('exit',(code,signal)=>{if(signal)process.exitCode=1;else process.exitCode=code??1;});
